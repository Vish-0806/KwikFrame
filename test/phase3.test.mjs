import { test, describe, before, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

describe('KwikFrame Phase 3 Verification Test Suite: 5-Minute Payment Requests & UPI Intent Flow', () => {
  let db;
  let worker;

  function createD1Mock(syncDb) {
    return {
      prepare(query) {
        let boundParams = [];
        return {
          bind(...params) {
            boundParams = params;
            return this;
          },
          async all() {
            const stmt = syncDb.prepare(query);
            const results = stmt.all(...boundParams);
            return { results, success: true, meta: {} };
          },
          async first(col) {
            const stmt = syncDb.prepare(query);
            const row = stmt.get(...boundParams);
            if (!row) return null;
            if (col) return row[col];
            return row;
          },
          async run() {
            const stmt = syncDb.prepare(query);
            stmt.run(...boundParams);
            return { success: true, meta: {} };
          },
        };
      },
      async batch(statements) {
        const results = [];
        for (const stmt of statements) {
          const res = await stmt.all();
          results.push(res);
        }
        return results;
      },
    };
  }

  before(async () => {
    // 1. Initialize SQLite in-memory DB with schema and seed data
    db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');

    const migration1 = fs.readFileSync(path.resolve('migrations', '0001_init.sql'), 'utf-8');
    db.exec(migration1);

    const migration2 = fs.readFileSync(path.resolve('migrations', '0002_seed.sql'), 'utf-8');
    db.exec(migration2);

    // 2. Import Worker fetch handler
    const workerModule = await import('../src/worker/index.ts');
    worker = workerModule.default;
  });

  describe('Create Payment Request (POST /api/payment-requests)', () => {
    it('creates a strict 5-minute payment request for Photographer 1 (Garba Night 1)', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_01', 'photo_garba_02'], // 2 photos @ 15000 = 30000 paise (₹300.00)
          guestSessionId: 'guest_test_session_101',
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 201);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.ok(body.request.id.startsWith('req_'));
      assert.equal(body.request.event_id, 'evt_garba_2026_01');
      assert.equal(body.request.photographer_id, 'photographer_rohan_01');
      assert.equal(body.request.guest_session_id, 'guest_test_session_101');
      assert.equal(body.request.status, 'PENDING');
      assert.equal(body.request.expected_amount_paise, 30000);

      // Verify Strict 5-Minute Expiry (300,000 ms)
      const diff = body.request.expires_at - body.request.created_at;
      assert.equal(diff, 300_000, 'Expiry window must be strictly 300,000 ms (5 minutes)');
      assert.ok(body.remainingMs > 298_000 && body.remainingMs <= 300_000);

      // Verify Short Reference Code format: KF- + 6 chars
      assert.match(body.request.short_ref, /^KF-[A-Z0-9]{6}$/);

      // Verify UPI Intent URI parameters
      const upiUri = body.upi.uri;
      assert.ok(upiUri.startsWith('upi://pay?'));
      const parsedUrl = new URL(upiUri);
      assert.equal(parsedUrl.searchParams.get('pa'), 'rohan.garba@okhdfcbank');
      assert.equal(parsedUrl.searchParams.get('am'), '300.00');
      assert.equal(parsedUrl.searchParams.get('cu'), 'INR');
      assert.equal(parsedUrl.searchParams.get('tn'), body.request.short_ref);

      // Verify D1 Persistence
      const saved = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(body.request.id);
      assert.ok(saved);
      assert.equal(saved.expected_amount_paise, 30000);
      assert.equal(saved.status, 'PENDING');
    });

    it('creates a 5-minute payment request for Photographer 2 (Marathon)', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_bengaluru10k_2026_01',
          selectedPhotoIds: ['photo_marathon_01'], // 1 photo @ 20000 = 20000 paise (₹200.00)
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 201);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.request.expected_amount_paise, 20000);
      assert.equal(body.upi.payeeVpa, 'ananya.racepix@okicici');
      assert.equal(body.upi.formattedAmount, '₹200.00');

      const parsedUrl = new URL(body.upi.uri);
      assert.equal(parsedUrl.searchParams.get('pa'), 'ananya.racepix@okicici');
      assert.equal(parsedUrl.searchParams.get('am'), '200.00');
      assert.equal(parsedUrl.searchParams.get('cu'), 'INR');
    });

    it('rejects empty selectedPhotoIds with 400', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: [],
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.match(body.message, /non-empty array/);
    });

    it('rejects cross-event photo selection with 400', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_01', 'photo_marathon_01'], // marathon photo in garba event
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.match(body.message, /Cross-event selection rejected/);
    });

    it('rejects unknown photo ID with 400', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_01', 'unknown_photo_999'],
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.match(body.message, /do not exist/);
    });
  });

  describe('Get & Poll Payment Request Status (GET /api/payment-requests/:requestId)', () => {
    let activeRequestId;

    before(async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_03', 'photo_garba_04'],
        }),
      });
      const res = await worker.fetch(req, env, {});
      const body = await res.json();
      activeRequestId = body.request.id;
    });

    it('returns active PENDING status with countdown ms and locks highres_url', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request(`http://localhost:8787/api/payment-requests/${activeRequestId}`, { method: 'GET' });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.request.status, 'PENDING');
      assert.ok(body.remainingMs > 0);
      assert.equal(body.unlockedPhotos.length, 0, 'Must NOT unlock photos while status is PENDING');

      // highres_url on selectedPhotos must be sanitized to null prior to payment
      for (const p of body.selectedPhotos) {
        assert.equal(p.highres_url, null, 'highres_url must be null for unpaid pending request');
        assert.ok(p.preview_url.length > 0, 'preview_url should be present');
      }
    });

    it('returns 404 for non-existent requestId', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests/req_non_existent_123', { method: 'GET' });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 404);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.equal(body.error, 'Not Found');
    });

    it('unlocks highres photos strictly when status is updated to SUCCESS', async () => {
      // Simulate Phase 4 bank-email match setting status to SUCCESS
      db.prepare("UPDATE payment_requests SET status = 'SUCCESS', confirmed_at = ? WHERE id = ?").run(
        Date.now(),
        activeRequestId
      );

      const env = { DB: createD1Mock(db) };
      const req = new Request(`http://localhost:8787/api/payment-requests/${activeRequestId}`, { method: 'GET' });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.request.status, 'SUCCESS');
      assert.equal(body.unlockedPhotos.length, 2, 'Must unlock photos when status is SUCCESS');
      assert.ok(body.unlockedPhotos[0].highres_url.includes('highres.svg'));
      assert.ok(body.selectedPhotos[0].highres_url.includes('highres.svg'));
    });
  });

  describe('Expiry Handling & Test Expiry Helper (POST /api/payment-requests/:requestId/expire-now)', () => {
    let pendingRequestId;

    before(async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_05'],
        }),
      });
      const res = await worker.fetch(req, env, {});
      const body = await res.json();
      pendingRequestId = body.request.id;
    });

    it('immediately expires a pending request on POST /expire-now', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request(`http://localhost:8787/api/payment-requests/${pendingRequestId}/expire-now`, {
        method: 'POST',
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.status, 'EXPIRED');

      // Subsequent GET returns EXPIRED with 0 remaining ms and locked photos
      const getReq = new Request(`http://localhost:8787/api/payment-requests/${pendingRequestId}`, { method: 'GET' });
      const getRes = await worker.fetch(getReq, env, {});
      const getBody = await getRes.json();
      assert.equal(getBody.request.status, 'EXPIRED');
      assert.equal(getBody.remainingMs, 0);
      assert.equal(getBody.unlockedPhotos.length, 0);
    });

    it('rejects expiring an already SUCCESS request with 409 Conflict', async () => {
      // Create and set a request to SUCCESS
      const env = { DB: createD1Mock(db) };
      const createReq = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_06'],
        }),
      });
      const createRes = await worker.fetch(createReq, env, {});
      const createBody = await createRes.json();
      const successRequestId = createBody.request.id;

      db.prepare("UPDATE payment_requests SET status = 'SUCCESS' WHERE id = ?").run(successRequestId);

      const expireReq = new Request(`http://localhost:8787/api/payment-requests/${successRequestId}/expire-now`, {
        method: 'POST',
      });
      const expireRes = await worker.fetch(expireReq, env, {});
      assert.equal(expireRes.status, 409);
      const expireBody = await expireRes.json();
      assert.equal(expireBody.ok, false);
      assert.equal(expireBody.error, 'Conflict');
    });

    it('automatically transitions status to EXPIRED on GET if current time exceeds expires_at', async () => {
      // Create request with expired timestamp in D1
      const env = { DB: createD1Mock(db) };
      const createReq = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_bengaluru10k_2026_01',
          selectedPhotoIds: ['photo_marathon_02'],
        }),
      });
      const createRes = await worker.fetch(createReq, env, {});
      const createBody = await createRes.json();
      const autoExpireReqId = createBody.request.id;

      // Force expires_at to be in the past while maintaining CHECK (expires_at > created_at)
      const pastCreated = Date.now() - 305_000;
      const pastExpiry = Date.now() - 5_000;
      db.prepare('UPDATE payment_requests SET created_at = ?, expires_at = ? WHERE id = ?').run(
        pastCreated,
        pastExpiry,
        autoExpireReqId
      );

      // GET request should detect expiration and update D1 atomically
      const getReq = new Request(`http://localhost:8787/api/payment-requests/${autoExpireReqId}`, { method: 'GET' });
      const getRes = await worker.fetch(getReq, env, {});
      const getBody = await getRes.json();

      assert.equal(getBody.request.status, 'EXPIRED');
      assert.equal(getBody.remainingMs, 0);

      // Verify in DB that status is persisted as EXPIRED
      const dbRow = db.prepare('SELECT status FROM payment_requests WHERE id = ?').get(autoExpireReqId);
      assert.equal(dbRow.status, 'EXPIRED');
    });
  });
});
