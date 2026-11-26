import type { Env } from './types.ts';
import type { HealthResponse, ApiErrorResponse } from '../shared/types.ts';
import { handleGetPhotographers, handleCreatePhotographer } from './routes/photographers.ts';
import { handleGetEvents, handleGetEventById, handleCreateEvent } from './routes/events.ts';
import { handleCartQuote } from './routes/cart.ts';
import {
  handleCreatePaymentRequest,
  handleGetPaymentRequest,
  handleExpirePaymentRequestNow,
  handleListPaymentRequests,
} from './routes/payments.ts';
import { handleListTransactions } from './routes/transactions.ts';
import { handleRunDemoScenario } from './routes/demo.ts';
import { handleGetEmailAuditLogs, handleSimulateEmail } from './routes/auditLogs.ts';
import { processInboundEmail } from './email/pipeline.ts';
import { JSON_HEADERS } from './utils.ts';

/**
 * KwikFrame Worker Entrypoint
 *
 * Provides:
 * 1. GET /api/health - Validates D1 connectivity and returns entity counts
 * 2. GET /api/photographers & POST /api/photographers - Photographer listing & onboarding
 * 3. GET /api/events & POST /api/events - Event management with photographer join
 * 4. GET /api/events/:eventId - Event details with ordered photos
 * 5. POST /api/cart/quote - Authoritative D1 cart price calculation & validation
 * 6. POST /api/payment-requests - Creates 5-minute time-bounded UPI payment requests
 * 7. GET /api/payment-requests/:requestId - Live status polling, countdown & unlocked photo URLs
 * 8. POST /api/payment-requests/:requestId/expire-now - Immediate expiry simulation helper
 * 9. GET /api/email-audit-logs - Query recent email authenticity & rejection audit records
 * 10. POST /api/email/simulate - Dev & test simulation endpoint for inbound bank alert emails
 * 11. Structured JSON error responses for unknown /api/* routes
 * 12. Fallback to static assets via env.ASSETS for SPA client routing
 * 13. email() entrypoint for native Cloudflare Email Routing
 */
export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Handle CORS preflight requests
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: JSON_HEADERS,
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

  async email(message: ForwardableEmailMessage, env: Env, _ctx: ExecutionContext): Promise<void> {
    console.log(
      `[KwikFrame Email Receiver] Received inbound email from ${message.from} to ${message.to}`
    );
    try {
      await processInboundEmail(
        {
          raw: message.raw,
          envelopeTo: message.to,
          envelopeFrom: message.from,
          headers: message.headers,
        },
        env
      );
    } catch (err: unknown) {
      console.error('[KwikFrame Email Receiver] Inbound email processing error:', err);
    }
  },
};

/**
 * Handles all /api/* requests with strict routing and validation
 */
async function handleApiRequest(url: URL, request: Request, env: Env): Promise<Response> {
  const pathname = url.pathname;
  const method = request.method;

  // 1. Health check: GET /api/health
  if (pathname === '/api/health' && method === 'GET') {
    try {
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
        timestamp: Date.now(),
      };

      return new Response(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: JSON_HEADERS,
      });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      const errorPayload: ApiErrorResponse = {
        ok: false,
        error: 'Database Error',
        message: `Failed to query D1 database: ${errorMessage}`,
        timestamp: Date.now(),
      };
      return new Response(JSON.stringify(errorPayload, null, 2), {
        status: 500,
        headers: JSON_HEADERS,
      });
    }
  }

  // 2. Photographers: GET /api/photographers
  if (pathname === '/api/photographers' && method === 'GET') {
    return handleGetPhotographers(env);
  }

  // 3. Photographers: POST /api/photographers
  if (pathname === '/api/photographers' && method === 'POST') {
    return handleCreatePhotographer(request, env);
  }

  // 4. Events: GET /api/events
  if (pathname === '/api/events' && method === 'GET') {
    return handleGetEvents(env);
  }

  // 5. Events: POST /api/events
  if (pathname === '/api/events' && method === 'POST') {
    return handleCreateEvent(request, env);
  }

  // 6. Single Event: GET /api/events/:eventId
  if (pathname.startsWith('/api/events/') && method === 'GET') {
    const eventId = pathname.slice('/api/events/'.length).trim();
    if (eventId) {
      return handleGetEventById(eventId, env);
    }
  }

  // 7. Cart Quote: POST /api/cart/quote
  if (pathname === '/api/cart/quote' && method === 'POST') {
    return handleCartQuote(request, env);
  }

  // 8. Create Payment Request: POST /api/payment-requests
  if (pathname === '/api/payment-requests' && method === 'POST') {
    return handleCreatePaymentRequest(request, env);
  }

  // 8b. List Payment Requests: GET /api/payment-requests
  if (pathname === '/api/payment-requests' && method === 'GET') {
    return handleListPaymentRequests(url, env);
  }

  // 9. Expire Payment Request Immediately (Demo/Test): POST /api/payment-requests/:requestId/expire-now
  if (pathname.startsWith('/api/payment-requests/') && pathname.endsWith('/expire-now') && method === 'POST') {
    const withoutPrefix = pathname.slice('/api/payment-requests/'.length);
    const requestId = withoutPrefix.slice(0, withoutPrefix.length - '/expire-now'.length).trim();
    if (requestId) {
      return handleExpirePaymentRequestNow(requestId, env);
    }
  }

  // 10. Get Payment Request & Live Status: GET /api/payment-requests/:requestId
  if (pathname.startsWith('/api/payment-requests/') && method === 'GET') {
    const requestId = pathname.slice('/api/payment-requests/'.length).trim();
    if (requestId) {
      return handleGetPaymentRequest(requestId, env);
    }
  }

  // 11. Processed Transactions: GET /api/transactions
  if (pathname === '/api/transactions' && method === 'GET') {
    return handleListTransactions(url, env);
  }

  // 12. Demo Scenario Runner: POST /api/demo/run-scenario
  if (pathname === '/api/demo/run-scenario' && method === 'POST') {
    return handleRunDemoScenario(request, env);
  }

  // 11. Seed Summary: GET /api/seed-summary
  if (pathname === '/api/seed-summary' && method === 'GET') {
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
        { status: 200, headers: JSON_HEADERS }
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(
        JSON.stringify({ ok: false, error: 'Database Error', message: msg, timestamp: Date.now() }),
        { status: 500, headers: JSON_HEADERS }
      );
    }
  }

  // 12. Email Audit Logs: GET /api/email-audit-logs
  if (pathname === '/api/email-audit-logs' && method === 'GET') {
    return handleGetEmailAuditLogs(url, env);
  }

  // 13. Simulate Inbound Email (Dev/Test): POST /api/email/simulate
  if (pathname === '/api/email/simulate' && method === 'POST') {
    return handleSimulateEmail(request, env);
  }

  // Unknown /api/* route handler
  const notFoundPayload: ApiErrorResponse = {
    ok: false,
    error: 'Not Found',
    message: `API route not found: ${pathname}`,
    timestamp: Date.now(),
  };

  return new Response(JSON.stringify(notFoundPayload, null, 2), {
    status: 404,
    headers: JSON_HEADERS,
  });
}
