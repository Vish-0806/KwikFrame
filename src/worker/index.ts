import type { Env } from './types';
import type { HealthResponse, ApiErrorResponse } from '../shared/types';

/**
 * KwikFrame Worker Entrypoint
 *
 * Provides:
 * 1. GET /api/health - Validates D1 connectivity and returns entity counts
 * 2. Structured JSON error responses for unknown /api/* routes
 * 3. Fallback to static assets via env.ASSETS for SPA client routing
 * 4. email() entrypoint for Cloudflare Email Routing in Phase 2
 */
export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Handle CORS preflight requests
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    // API Routing
    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(url, request, env);
    }

    // Static Asset Serving (Frontend React SPA)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('KwikFrame Service Ready. Frontend assets not mounted.', {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  },

  async email(message: ForwardableEmailMessage, _env: Env, _ctx: ExecutionContext): Promise<void> {
    console.log(
      `[KwikFrame Email Receiver] Received inbound email from ${message.from} to ${message.to}`
    );
    // Email parsing, bank alert validation, and UTR/txn matching will be activated in Phase 2.
  },
};

/**
 * Handles all /api/* requests
 */
async function handleApiRequest(url: URL, request: Request, env: Env): Promise<Response> {
  const jsonHeaders = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Access-Control-Allow-Origin': '*',
  };

  // GET /api/health
  if (url.pathname === '/api/health' && request.method === 'GET') {
    try {
      // Execute batched count queries across all 6 core tables in a single D1 roundtrip
      const results = await env.DB.batch<{ c: number }>([
        env.DB.prepare('SELECT COUNT(*) as c FROM photographers'),
        env.DB.prepare('SELECT COUNT(*) as c FROM events'),
        env.DB.prepare('SELECT COUNT(*) as c FROM photos'),
        env.DB.prepare('SELECT COUNT(*) as c FROM payment_requests'),
        env.DB.prepare('SELECT COUNT(*) as c FROM processed_transactions'),
        env.DB.prepare('SELECT COUNT(*) as c FROM email_audit_logs'),
      ]);

      const counts = {
        photographers: results[0]?.results?.[0]?.c ?? 0,
        events: results[1]?.results?.[0]?.c ?? 0,
        photos: results[2]?.results?.[0]?.c ?? 0,
        paymentRequests: results[3]?.results?.[0]?.c ?? 0,
        processedTransactions: results[4]?.results?.[0]?.c ?? 0,
        emailAuditLogs: results[5]?.results?.[0]?.c ?? 0,
      };

      const payload: HealthResponse = {
        ok: true,
        service: 'kwikframe',
        counts,
        timestamp: Date.now(), // Epoch milliseconds
      };

      return new Response(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: jsonHeaders,
      });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('[Health Check Failed]', errorMessage);

      const errorPayload: ApiErrorResponse = {
        ok: false,
        error: 'Database Error',
        message: `Failed to query D1 database: ${errorMessage}`,
        timestamp: Date.now(),
      };

      return new Response(JSON.stringify(errorPayload, null, 2), {
        status: 500,
        headers: jsonHeaders,
      });
    }
  }

  // GET /api/seed-summary - Convenient inspection endpoint returning seeded data for UI verification
  if (url.pathname === '/api/seed-summary' && request.method === 'GET') {
    try {
      const photographers = await env.DB.prepare('SELECT * FROM photographers ORDER BY created_at ASC').all();
      const events = await env.DB.prepare('SELECT * FROM events ORDER BY created_at ASC').all();
      const photos = await env.DB.prepare('SELECT * FROM photos ORDER BY sort_order ASC').all();

      return new Response(
        JSON.stringify(
          {
            ok: true,
            photographers: photographers.results,
            events: events.results,
            photos: photos.results,
            timestamp: Date.now(),
          },
          null,
          2
        ),
        { status: 200, headers: jsonHeaders }
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(
        JSON.stringify({ ok: false, error: 'Database Error', message: msg, timestamp: Date.now() }),
        { status: 500, headers: jsonHeaders }
      );
    }
  }

  // Unknown /api/* route handler
  const notFoundPayload: ApiErrorResponse = {
    ok: false,
    error: 'Not Found',
    message: `API route not found: ${url.pathname}`,
    timestamp: Date.now(),
  };

  return new Response(JSON.stringify(notFoundPayload, null, 2), {
    status: 404,
    headers: jsonHeaders,
  });
}
