import type { Env } from '../types.ts';
import type { EmailAuditLog, EmailAuditLogsResponse } from '../../shared/types.ts';
import { processInboundEmail } from '../email/pipeline.ts';
import { jsonResponse, errorResponse } from '../utils.ts';

/**
 * GET /api/email-audit-logs
 *
 * Query params:
 * - photographerId: filter by specific photographer ID
 * - limit: max records to return (default 50, max 100)
 */
export async function handleGetEmailAuditLogs(url: URL, env: Env): Promise<Response> {
  try {
    const photographerId = url.searchParams.get('photographerId')?.trim();
    const limitParam = parseInt(url.searchParams.get('limit') || '50', 10);
    const limit = Math.max(1, Math.min(isNaN(limitParam) ? 50 : limitParam, 100));

    let query: string;
    let bindings: unknown[];

    if (photographerId) {
      query = 'SELECT * FROM email_audit_logs WHERE photographer_id = ? ORDER BY received_at DESC LIMIT ?';
      bindings = [photographerId, limit];
    } else {
      query = 'SELECT * FROM email_audit_logs ORDER BY received_at DESC LIMIT ?';
      bindings = [limit];
    }

    const result = await env.DB.prepare(query).bind(...bindings).all<EmailAuditLog>();
    const logs = result.results || [];

    const responsePayload: EmailAuditLogsResponse = {
      ok: true,
      logs,
      count: logs.length,
      timestamp: Date.now(),
    };

    return jsonResponse(responsePayload);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to retrieve email audit logs: ${msg}`, 500);
  }
}

/**
 * POST /api/email/simulate
 *
 * Test/Dev helper to simulate an inbound bank alert email.
 * Accepts either:
 * - Content-Type: application/json -> { rawEmail, envelopeTo?, envelopeFrom?, testBypassAuth? }
 * - Content-Type: text/plain or message/rfc822 -> raw MIME string
 */
export async function handleSimulateEmail(request: Request, env: Env): Promise<Response> {
  try {
    const contentType = request.headers.get('content-type') || '';
    let rawEmail = '';
    let envelopeTo: string | undefined;
    let envelopeFrom: string | undefined;
    let testBypassAuth = false;
    let skipMatching = false;

    if (contentType.includes('application/json')) {
      const body = (await request.json()) as {
        rawEmail?: string;
        raw?: string;
        envelopeTo?: string;
        envelopeFrom?: string;
        testBypassAuth?: boolean;
        skipMatching?: boolean;
      };

      rawEmail = body.rawEmail || body.raw || '';
      envelopeTo = body.envelopeTo;
      envelopeFrom = body.envelopeFrom;
      testBypassAuth = !!body.testBypassAuth;
      skipMatching = !!body.skipMatching;
    } else {
      rawEmail = await request.text();
    }

    if (!rawEmail.trim()) {
      return errorResponse('Validation Error', 'rawEmail content must not be empty', 400);
    }

    const result = await processInboundEmail(
      {
        raw: rawEmail,
        envelopeTo,
        envelopeFrom,
      },
      env,
      { testBypassAuth, skipMatching }
    );

    return jsonResponse(result, result.ok ? 200 : 200);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Email Processing Error', `Failed to simulate inbound email: ${msg}`, 500);
  }
}
