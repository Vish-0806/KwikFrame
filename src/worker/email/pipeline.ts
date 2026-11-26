import type { Env } from '../types.ts';
import type { Photographer } from '../../shared/types.ts';
import type { InboundEmailInput, ProcessEmailOptions, ProcessEmailResult } from './types.ts';
import { parseInboundEmail } from './parser.ts';
import { verifyEmailAuthenticity } from './authenticator.ts';
import { extractBankTransactionDetails } from './extractor.ts';
import { matchPaymentTransaction } from './matcher.ts';

/**
 * Generates a unique audit log ID with "audit_" prefix
 */
function generateAuditLogId(): string {
  return `audit_${crypto.randomUUID()}`;
}

/**
 * Core Inbound Email Processing Pipeline
 *
 * Modular pipeline that:
 * 1. Parses raw email MIME via postal-mime.
 * 2. Normalizes recipient address (stripping subaddress "+tag") and matches against photographers in D1.
 * 3. Records REJECTED_UNKNOWN_RECIPIENT if no photographer is found.
 * 4. Executes strict trust & anti-spoofing verification gate (SPF/DKIM/DMARC & sender allowlist).
 * 5. If untrusted: inserts into email_audit_logs (auth_check_passed=0, REJECTED_UNTRUSTED) and,
 *    if a txn ID & amount were parsed, records processed_transactions with UNTRUSTED_REJECTED (ON CONFLICT DO NOTHING).
 * 6. Phase 5: Extracts Bank Transaction ID (UTR) and integer paise amount.
 *    If unparseable: logs REJECTED_UNPARSEABLE in email_audit_logs.
 * 7. Phase 5: Executes idempotent matching engine:
 *    - Checks duplicate bankTxnId (DUPLICATE_IGNORED)
 *    - Sweeps expired requests, matches active PENDING request within 5 minutes (MATCHED_UNLOCKED)
 *    - Isolates late payments > 5 minutes without unlocking (LATE_PAYMENT_NO_UNLOCK)
 *    - Records unmatched transactions (UNMATCHED).
 */
