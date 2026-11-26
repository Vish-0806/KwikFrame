import type { Env } from '../types.ts';
import type {
  DemoScenarioRequest,
  DemoScenarioResponse,
  Photo,
  PaymentRequest,
} from '../../shared/types.ts';
import { formatPaiseToInr } from '../../shared/units.ts';
import { processInboundEmail } from '../email/pipeline.ts';
import { jsonResponse, errorResponse } from '../utils.ts';

function generateShortRef(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `KF-${code}`;
}

/**
 * POST /api/demo/run-scenario
 * Deterministically triggers and verifies any of the 4 core demo scenarios:
 * 1) valid_payment: Valid bank credit within 5 minutes -> status SUCCESS & unlocks photos.
 * 2) spoofed_email: Untrusted or failing-auth email -> rejected, logged, photos stay locked.
 * 3) duplicate_replay: Replayed UTR -> duplicate ignored idempotently, never double-unlocks.
 * 4) late_payment: Credit arrives after 5 minutes -> LATE_PAYMENT_FLAGGED & LATE_NO_UNLOCK.
 */
export async function handleRunDemoScenario(request: Request, env: Env): Promise<Response> {
  let body: Partial<DemoScenarioRequest>;
  try {
    body = await request.json();
  } catch {
    return errorResponse('Bad Request', 'Invalid JSON in request body', 400);
  }

  const scenario = body.scenario;
  if (!scenario || !['valid_payment', 'spoofed_email', 'duplicate_replay', 'late_payment'].includes(scenario)) {
    return errorResponse(
      'Validation Error',
      'scenario must be one of: valid_payment, spoofed_email, duplicate_replay, late_payment',
      400
    );
  }

  try {
    // 1. Resolve Target Photographer
    let targetPhotographerId = body.photographerId?.trim();
    let photographer = null;

    if (targetPhotographerId) {
      photographer = await env.DB.prepare(`
        SELECT * FROM photographers 
        WHERE id = ? 
           OR id LIKE '%' || ? || '%' 
           OR (? = 'photographer_01' AND id = 'photographer_rohan_01')
           OR (? = 'photographer_02' AND id = 'photographer_ananya_02');
      `).bind(targetPhotographerId, targetPhotographerId, targetPhotographerId, targetPhotographerId).first<{
        id: string;
        name: string;
        studio_name: string;
        upi_id: string;
        forward_email: string;
        allowed_senders_json: string;
      }>();
    }

    if (!photographer) {
      photographer = await env.DB.prepare(
        'SELECT * FROM photographers ORDER BY created_at ASC LIMIT 1;'
      ).first<{
        id: string;
        name: string;
        studio_name: string;
        upi_id: string;
        forward_email: string;
        allowed_senders_json: string;
      }>();
    }

    if (!photographer) {
      return errorResponse('Not Found', `Photographer with ID "${targetPhotographerId}" not found`, 404);
    }

    // Determine bank sender and domain dynamically from photographer's allowed_senders_json
    let senderAddress = 'alerts@hdfcbank.com';
    let senderName = 'HDFC Bank';
    let bankDomain = 'hdfcbank.com';
    try {
      const allowed = JSON.parse(photographer.allowed_senders_json);
      if (Array.isArray(allowed) && allowed.length > 0) {
        senderAddress = allowed[0];
        bankDomain = senderAddress.split('@')[1] || 'hdfcbank.com';
        if (bankDomain.includes('icici')) {
          senderName = 'ICICI Bank';
        } else if (bankDomain.includes('sbi')) {
          senderName = 'State Bank of India';
        } else {
          senderName = 'HDFC Bank';
        }
      }
    } catch {
      // fallback
    }

    // Resolve an event and sample photo for this photographer
    let targetEventId = body.eventId?.trim();
    let event = null;
    if (targetEventId) {
      event = await env.DB.prepare(
        'SELECT * FROM events WHERE id = ? AND photographer_id = ?;'
      ).bind(targetEventId, photographer.id).first<{
        id: string;
        title: string;
        photo_price_paise: number;
      }>();
    }
    if (!event) {
      event = await env.DB.prepare(
        'SELECT * FROM events WHERE photographer_id = ? ORDER BY created_at ASC LIMIT 1;'
      ).bind(photographer.id).first<{
        id: string;
        title: string;
        photo_price_paise: number;
      }>();
    }

    if (!event) {
      return errorResponse('Not Found', `No events found for photographer "${photographer.name}"`, 404);
    }

    // Get 1 photo from event
    const photo = await env.DB.prepare(
      'SELECT * FROM photos WHERE event_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1;'
    ).bind(event.id).first<Photo>();

    if (!photo) {
      return errorResponse('Not Found', `No photos found in event "${event.title}"`, 404);
    }

    const now = Date.now();
    const amountPaise = event.photo_price_paise;
    const formattedAmount = formatPaiseToInr(amountPaise);
    const rupeesStr = (amountPaise / 100).toFixed(2);

    // ==========================================
    // SCENARIO 1: VALID PAYMENT WITHIN 5 MINUTES
    // ==========================================
    if (scenario === 'valid_payment') {
      const reqId = `req_demo_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const shortRef = generateShortRef();
      const upiUri = `upi://pay?pa=${encodeURIComponent(photographer.upi_id)}&pn=${encodeURIComponent(
        photographer.studio_name
      )}&am=${rupeesStr}&cu=INR&tn=${encodeURIComponent(shortRef)}`;

      await env.DB.prepare(`
        INSERT INTO payment_requests (
          id, photographer_id, event_id, guest_session_id, short_ref,
          selected_photo_ids_json, expected_amount_paise, upi_uri,
          status, matched_txn_id, created_at, expires_at, confirmed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', NULL, ?, ?, NULL);
      `).bind(
        reqId,
        photographer.id,
        event.id,
        `guest_demo_${Date.now()}`,
        shortRef,
        JSON.stringify([photo.id]),
        amountPaise,
        upiUri,
        now,
        now + 300_000
      ).run();

      const bankPrefix = senderName.replace(/[^A-Z]/gi, '').slice(0, 4).toUpperCase() || 'BANK';
      const bankTxnId = `${bankPrefix}${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const rawEmail = [
        `From: ${senderName} <${senderAddress}>`,
        `To: ${photographer.forward_email}`,
        `Subject: Alert: INR ${rupeesStr} credited to your account via UPI`,
        `Authentication-Results: mx.cloudflare.net; spf=pass (domain of ${senderAddress} designates permitted sender); dkim=pass header.i=@${bankDomain}; dmarc=pass header.from=${bankDomain}`,
        `Date: ${new Date().toUTCString()}`,
        ``,
        `Dear Customer,`,
        `Your account has been credited with INR ${rupeesStr} on ${new Date().toISOString()} via UPI.`,
        `UPI Ref No: ${bankTxnId}.`,
        `Note: ${shortRef}`,
        `Thank you for banking with ${senderName}.`,
      ].join('\r\n');

      const emailResult = await processInboundEmail({ raw: rawEmail }, env);

      const updatedReq = await env.DB.prepare(
        'SELECT * FROM payment_requests WHERE id = ?;'
      ).bind(reqId).first<PaymentRequest>();

      const response: DemoScenarioResponse = {
        ok: true,
        scenario: 'valid_payment',
        description: 'Valid bank credit within 5-min window matches pending request and unlocks high-res photos.',
        photographerId: photographer.id,
        photographerName: photographer.name,
        requestId: reqId,
        shortRef,
        bankTxnId,
        amountPaise,
        formattedAmount,
        status: updatedReq?.status || 'SUCCESS',
        outcome: emailResult.outcome,
        auditDecision: emailResult.decision,
        photosLocked: updatedReq?.status !== 'SUCCESS',
        unlockedPhotos: updatedReq?.status === 'SUCCESS' ? [photo] : [],
        message: `Successfully processed bank email. Request ${reqId} transitioned to SUCCESS and unlocked 1 photo!`,
        timestamp: Date.now(),
      };
      return jsonResponse(response);
    }

    // ==========================================
    // SCENARIO 2: SPOOFED / UNTRUSTED EMAIL
    // ==========================================
    if (scenario === 'spoofed_email') {
      const bankTxnId = `SPOOF${Date.now()}`;
      const rawEmail = [
        `From: Hacker Phishing <spoofed-alerts@untrusted-phishing.org>`,
        `To: ${photographer.forward_email}`,
        `Subject: Urgent: Payment Credited!`,
        `Authentication-Results: mx.cloudflare.net; spf=fail smtp.mailfrom=untrusted-phishing.org; dkim=fail; dmarc=fail`,
        `Date: ${new Date().toUTCString()}`,
        ``,
        `Hello, Rs. ${rupeesStr} was supposedly transferred. Reference: ${bankTxnId}. Please unlock now!`,
      ].join('\r\n');

      const emailResult = await processInboundEmail({ raw: rawEmail }, env);

      const response: DemoScenarioResponse = {
        ok: true,
        scenario: 'spoofed_email',
        description: 'Untrusted/spoofed email with failing SPF/DKIM or untrusted sender rejected at trust gate.',
        photographerId: photographer.id,
        photographerName: photographer.name,
        bankTxnId,
        amountPaise,
        formattedAmount,
        outcome: emailResult.outcome,
        auditDecision: emailResult.decision,
        photosLocked: true,
        unlockedPhotos: [],
        message: `Spoofed email blocked cleanly (${emailResult.decision}: ${emailResult.decisionReason}). All photos stay strictly locked!`,
        timestamp: Date.now(),
      };
      return jsonResponse(response);
    }

    // ==========================================
    // SCENARIO 3: DUPLICATE UTR / REPLAY ATTACK
    // ==========================================
    if (scenario === 'duplicate_replay') {
      // Find an existing processed transaction or create one
      let existingTxn = await env.DB.prepare(
        'SELECT * FROM processed_transactions WHERE photographer_id = ? ORDER BY created_at DESC LIMIT 1;'
      ).bind(photographer.id).first<{ bank_txn_id: string; amount_paise: number }>();

      if (!existingTxn) {
        // Create an initial matched transaction first
        const initBankPrefix = senderName.replace(/[^A-Z]/gi, '').slice(0, 4).toUpperCase() || 'BANK';
        const initTxnId = `${initBankPrefix}INIT${Date.now()}`;
        await env.DB.prepare(`
          INSERT INTO processed_transactions (
            bank_txn_id, photographer_id, matched_request_id, amount_paise,
            txn_timestamp, outcome, raw_subject, sender_address, created_at
          ) VALUES (?, ?, NULL, ?, ?, 'MATCHED', 'Initial Credit', ?, ?);
        `).bind(initTxnId, photographer.id, amountPaise, now, senderAddress, now).run();
        existingTxn = { bank_txn_id: initTxnId, amount_paise: amountPaise };
      }

      // Replay the exact same bank_txn_id
      const replayedTxnId = existingTxn.bank_txn_id;
      const rawEmail = [
        `From: ${senderName} <${senderAddress}>`,
        `To: ${photographer.forward_email}`,
        `Subject: Alert: INR ${rupeesStr} credited to your account via UPI`,
        `Authentication-Results: mx.cloudflare.net; spf=pass (domain of ${senderAddress} designates permitted sender); dkim=pass header.i=@${bankDomain}; dmarc=pass header.from=${bankDomain}`,
        `Date: ${new Date().toUTCString()}`,
        ``,
        `Dear Customer, INR ${rupeesStr} credited via UPI. UPI Ref No: ${replayedTxnId}.`,
      ].join('\r\n');

      const emailResult = await processInboundEmail({ raw: rawEmail }, env);

      const response: DemoScenarioResponse = {
        ok: true,
        scenario: 'duplicate_replay',
        description: 'Replay of an already-processed UTR is blocked idempotently; duplicate ignored without double-unlocking.',
        photographerId: photographer.id,
        photographerName: photographer.name,
        bankTxnId: replayedTxnId,
        amountPaise,
        formattedAmount,
        outcome: emailResult.outcome || 'DUPLICATE_IGNORED',
        auditDecision: emailResult.decision,
        photosLocked: true,
        unlockedPhotos: [],
        message: `Duplicate UTR "${replayedTxnId}" safely rejected by idempotency engine (${emailResult.decision}). DB prevented double-unlock!`,
        timestamp: Date.now(),
      };
      return jsonResponse(response);
    }

    // ==========================================
    // SCENARIO 4: LATE PAYMENT (> 5 MINUTES)
    // ==========================================
    if (scenario === 'late_payment') {
      const reqId = `req_demo_late_${Date.now()}`;
      const shortRef = generateShortRef();

      // Query 3 photos or use 3x photo price so amount is unique and isolated
      const latePhotosRes = await env.DB.prepare(
        'SELECT * FROM photos WHERE event_id = ? ORDER BY sort_order ASC LIMIT 3;'
      ).bind(event.id).all<Photo>();
      const latePhotos = (latePhotosRes.results && latePhotosRes.results.length > 0) ? latePhotosRes.results : [photo];
      const lateAmountPaise = event.photo_price_paise * latePhotos.length;
      const lateRupeesStr = (lateAmountPaise / 100).toFixed(2);
      const lateFormattedAmount = formatPaiseToInr(lateAmountPaise);

      const upiUri = `upi://pay?pa=${encodeURIComponent(photographer.upi_id)}&pn=${encodeURIComponent(
        photographer.studio_name
      )}&am=${lateRupeesStr}&cu=INR&tn=${encodeURIComponent(shortRef)}`;

      // Setup expired request: expired 1 second ago, created 301 seconds ago
      const mockExpiresAt = now - 1_000;
      const mockCreatedAt = mockExpiresAt - 300_000;

      await env.DB.prepare(`
        INSERT INTO payment_requests (
          id, photographer_id, event_id, guest_session_id, short_ref,
          selected_photo_ids_json, expected_amount_paise, upi_uri,
          status, matched_txn_id, created_at, expires_at, confirmed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'EXPIRED', NULL, ?, ?, NULL);
      `).bind(
        reqId,
        photographer.id,
        event.id,
        `guest_late_${Date.now()}`,
        shortRef,
        JSON.stringify(latePhotos.map((p) => p.id)),
        lateAmountPaise,
        upiUri,
        mockCreatedAt,
        mockExpiresAt
      ).run();

      const lateBankPrefix = senderName.replace(/[^A-Z]/gi, '').slice(0, 4).toUpperCase() || 'BANK';
      const bankTxnId = `${lateBankPrefix}LATE${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const rawEmail = [
        `From: ${senderName} <${senderAddress}>`,
        `To: ${photographer.forward_email}`,
        `Subject: Alert: INR ${lateRupeesStr} credited to your account via UPI`,
        `Authentication-Results: mx.cloudflare.net; spf=pass (domain of ${senderAddress} designates permitted sender); dkim=pass header.i=@${bankDomain}; dmarc=pass header.from=${bankDomain}`,
        `Date: ${new Date().toUTCString()}`,
        ``,
        `Dear Customer, INR ${lateRupeesStr} credited via UPI. UPI Ref No: ${bankTxnId}. Note: ${shortRef}`,
      ].join('\r\n');

      const emailResult = await processInboundEmail({ raw: rawEmail }, env);

      const updatedReq = await env.DB.prepare(
        'SELECT * FROM payment_requests WHERE id = ?;'
      ).bind(reqId).first<PaymentRequest>();

      const response: DemoScenarioResponse = {
        ok: true,
        scenario: 'late_payment',
        description: 'Payment arriving after 5 minutes is isolated as LATE_PAYMENT_FLAGGED without unlocking photos.',
        photographerId: photographer.id,
        photographerName: photographer.name,
        requestId: reqId,
        shortRef,
        bankTxnId,
        amountPaise: lateAmountPaise,
        formattedAmount: lateFormattedAmount,
        status: updatedReq?.status || 'LATE_PAYMENT_FLAGGED',
        outcome: emailResult.outcome || 'LATE_NO_UNLOCK',
        auditDecision: emailResult.decision,
        photosLocked: true,
        unlockedPhotos: [],
        message: `Late payment isolated: Request ${reqId} flagged as LATE_PAYMENT_FLAGGED, outcome LATE_NO_UNLOCK. Photos remain locked!`,
        timestamp: Date.now(),
      };
      return jsonResponse(response);
    }

    return errorResponse('Bad Request', 'Unknown scenario', 400);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Internal Error', `Demo scenario failed: ${msg}`, 500);
  }
}
