import type { Env } from '../types.ts';
import type { CartQuoteRequest, CartQuoteResponse, Photo } from '../../shared/types.ts';
import { formatPaiseToInr } from '../../shared/units.ts';
import { jsonResponse, errorResponse } from '../utils.ts';

/**
 * POST /api/cart/quote
 * Validates selected photo IDs, checks single-event ownership,
 * queries authoritative price from D1, and computes exact total in paise.
 */
export async function handleCartQuote(request: Request, env: Env): Promise<Response> {
  let body: Partial<CartQuoteRequest>;
  try {
    body = await request.json();
  } catch {
    return errorResponse('Bad Request', 'Invalid JSON payload in request body', 400);
  }

  const eventId = (body.eventId ?? '').trim();
  const selectedPhotoIds = body.selectedPhotoIds;

  // 1. Validate Event ID
  if (!eventId) {
    return errorResponse('Validation Error', 'eventId is required to quote a cart', 400);
  }

  // 2. Validate selectedPhotoIds array
  if (!Array.isArray(selectedPhotoIds) || selectedPhotoIds.length === 0) {
    return errorResponse(
      'Validation Error',
      'selectedPhotoIds must be a non-empty array of photo IDs',
      400
    );
  }

  // 3. Check for duplicates in selectedPhotoIds
  const uniqueIds = new Set(selectedPhotoIds);
  if (uniqueIds.size !== selectedPhotoIds.length) {
    return errorResponse(
      'Validation Error',
      'selectedPhotoIds contains duplicate photo IDs. Each photo can be selected at most once.',
      400
    );
  }

  try {
    // 4. Fetch Event & Photographer details from D1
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

    // 5. Query matching photos in D1 using placeholders
    const placeholders = selectedPhotoIds.map(() => '?').join(', ');
    const photosQuery = `SELECT * FROM photos WHERE id IN (${placeholders}) ORDER BY sort_order ASC, id ASC;`;
    const photosResult = await env.DB.prepare(photosQuery).bind(...selectedPhotoIds).all<Photo>();
    const foundPhotos = photosResult.results ?? [];

    // 6. Verify that ALL requested photo IDs exist
    if (foundPhotos.length !== selectedPhotoIds.length) {
      const foundSet = new Set(foundPhotos.map((p) => p.id));
      const missingIds = selectedPhotoIds.filter((id) => !foundSet.has(id));
      return errorResponse(
        'Validation Error',
        `One or more requested photo IDs do not exist in the database: ${missingIds.join(', ')}`,
        400
      );
    }

    // 7. Verify that ALL selected photos belong to the specified event
    const crossEventPhotos = foundPhotos.filter((p) => p.event_id !== eventId);
    if (crossEventPhotos.length > 0) {
      const mismatchedList = crossEventPhotos.map((p) => `"${p.id}" (belongs to ${p.event_id})`).join(', ');
      return errorResponse(
        'Validation Error',
        `Cross-event selection rejected. Photo(s) ${mismatchedList} do not belong to event "${eventId}".`,
        400
      );
    }

    // 8. Server-computed Authoritative Pricing (integer paise arithmetic)
    const photoCount = selectedPhotoIds.length;
    const unitPricePaise = event.photo_price_paise;
    const totalAmountPaise = photoCount * unitPricePaise;

    const responsePayload: CartQuoteResponse = {
      ok: true,
      eventId: event.id,
      eventTitle: event.title,
      photographer: {
        id: event.photographer_id,
        name: event.photographer_name,
        studioName: event.studio_name,
        upiId: event.upi_id,
      },
      photoCount,
      unitPricePaise,
      totalAmountPaise,
      formattedUnitPrice: formatPaiseToInr(unitPricePaise),
      formattedTotalAmount: formatPaiseToInr(totalAmountPaise),
      photos: foundPhotos,
      timestamp: Date.now(),
    };

    return jsonResponse(responsePayload, 200);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to calculate cart quote: ${msg}`, 500);
  }
}
