import type { Env } from '../types.ts';
import type { Event, EnrichedEvent, Photo, Photographer, CreateEventRequest } from '../../shared/types.ts';
import { jsonResponse, errorResponse } from '../utils.ts';

/**
 * GET /api/events
 * Returns all events enriched with photographer details and photo counts
 */
export async function handleGetEvents(env: Env): Promise<Response> {
  try {
    const query = `
      SELECT 
        e.id, e.photographer_id, e.title, e.event_type, e.photo_price_paise, e.created_at,
        p.name AS photographer_name, p.studio_name, p.upi_id, p.forward_email,
        (SELECT COUNT(*) FROM photos ph WHERE ph.event_id = e.id) AS photos_count
      FROM events e
      JOIN photographers p ON e.photographer_id = p.id
      ORDER BY e.created_at DESC;
    `;
    const result = await env.DB.prepare(query).all<EnrichedEvent>();

    return jsonResponse({
      ok: true,
      events: result.results ?? [],
      timestamp: Date.now(),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to list events: ${msg}`, 500);
  }
}

/**
 * GET /api/events/:eventId
 * Returns event details, photographer info, and ordered photo gallery
 */
export async function handleGetEventById(eventId: string, env: Env): Promise<Response> {
  if (!eventId || !eventId.trim()) {
    return errorResponse('Bad Request', 'Event ID must be provided', 400);
  }

  try {
    // 1. Fetch Event
    const event = await env.DB.prepare(
      'SELECT * FROM events WHERE id = ?;'
    ).bind(eventId).first<Event>();

    if (!event) {
      return errorResponse('Not Found', `Event with ID "${eventId}" was not found`, 404);
    }

    // 2. Fetch Photographer
    const photographer = await env.DB.prepare(
      'SELECT * FROM photographers WHERE id = ?;'
    ).bind(event.photographer_id).first<Photographer>();

    if (!photographer) {
      return errorResponse('Internal Error', 'Photographer linked to event was not found', 500);
    }

    // 3. Fetch Photos (ordered strictly by sort_order ASC, id ASC)
    const photosResult = await env.DB.prepare(
      'SELECT * FROM photos WHERE event_id = ? ORDER BY sort_order ASC, id ASC;'
    ).bind(eventId).all<Photo>();

    return jsonResponse({
      ok: true,
      event,
      photographer,
      photos: photosResult.results ?? [],
      timestamp: Date.now(),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to get event: ${msg}`, 500);
  }
}

/**
 * POST /api/events
 * Creates a new event linked to an existing photographer with optional initial photos
 */
export async function handleCreateEvent(request: Request, env: Env): Promise<Response> {
  let body: Partial<CreateEventRequest>;
  try {
    body = await request.json();
  } catch {
    return errorResponse('Bad Request', 'Invalid JSON payload in request body', 400);
  }

  const photographerId = (body.photographerId ?? body.photographer_id ?? '').trim();
  const title = (body.title ?? '').trim();
  const eventType = (body.eventType ?? body.event_type ?? '').trim();
  const rawPrice = body.photoPricePaise ?? body.photo_price_paise;

  // Validate Photographer ID
  if (!photographerId) {
    return errorResponse('Validation Error', 'photographer_id is required', 400);
  }

  // Validate Title
  if (!title || title.length < 3) {
    return errorResponse('Validation Error', 'Event title must be at least 3 characters long', 400);
  }

  // Validate Event Type
  if (!eventType) {
    return errorResponse('Validation Error', 'event_type is required', 400);
  }

  // Validate Photo Price in Paise
  const photoPricePaise = Number(rawPrice);
  if (!Number.isInteger(photoPricePaise) || photoPricePaise <= 0) {
    return errorResponse(
      'Validation Error',
      `photo_price_paise must be a positive integer in paise (e.g. 15000 = ₹150.00). Received: ${rawPrice}`,
      400
    );
  }

  try {
    // Verify that the photographer exists
    const photographer = await env.DB.prepare(
      'SELECT id, name, studio_name, upi_id FROM photographers WHERE id = ?;'
    ).bind(photographerId).first<Photographer>();

    if (!photographer) {
      return errorResponse(
        'Validation Error',
        `No photographer found with ID "${photographerId}". Please onboard the photographer first.`,
        400
      );
    }

    const eventId = `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const createdAt = Date.now();

    // Insert Event record
    await env.DB.prepare(`
      INSERT INTO events (id, photographer_id, title, event_type, photo_price_paise, created_at)
      VALUES (?, ?, ?, ?, ?, ?);
    `).bind(eventId, photographerId, title, eventType, photoPricePaise, createdAt).run();

    // Insert any optional sample photos provided in payload
    let insertedPhotosCount = 0;
    if (Array.isArray(body.photos) && body.photos.length > 0) {
      const batchInserts = body.photos.map((p, index) => {
        const photoId = `photo_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
        const photoTitle = (p.title ?? `Photo #${index + 1}`).trim();
        const tagOrBib = (p.tagOrBib ?? p.tag_or_bib ?? `TAG-${index + 1}`).trim();
        const previewUrl = (p.previewUrl ?? p.preview_url ?? '/sample-photos/garba_01_preview.svg').trim();
        const highresUrl = (p.highresUrl ?? p.highres_url ?? '/sample-photos/garba_01_highres.svg').trim();
        const sortOrder = Number(p.sortOrder ?? p.sort_order ?? index + 1);

        return env.DB.prepare(`
          INSERT INTO photos (id, event_id, title, tag_or_bib, preview_url, highres_url, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?);
        `).bind(photoId, eventId, photoTitle, tagOrBib, previewUrl, highresUrl, sortOrder);
      });

      await env.DB.batch(batchInserts);
      insertedPhotosCount = batchInserts.length;
    }

    const createdEvent: EnrichedEvent = {
      id: eventId,
      photographer_id: photographerId,
      title,
      event_type: eventType,
      photo_price_paise: photoPricePaise,
      created_at: createdAt,
      photographer_name: photographer.name,
      studio_name: photographer.studio_name,
      upi_id: photographer.upi_id,
      forward_email: '',
      photos_count: insertedPhotosCount,
    };

    return jsonResponse(
      {
        ok: true,
        event: createdEvent,
        timestamp: createdAt,
      },
      201
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to create event: ${msg}`, 500);
  }
}
