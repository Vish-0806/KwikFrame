import type { Env } from '../types.ts';
import type {
  EpochMs,
  Paise,
  Photographer,
  PaymentRequest,
  ProcessedTransaction,
} from '../../shared/types.ts';

export interface MatcherInput {
  photographer: Photographer;
  bankTxnId: string;
  amountPaise: Paise;
  txnTimestamp: EpochMs;
  rawSubject: string;
  senderAddress: string;
  receivedAt: EpochMs;
}

export interface MatchResult {
  ok: boolean;
  decision:
    | 'MATCHED_UNLOCKED'
    | 'DUPLICATE_IGNORED'
    | 'LATE_PAYMENT_NO_UNLOCK'
    | 'UNMATCHED';
  decisionReason: string;
  matchedRequestId: string | null;
  matchedRequest?: PaymentRequest;
}

/**
 * Idempotent Payment Request Matching Engine
 *
 * Enforces:
 * 1. Duplicate Transaction Guard: Checks bank_txn_id uniqueness in processed_transactions.
 * 2. 5-Minute Window & Active Request Matching: Sweeps expired pending requests, matches oldest active request.
 * 3. Late Payment Isolation: Flags expired requests as LATE_PAYMENT_FLAGGED, never unlocking photos.
 * 4. Unmatched Transaction Logging: Records unmatched transactions safely.
 */
