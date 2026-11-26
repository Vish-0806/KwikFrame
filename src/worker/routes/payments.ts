import type { Env } from '../types.ts';
import type {
  CreatePaymentRequestDto,
  CreatePaymentResponse,
  PaymentRequestDetailResponse,
  PaymentRequest,
  Photo,
} from '../../shared/types.ts';
import { formatPaiseToInr } from '../../shared/units.ts';
import { jsonResponse, errorResponse } from '../utils.ts';

/**
 * Generates a clean human-readable reference code like 'KF-X8K9M2'
 */
function generateShortRef(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // base32 Crockford-like (omits 0, 1, I, O for readability)
  let code = '';
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * chars.length);
    code += chars[idx];
  }
  return `KF-${code}`;
}

/**
 * POST /api/payment-requests
 * Creates a strict 5-minute direct UPI payment request.
 * Authoritatively calculates price from D1 and generates UPI intent URI.
 */
export async function handleCreatePaymentRequest(request: Request, env: Env): Promise<Response> {
  let body: Partial<CreatePaymentRequestDto>;
  try {
    body = await request.json();
  } catch {
    return errorResponse('Bad Request', 'Invalid JSON payload in request body', 400);
  }

  const eventId = (body.eventId ?? '').trim();
  const selectedPhotoIds = body.selectedPhotoIds;

  // 1. Validate Event ID
  if (!eventId) {
    return errorResponse('Validation Error', 'eventId is required to initiate a payment request', 400);
  }

  // 2. Validate selectedPhotoIds array
  if (!Array.isArray(selectedPhotoIds) || selectedPhotoIds.length === 0) {
    return errorResponse(
      'Validation Error',
      'selectedPhotoIds must be a non-empty array of photo IDs',
      400
    );
  }

  // 3. Reject duplicates
  const uniqueIds = new Set(selectedPhotoIds);
  if (uniqueIds.size !== selectedPhotoIds.length) {
    return errorResponse(
      'Validation Error',
      'selectedPhotoIds contains duplicate photo IDs',
      400
    );
  }

  try {
    // 4. Query Event & Photographer from D1
    const eventQuery = `
      SELECT 
        e.id, e.title, e.photo_price_paise,
        p.id AS photographer_id, p.name AS photographer_name, p.studio_name, p.upi_id
      FROM events e
      JOIN photographers p ON e.photographer_id = p.id
      WHERE e.id = ?;
    `;
    const event = await env.DB.prepare(eventQuery).bind(eventId).first<{
      id: string;
      title: string;
      photo_price_paise: number;
      photographer_id: string;
      photographer_name: string;
      studio_name: string;
      upi_id: string;
    }>();

    if (!event) {
      return errorResponse('Not Found', `Event with ID "${eventId}" was not found`, 404);
    }

    // 5. Query matching photos in D1
    const placeholders = selectedPhotoIds.map(() => '?').join(', ');
    const photosQuery = `SELECT * FROM photos WHERE id IN (${placeholders}) ORDER BY sort_order ASC, id ASC;`;
    const photosResult = await env.DB.prepare(photosQuery).bind(...selectedPhotoIds).all<Photo>();
    const foundPhotos = photosResult.results ?? [];

    // 6. Verify that ALL selected photos exist
    if (foundPhotos.length !== selectedPhotoIds.length) {
      const foundSet = new Set(foundPhotos.map((p) => p.id));
      const missingIds = selectedPhotoIds.filter((id) => !foundSet.has(id));
      return errorResponse(
        'Validation Error',
        `One or more requested photo IDs do not exist: ${missingIds.join(', ')}`,
        400
      );
    }

    // 7. Verify all photos belong to eventId (cross-event rejection)
    const crossEventPhotos = foundPhotos.filter((p) => p.event_id !== eventId);
    if (crossEventPhotos.length > 0) {
      const mismatchedList = crossEventPhotos.map((p) => `"${p.id}" (belongs to ${p.event_id})`).join(', ');
      return errorResponse(
        'Validation Error',
        `Cross-event selection rejected. Photo(s) ${mismatchedList} do not belong to event "${eventId}".`,
        400
      );
    }

    // 8. Server-authoritative Pricing (Never trust client amount!)
    const photoCount = selectedPhotoIds.length;
    const expectedAmountPaise = photoCount * event.photo_price_paise;
    const amountRupeesFormatted = (expectedAmountPaise / 100).toFixed(2);

    // 9. Generate Payment Request Metadata & Expiration Window (Strict 5 minutes = 300,000 ms)
    const id = `req_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const shortRef = generateShortRef();
    const guestSessionId = (body.guestSessionId ?? '').trim() || `guest_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const createdAt = Date.now();
    const expiresAt = createdAt + 300_000; // 5-minute strict countdown
    const selectedPhotoIdsJson = JSON.stringify(selectedPhotoIds);

    // 10. Formulate Standard Compliant UPI URI
    const payeeVpa = event.upi_id;
    const payeeName = event.studio_name || event.photographer_name;
    const upiUri = `upi://pay?pa=${encodeURIComponent(payeeVpa)}&pn=${encodeURIComponent(payeeName)}&am=${amountRupeesFormatted}&cu=INR&tn=${encodeURIComponent(shortRef)}`;

    // 11. Insert record into payment_requests table
    await env.DB.prepare(`
      INSERT INTO payment_requests (
        id, photographer_id, event_id, guest_session_id, short_ref,
        selected_photo_ids_json, expected_amount_paise, upi_uri,
        status, matched_txn_id, created_at, expires_at, confirmed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', NULL, ?, ?, NULL);
    `).bind(
      id,
      event.photographer_id,
      event.id,
      guestSessionId,
      shortRef,
      selectedPhotoIdsJson,
      expectedAmountPaise,
      upiUri,
      createdAt,
      expiresAt
    ).run();

    const createdRecord: PaymentRequest = {
      id,
      photographer_id: event.photographer_id,
      event_id: event.id,
      guest_session_id: guestSessionId,
      short_ref: shortRef,
      selected_photo_ids_json: selectedPhotoIdsJson,
      expected_amount_paise: expectedAmountPaise,
      upi_uri: upiUri,
      status: 'PENDING',
      matched_txn_id: null,
      created_at: createdAt,
      expires_at: expiresAt,
      confirmed_at: null,
    };

    const responsePayload: CreatePaymentResponse = {
      ok: true,
      request: createdRecord,
      remainingMs: Math.max(0, expiresAt - Date.now()),
      upi: {
        uri: upiUri,
        payeeVpa,
        payeeName,
        amountPaise: expectedAmountPaise,
        formattedAmount: formatPaiseToInr(expectedAmountPaise),
        currency: 'INR',
        shortRef,
      },
      selectedPhotos: foundPhotos,
      timestamp: createdAt,
    };

    return jsonResponse(responsePayload, 201);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to create payment request: ${msg}`, 500);
  }
}

/**
 * GET /api/payment-requests/:requestId
 * Returns current status, live remaining countdown ms, and—strictly when SUCCESS—unlocked photos.
 */
export async function handleGetPaymentRequest(requestId: string, env: Env): Promise<Response> {
  if (!requestId || !requestId.trim()) {
    return errorResponse('Bad Request', 'requestId must be provided', 400);
  }

  try {
    const query = `
      SELECT 
        pr.*,
        e.title AS event_title, e.photo_price_paise,
        p.name AS photographer_name, p.studio_name, p.upi_id AS photographer_upi_id
      FROM payment_requests pr
      JOIN events e ON pr.event_id = e.id
      JOIN photographers p ON pr.photographer_id = p.id
      WHERE pr.id = ?;
    `;
    const record = await env.DB.prepare(query).bind(requestId).first<
      PaymentRequest & {
        event_title: string;
        photo_price_paise: number;
        photographer_name: string;
        studio_name: string;
        photographer_upi_id: string;
      }
    >();

    if (!record) {
      return errorResponse('Not Found', `Payment request with ID "${requestId}" was not found`, 404);
    }

    const now = Date.now();
    let currentStatus = record.status;

    // Check Expiration: If PENDING and current time > expires_at, mark EXPIRED atomically in D1
    if (currentStatus === 'PENDING' && now > record.expires_at) {
      currentStatus = 'EXPIRED';
      await env.DB.prepare(
        "UPDATE payment_requests SET status = 'EXPIRED' WHERE id = ? AND status = 'PENDING';"
      ).bind(requestId).run();
      record.status = 'EXPIRED';
    }

    const remainingMs = currentStatus === 'PENDING' ? Math.max(0, record.expires_at - now) : 0;

    // Parse selected photos
    let photoIds: string[] = [];
    try {
      photoIds = JSON.parse(record.selected_photo_ids_json);
    } catch {
      photoIds = [];
    }

    let foundPhotos: Photo[] = [];
    if (photoIds.length > 0) {
      const placeholders = photoIds.map(() => '?').join(', ');
      const photosQuery = `SELECT * FROM photos WHERE id IN (${placeholders}) ORDER BY sort_order ASC, id ASC;`;
      const photosRes = await env.DB.prepare(photosQuery).bind(...photoIds).all<Photo>();
      foundPhotos = photosRes.results ?? [];
    }

    // STRICT PHOTO UNLOCKING RULE:
    // Only return unlocked high-resolution photos if status is strictly 'SUCCESS'
    const isUnlocked = currentStatus === 'SUCCESS';
    const unlockedPhotos: Photo[] = isUnlocked ? foundPhotos : [];

    // For public inspection before unlock, highres_url is stripped
    const selectedPhotos = foundPhotos.map((p) => ({
      ...p,
      highres_url: isUnlocked ? p.highres_url : null,
    }));

    const responsePayload: PaymentRequestDetailResponse = {
      ok: true,
      request: record,
      remainingMs,
      upi: {
        uri: record.upi_uri,
        payeeVpa: record.photographer_upi_id,
        payeeName: record.studio_name || record.photographer_name,
        amountPaise: record.expected_amount_paise,
        formattedAmount: formatPaiseToInr(record.expected_amount_paise),
        currency: 'INR',
        shortRef: record.short_ref,
      },
      selectedPhotos,
      unlockedPhotos,
      timestamp: now,
    };

    return jsonResponse(responsePayload, 200);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to get payment request: ${msg}`, 500);
  }
}

