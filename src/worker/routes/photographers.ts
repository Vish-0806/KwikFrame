import type { Env } from '../types.ts';
import type { Photographer, PhotographerWithCount, CreatePhotographerRequest } from '../../shared/types.ts';
import { jsonResponse, errorResponse } from '../utils.ts';

/**
 * GET /api/photographers
 * Returns all registered photographers with event counts
 */
export async function handleGetPhotographers(env: Env): Promise<Response> {
  try {
    const query = `
      SELECT 
        p.id, p.name, p.studio_name, p.upi_id, p.forward_email, p.allowed_senders_json, p.created_at,
        COUNT(e.id) AS events_count
      FROM photographers p
      LEFT JOIN events e ON e.photographer_id = p.id
      GROUP BY p.id
      ORDER BY p.created_at ASC;
    `;
    const result = await env.DB.prepare(query).all<{
      id: string;
      name: string;
      studio_name: string;
      upi_id: string;
      forward_email: string;
      allowed_senders_json: string;
      created_at: number;
      events_count: number;
    }>();

    const photographers: PhotographerWithCount[] = (result.results ?? []).map((row) => {
      let allowedSenders: string[] = [];
      try {
        allowedSenders = JSON.parse(row.allowed_senders_json);
      } catch {
        allowedSenders = [];
      }
      return {
        id: row.id,
        name: row.name,
        studio_name: row.studio_name,
        upi_id: row.upi_id,
        forward_email: row.forward_email,
        allowed_senders_json: row.allowed_senders_json,
        allowed_senders: allowedSenders,
        created_at: row.created_at,
        events_count: Number(row.events_count ?? 0),
      };
    });

    return jsonResponse({
      ok: true,
      photographers,
      timestamp: Date.now(),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to list photographers: ${msg}`, 500);
  }
}

/**
 * POST /api/photographers
 * Validates payload, checks uniqueness, and creates a new photographer record
 */
export async function handleCreatePhotographer(request: Request, env: Env): Promise<Response> {
  let body: Partial<CreatePhotographerRequest>;
  try {
    body = await request.json();
  } catch {
    return errorResponse('Bad Request', 'Invalid JSON payload in request body', 400);
  }

  const name = (body.name ?? '').trim();
  const studioName = (body.studioName ?? body.studio_name ?? '').trim();
  const upiId = (body.upiId ?? body.upi_id ?? '').trim().toLowerCase();
  const forwardEmail = (body.forwardEmail ?? body.forward_email ?? '').trim().toLowerCase();

  // Validate Name
  if (!name || name.length < 2) {
    return errorResponse('Validation Error', 'Photographer name must be at least 2 characters long', 400);
  }

  // Validate Studio Name
  if (!studioName || studioName.length < 2) {
    return errorResponse('Validation Error', 'Studio name must be at least 2 characters long', 400);
  }

  // Validate UPI ID format
  const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z0-9]{2,64}$/;
  if (!upiId || !upiRegex.test(upiId)) {
    return errorResponse('Validation Error', `Invalid UPI ID format: "${upiId}". Expected format: handle@bank`, 400);
  }

  // Validate Forward Email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!forwardEmail || !emailRegex.test(forwardEmail)) {
    return errorResponse('Validation Error', `Invalid forward email format: "${forwardEmail}"`, 400);
  }

  // Parse or default allowed senders
  let allowedSendersList: string[] = ['alerts@hdfcbank.com', 'instalerts@hdfcbank.net', 'alerts@icicibank.com'];
  const rawSenders = body.allowedSenders ?? body.allowed_senders_json;
  if (Array.isArray(rawSenders)) {
    allowedSendersList = rawSenders.map((s) => String(s).trim()).filter(Boolean);
  } else if (typeof rawSenders === 'string' && rawSenders.trim()) {
    try {
      const parsed = JSON.parse(rawSenders);
      if (Array.isArray(parsed)) {
        allowedSendersList = parsed.map((s) => String(s).trim()).filter(Boolean);
      } else {
        allowedSendersList = rawSenders.split(',').map((s) => s.trim()).filter(Boolean);
      }
    } catch {
      allowedSendersList = rawSenders.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }

  if (allowedSendersList.length === 0) {
    allowedSendersList = ['alerts@hdfcbank.com', 'alerts@icicibank.com'];
  }

  const allowedSendersJson = JSON.stringify(allowedSendersList);

  try {
    // Check for duplicate forward_email
    const existing = await env.DB.prepare(
      'SELECT id, name FROM photographers WHERE forward_email = ?;'
    ).bind(forwardEmail).first<{ id: string; name: string }>();

    if (existing) {
      return errorResponse(
        'Conflict',
        `A photographer with forward email "${forwardEmail}" already exists (ID: ${existing.id})`,
        409
      );
    }

    const id = `photo_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const createdAt = Date.now();

    await env.DB.prepare(`
      INSERT INTO photographers (id, name, studio_name, upi_id, forward_email, allowed_senders_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?);
    `).bind(id, name, studioName, upiId, forwardEmail, allowedSendersJson, createdAt).run();

    const createdRecord: Photographer = {
      id,
      name,
      studio_name: studioName,
      upi_id: upiId,
      forward_email: forwardEmail,
      allowed_senders_json: allowedSendersJson,
      created_at: createdAt,
    };

    return jsonResponse(
      {
        ok: true,
        photographer: {
          ...createdRecord,
          events_count: 0,
          allowed_senders: allowedSendersList,
        },
        timestamp: createdAt,
      },
      201
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to create photographer: ${msg}`, 500);
  }
}