export async function matchPaymentTransaction(
  input: MatcherInput,
  env: Env
): Promise<MatchResult> {
  const now = input.receivedAt || Date.now();

  // =========================================================================
  // Step A: Duplicate Transaction Guard (Database Idempotency Check)
  // =========================================================================
  const existingTxn = await env.DB.prepare(
    'SELECT * FROM processed_transactions WHERE bank_txn_id = ? LIMIT 1;'
  )
    .bind(input.bankTxnId)
    .first<ProcessedTransaction>();

  if (existingTxn) {
    return {
      ok: false,
      decision: 'DUPLICATE_IGNORED',
      decisionReason: `Duplicate bank transaction ID "${input.bankTxnId}" was already processed with outcome "${existingTxn.outcome}" at ${existingTxn.created_at}`,
      matchedRequestId: existingTxn.matched_request_id,
    };
  }

  // =========================================================================
  // Step B: Active 5-Minute Payment Request Matching
  // =========================================================================
  // 1. Sweep and transition any overdue PENDING requests for this photographer to EXPIRED
  await env.DB.prepare(
    "UPDATE payment_requests SET status = 'EXPIRED' WHERE photographer_id = ? AND status = 'PENDING' AND expires_at < ?;"
  )
    .bind(input.photographer.id, now)
    .run();

  // 2. Query for matching active PENDING request (oldest created_at first)
  const activeRequest = await env.DB.prepare(`
    SELECT * FROM payment_requests
    WHERE photographer_id = ?
      AND expected_amount_paise = ?
      AND status = 'PENDING'
      AND expires_at >= ?
    ORDER BY created_at ASC
    LIMIT 1;
  `)
    .bind(input.photographer.id, input.amountPaise, now)
    .first<PaymentRequest>();

  if (activeRequest) {
    // Atomically transition the matched request to SUCCESS
    await env.DB.prepare(`
      UPDATE payment_requests
      SET status = 'SUCCESS',
          matched_txn_id = ?,
          confirmed_at = ?
      WHERE id = ? AND status = 'PENDING';
    `)
      .bind(input.bankTxnId, now, activeRequest.id)
      .run();

    // Record in processed_transactions ledger with outcome 'MATCHED'
    await env.DB.prepare(`
      INSERT INTO processed_transactions (
        bank_txn_id, photographer_id, matched_request_id,
        amount_paise, txn_timestamp, outcome,
        raw_subject, sender_address, created_at
      ) VALUES (?, ?, ?, ?, ?, 'MATCHED', ?, ?, ?);
    `)
      .bind(
        input.bankTxnId,
        input.photographer.id,
        activeRequest.id,
        input.amountPaise,
        input.txnTimestamp,
        input.rawSubject,
        input.senderAddress,
        now
      )
      .run();

    const updatedRequest: PaymentRequest = {
      ...activeRequest,
      status: 'SUCCESS',
      matched_txn_id: input.bankTxnId,
      confirmed_at: now,
    };

    return {
      ok: true,
      decision: 'MATCHED_UNLOCKED',
      decisionReason: `Successfully matched active payment request ${activeRequest.id} (${activeRequest.short_ref}) for ${input.amountPaise} paise`,
      matchedRequestId: activeRequest.id,
      matchedRequest: updatedRequest,
    };
  }

  // =========================================================================
  // Step C: Late Payment (> 5 Minutes) Isolation
  // =========================================================================
  // If no active request was found, check if an EXPIRED (or already LATE_PAYMENT_FLAGGED) request exists
  const lateRequest = await env.DB.prepare(`
    SELECT * FROM payment_requests
    WHERE photographer_id = ?
      AND expected_amount_paise = ?
      AND status IN ('EXPIRED', 'LATE_PAYMENT_FLAGGED')
    ORDER BY created_at DESC
    LIMIT 1;
  `)
    .bind(input.photographer.id, input.amountPaise)
    .first<PaymentRequest>();

  if (lateRequest) {
    // STRICT RECONCILIATION RULE:
    // Photos remain strictly locked! Status is never updated to SUCCESS.
    if (lateRequest.status === 'EXPIRED') {
      await env.DB.prepare(`
        UPDATE payment_requests
        SET status = 'LATE_PAYMENT_FLAGGED',
            matched_txn_id = ?
        WHERE id = ? AND status = 'EXPIRED';
      `)
        .bind(input.bankTxnId, lateRequest.id)
        .run();
    }

    // Record into processed_transactions with outcome 'LATE_NO_UNLOCK'
    await env.DB.prepare(`
      INSERT INTO processed_transactions (
        bank_txn_id, photographer_id, matched_request_id,
        amount_paise, txn_timestamp, outcome,
        raw_subject, sender_address, created_at
      ) VALUES (?, ?, ?, ?, ?, 'LATE_NO_UNLOCK', ?, ?, ?);
    `)
      .bind(
        input.bankTxnId,
        input.photographer.id,
        lateRequest.id,
        input.amountPaise,
        input.txnTimestamp,
        input.rawSubject,
        input.senderAddress,
        now
      )
      .run();

    return {
      ok: false,
      decision: 'LATE_PAYMENT_NO_UNLOCK',
      decisionReason: `Payment arrived after 5-minute expiry window for request ${lateRequest.id} (${lateRequest.short_ref}). Status updated to LATE_PAYMENT_FLAGGED; photos remain locked.`,
      matchedRequestId: lateRequest.id,
      matchedRequest: {
        ...lateRequest,
        status: 'LATE_PAYMENT_FLAGGED',
        matched_txn_id: input.bankTxnId,
      },
    };
  }

  // =========================================================================
  // Step D: No Matching Request Found (Orphan Transaction)
  // =========================================================================
  await env.DB.prepare(`
    INSERT INTO processed_transactions (
      bank_txn_id, photographer_id, matched_request_id,
      amount_paise, txn_timestamp, outcome,
      raw_subject, sender_address, created_at
    ) VALUES (?, ?, NULL, ?, ?, 'UNMATCHED', ?, ?, ?);
  `)
    .bind(
      input.bankTxnId,
      input.photographer.id,
      input.amountPaise,
      input.txnTimestamp,
      input.rawSubject,
      input.senderAddress,
      now
    )
    .run();

  return {
    ok: false,
    decision: 'UNMATCHED',
    decisionReason: `No active or expired payment request found for photographer "${input.photographer.id}" matching expected amount of ${input.amountPaise} paise`,
    matchedRequestId: null,
  };
}