/**
 * POST /api/payment-requests/:requestId/expire-now
 * Test & Demo helper: expires an active PENDING request immediately for deterministic testing.
 */
export async function handleExpirePaymentRequestNow(requestId: string, env: Env): Promise<Response> {
  if (!requestId || !requestId.trim()) {
    return errorResponse('Bad Request', 'requestId must be provided', 400);
  }

  try {
    const record = await env.DB.prepare(
      'SELECT id, status FROM payment_requests WHERE id = ?;'
    ).bind(requestId).first<{ id: string; status: string }>();

    if (!record) {
      return errorResponse('Not Found', `Payment request with ID "${requestId}" was not found`, 404);
    }

    if (record.status === 'SUCCESS') {
      return errorResponse(
        'Conflict',
        `Cannot expire an already successful payment request "${requestId}"`,
        409
      );
    }

    const now = Date.now();
    // Maintain DB constraint CHECK (expires_at > created_at) while placing expiry in the past
    const mockCreatedAt = now - 305_000;
    const mockExpiresAt = now - 5_000;
    await env.DB.prepare(
      "UPDATE payment_requests SET status = 'EXPIRED', created_at = ?, expires_at = ? WHERE id = ?;"
    ).bind(mockCreatedAt, mockExpiresAt, requestId).run();

    return jsonResponse({
      ok: true,
      message: `Payment request "${requestId}" has been expired immediately.`,
      status: 'EXPIRED',
      timestamp: Date.now(),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to expire payment request: ${msg}`, 500);
  }
}

/**
 * GET /api/payment-requests
 * Query params:
 * - photographerId: filter by specific photographer ID
 * - limit: max records to return (default 50, max 100)
 */
export async function handleListPaymentRequests(url: URL, env: Env): Promise<Response> {
  try {
    const photographerId = url.searchParams.get('photographerId')?.trim();
    const limitParam = parseInt(url.searchParams.get('limit') || '50', 10);
    const limit = Math.max(1, Math.min(isNaN(limitParam) ? 50 : limitParam, 100));

    let query = `
      SELECT 
        pr.*,
        e.title AS event_title,
        p.name AS photographer_name,
        p.studio_name
      FROM payment_requests pr
      JOIN events e ON pr.event_id = e.id
      JOIN photographers p ON pr.photographer_id = p.id
    `;
    const bindings: unknown[] = [];

    if (photographerId) {
      query += ' WHERE pr.photographer_id = ?';
      bindings.push(photographerId);
    }

    query += ' ORDER BY pr.created_at DESC LIMIT ?;';
    bindings.push(limit);

    const result = await env.DB.prepare(query).bind(...bindings).all<
      PaymentRequest & {
        event_title: string;
        photographer_name: string;
        studio_name: string;
      }
    >();

    const rows = result.results || [];
    const now = Date.now();

    // Enrich rows with photo count and update status if expired
    const enriched = rows.map((r) => {
      let photoCount = 0;
      try {
        const ids = JSON.parse(r.selected_photo_ids_json);
        photoCount = Array.isArray(ids) ? ids.length : 0;
      } catch {
        photoCount = 0;
      }

      let status = r.status;
      if (status === 'PENDING' && now > r.expires_at) {
        status = 'EXPIRED';
      }

      return {
        ...r,
        status,
        photo_count: photoCount,
      };
    });

    return jsonResponse({
      ok: true,
      requests: enriched,
      count: enriched.length,
      timestamp: now,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to list payment requests: ${msg}`, 500);
  }
}