export async function processInboundEmail(
  input: InboundEmailInput,
  env: Env,
  options?: ProcessEmailOptions
): Promise<ProcessEmailResult> {
  const receivedAt = Date.now();
  const parsedEmail = await parseInboundEmail(input);

  const recipient = parsedEmail.normalizedRecipient;
  const rawRecipient = parsedEmail.toAddresses[0] || input.envelopeTo || recipient;
  const sender = parsedEmail.fromAddress;

  // 1. Resolve Photographer from D1
  const photographerRow = await env.DB.prepare(
    'SELECT * FROM photographers WHERE LOWER(forward_email) = LOWER(?) LIMIT 1'
  )
    .bind(recipient)
    .first<Photographer>();

  // If no photographer matched the recipient address
  if (!photographerRow) {
    const auditLogId = generateAuditLogId();
    const decision = 'REJECTED_UNKNOWN_RECIPIENT';
    const decisionReason = `No registered photographer found for recipient address: ${recipient}`;
    const authDetails = JSON.stringify({
      recipient,
      rawRecipient,
      sender,
      error: 'Unknown recipient address',
      evaluatedAt: receivedAt,
    });

    await env.DB.prepare(
      `INSERT INTO email_audit_logs (
        id, recipient_address, sender_address, photographer_id,
        auth_check_passed, auth_details, parsed_txn_id, parsed_amount_paise,
        decision, decision_reason, received_at
      ) VALUES (?, ?, ?, NULL, 0, ?, NULL, NULL, ?, ?, ?)`
    )
      .bind(
        auditLogId,
        rawRecipient,
        sender,
        authDetails,
        decision,
        decisionReason,
        receivedAt
      )
      .run();

    return {
      ok: false,
      auditLogId,
      decision,
      decisionReason,
      authCheckPassed: 0,
      photographerId: null,
      parsedTxnId: null,
      parsedAmountPaise: null,
      timestamp: receivedAt,
    };
  }

  // 2. Strict Trust & Anti-Spoofing Verification Gate
  const authResult = verifyEmailAuthenticity(parsedEmail, photographerRow, options);
  const authCheckPassedInt = authResult.authCheckPassed ? 1 : 0;
  const authDetailsStr = JSON.stringify(authResult.authDetails);

  // If untrusted / spoofed email
  if (!authResult.authCheckPassed) {
    const auditLogId = generateAuditLogId();

    // Insert into email_audit_logs
    await env.DB.prepare(
      `INSERT INTO email_audit_logs (
        id, recipient_address, sender_address, photographer_id,
        auth_check_passed, auth_details, parsed_txn_id, parsed_amount_paise,
        decision, decision_reason, received_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        auditLogId,
        rawRecipient,
        sender,
        photographerRow.id,
        authCheckPassedInt,
        authDetailsStr,
        parsedEmail.parsedTxnId,
        parsedEmail.parsedAmountPaise,
        authResult.decision,
        authResult.decisionReason,
        receivedAt
      )
      .run();

    // If a transaction ID and positive amount were parsed from the untrusted email,
    // record it in processed_transactions as UNTRUSTED_REJECTED to prevent reuse.
    if (parsedEmail.parsedTxnId && parsedEmail.parsedAmountPaise && parsedEmail.parsedAmountPaise > 0) {
      await env.DB.prepare(
        `INSERT INTO processed_transactions (
          bank_txn_id, photographer_id, matched_request_id,
          amount_paise, txn_timestamp, outcome,
          raw_subject, sender_address, created_at
        ) VALUES (?, ?, NULL, ?, ?, 'UNTRUSTED_REJECTED', ?, ?, ?)
        ON CONFLICT(bank_txn_id) DO NOTHING`
      )
        .bind(
          parsedEmail.parsedTxnId,
          photographerRow.id,
          parsedEmail.parsedAmountPaise,
          receivedAt,
          parsedEmail.subject,
          sender,
          receivedAt
        )
        .run();
    }

    return {
      ok: false,
      auditLogId,
      decision: authResult.decision,
      decisionReason: authResult.decisionReason,
      authCheckPassed: 0,
      photographerId: photographerRow.id,
      parsedTxnId: parsedEmail.parsedTxnId,
      parsedAmountPaise: parsedEmail.parsedAmountPaise,
      outcome: 'UNTRUSTED_REJECTED',
      photographer: photographerRow,
      timestamp: receivedAt,
    };
  }

  // 3. Optional Skip Matching Flag (Phase 4 compatibility)
  if (options?.skipMatching) {
    const auditLogId = generateAuditLogId();
    await env.DB.prepare(
      `INSERT INTO email_audit_logs (
        id, recipient_address, sender_address, photographer_id,
        auth_check_passed, auth_details, parsed_txn_id, parsed_amount_paise,
        decision, decision_reason, received_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        auditLogId,
        rawRecipient,
        sender,
        photographerRow.id,
        authCheckPassedInt,
        authDetailsStr,
        parsedEmail.parsedTxnId,
        parsedEmail.parsedAmountPaise,
        authResult.decision,
        authResult.decisionReason,
        receivedAt
      )
      .run();

    return {
      ok: true,
      auditLogId,
      decision: authResult.decision,
      decisionReason: authResult.decisionReason,
      authCheckPassed: 1,
      photographerId: photographerRow.id,
      parsedTxnId: parsedEmail.parsedTxnId,
      parsedAmountPaise: parsedEmail.parsedAmountPaise,
      photographer: photographerRow,
      timestamp: receivedAt,
    };
  }

  // 4. Phase 5: Bank Transaction Extraction
  const extraction = extractBankTransactionDetails(
    parsedEmail.subject,
    parsedEmail.textBody,
    parsedEmail.htmlBody,
    receivedAt
  );

  // If trusted email fails content parsing (missing UTR or positive amount)
  if (!extraction.ok) {
    const auditLogId = generateAuditLogId();
    const decision = 'REJECTED_UNPARSEABLE';
    const decisionReason = extraction.error;

    await env.DB.prepare(
      `INSERT INTO email_audit_logs (
        id, recipient_address, sender_address, photographer_id,
        auth_check_passed, auth_details, parsed_txn_id, parsed_amount_paise,
        decision, decision_reason, received_at
      ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        auditLogId,
        rawRecipient,
        sender,
        photographerRow.id,
        authDetailsStr,
        extraction.partialBankTxnId || null,
        extraction.partialAmountPaise || null,
        decision,
        decisionReason,
        receivedAt
      )
      .run();

    return {
      ok: false,
      auditLogId,
      decision,
      decisionReason,
      authCheckPassed: 1,
      photographerId: photographerRow.id,
      parsedTxnId: extraction.partialBankTxnId || null,
      parsedAmountPaise: extraction.partialAmountPaise || null,
      photographer: photographerRow,
      timestamp: receivedAt,
    };
  }

  // 5. Phase 5: Idempotency & Matching Engine
  const matchResult = await matchPaymentTransaction(
    {
      photographer: photographerRow,
      bankTxnId: extraction.bankTxnId,
      amountPaise: extraction.amountPaise,
      txnTimestamp: extraction.txnTimestamp,
      rawSubject: parsedEmail.subject,
      senderAddress: sender,
      receivedAt,
    },
    env
  );

  const auditLogId = generateAuditLogId();
  await env.DB.prepare(
    `INSERT INTO email_audit_logs (
      id, recipient_address, sender_address, photographer_id,
      auth_check_passed, auth_details, parsed_txn_id, parsed_amount_paise,
      decision, decision_reason, received_at
    ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      auditLogId,
      rawRecipient,
      sender,
      photographerRow.id,
      authDetailsStr,
      extraction.bankTxnId,
      extraction.amountPaise,
      matchResult.decision,
      matchResult.decisionReason,
      receivedAt
    )
    .run();

  const outcome = matchResult.ok
    ? 'MATCHED'
    : matchResult.decision === 'DUPLICATE_IGNORED'
    ? 'DUPLICATE_IGNORED'
    : matchResult.decision === 'LATE_PAYMENT_NO_UNLOCK'
    ? 'LATE_NO_UNLOCK'
    : 'UNMATCHED';

  return {
    ok: matchResult.ok,
    auditLogId,
    decision: matchResult.decision,
    decisionReason: matchResult.decisionReason,
    authCheckPassed: 1,
    photographerId: photographerRow.id,
    parsedTxnId: extraction.bankTxnId,
    parsedAmountPaise: extraction.amountPaise,
    matchedRequestId: matchResult.matchedRequestId,
    matchedRequest: matchResult.matchedRequest,
    outcome,
    photographer: photographerRow,
    timestamp: receivedAt,
  };
}
