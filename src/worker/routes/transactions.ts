import type { Env } from '../types.ts';
import type {
  TransactionsListResponse,
  EnrichedProcessedTransaction,
} from '../../shared/types.ts';
import { jsonResponse, errorResponse } from '../utils.ts';

/**
 * GET /api/transactions
 * Lists recent processed bank transactions with photographer and matched request details.
 *
 * Query params:
 * - photographerId: filter by specific photographer ID
 * - limit: max records to return (default 50, max 100)
 */
export async function handleListTransactions(url: URL, env: Env): Promise<Response> {
  try {
    const photographerId = url.searchParams.get('photographerId')?.trim();
    const limitParam = parseInt(url.searchParams.get('limit') || '50', 10);
    const limit = Math.max(1, Math.min(isNaN(limitParam) ? 50 : limitParam, 100));

    let query = `
      SELECT 
        pt.*,
        p.name AS photographer_name,
        p.studio_name,
        pr.short_ref AS matched_short_ref,
        pr.expected_amount_paise AS matched_amount_paise
      FROM processed_transactions pt
      JOIN photographers p ON pt.photographer_id = p.id
      LEFT JOIN payment_requests pr ON pt.matched_request_id = pr.id
    `;
    const bindings: unknown[] = [];

    if (photographerId) {
      query += ' WHERE pt.photographer_id = ?';
      bindings.push(photographerId);
    }

    query += ' ORDER BY pt.created_at DESC LIMIT ?;';
    bindings.push(limit);

    const result = await env.DB.prepare(query).bind(...bindings).all<EnrichedProcessedTransaction>();
    const transactions = result.results || [];

    const responsePayload: TransactionsListResponse = {
      ok: true,
      transactions,
      count: transactions.length,
      timestamp: Date.now(),
    };

    return jsonResponse(responsePayload);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return errorResponse('Database Error', `Failed to retrieve transactions: ${msg}`, 500);
  }
}
