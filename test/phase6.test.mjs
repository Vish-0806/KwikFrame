import { test, describe, before, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

describe('KwikFrame Phase 6 Verification Test Suite: Demo Lab, Observability & Multi-Photographer E2E', () => {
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

    // 2. Import Worker entrypoint
    const workerModule = await import('../src/worker/index.ts');
    worker = workerModule.default;
  });

  describe('1. Observability API Endpoints (Payment Requests & Transactions)', () => {
    it('GET /api/payment-requests: returns recent requests enriched with event & photographer metadata', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests');
      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.ok, true);
      assert.ok(Array.isArray(data.requests));
      assert.equal(typeof data.count, 'number');
    });

    it('GET /api/payment-requests: filters by photographerId query parameter', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests?photographerId=photographer_rohan_01');
      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.ok, true);
      data.requests.forEach((r) => {
        assert.equal(r.photographer_id, 'photographer_rohan_01');
      });
    });

    it('GET /api/transactions: returns recent processed transactions with matched details', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/transactions');
      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.ok, true);
      assert.ok(Array.isArray(data.transactions));
      assert.equal(typeof data.count, 'number');
    });

    it('GET /api/transactions: filters by photographerId query parameter', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/transactions?photographerId=photographer_ananya_02');
      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.ok, true);
      data.transactions.forEach((t) => {
        assert.equal(t.photographer_id, 'photographer_ananya_02');
      });
    });

    it('POST /api/demo/run-scenario: rejects invalid scenario with 400 Validation Error', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/demo/run-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario: 'invalid_scenario_type' }),
      });
      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 400);

      const data = await res.json();
      assert.equal(data.ok, false);
      assert.equal(data.error, 'Validation Error');
    });
  });

  describe('2. Scenario 1: Happy-Path 5-Min Payment & Selective Unlock Across Photographers', () => {
    let unlockedPhotoP1;
    let unlockedPhotoP2;

    it('executes valid_payment for Photographer 1 (Rohan Garba Frames) and unlocks photo', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/demo/run-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: 'valid_payment',
          photographerId: 'photographer_rohan_01',
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.scenario, 'valid_payment');
      assert.equal(data.photographerId, 'photographer_rohan_01');
      assert.equal(data.status, 'SUCCESS');
      assert.equal(data.outcome, 'MATCHED');
      assert.equal(data.photosLocked, false);
      assert.ok(data.unlockedPhotos && data.unlockedPhotos.length > 0);
      assert.ok(data.unlockedPhotos[0].highres_url);
      unlockedPhotoP1 = data.unlockedPhotos[0];

      // Verify in DB that payment request is SUCCESS and matched to bank_txn_id
      const prRow = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(data.requestId);
      assert.equal(prRow.status, 'SUCCESS');
      assert.equal(prRow.matched_txn_id, data.bankTxnId);
      assert.ok(prRow.confirmed_at > 0);

      // Verify in DB that processed_transactions has MATCHED
      const ptRow = db.prepare('SELECT * FROM processed_transactions WHERE bank_txn_id = ?').get(data.bankTxnId);
      assert.equal(ptRow.outcome, 'MATCHED');
      assert.equal(ptRow.matched_request_id, data.requestId);
    });

    it('executes valid_payment for Photographer 2 (Ananya RacePix) and unlocks photo with Marathon pricing', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/demo/run-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: 'valid_payment',
          photographerId: 'photographer_ananya_02',
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.scenario, 'valid_payment');
      assert.equal(data.photographerId, 'photographer_ananya_02');
      assert.equal(data.status, 'SUCCESS');
      assert.equal(data.outcome, 'MATCHED');
      assert.equal(data.amountPaise, 20000); // Ananya Marathon price = 20000 paise
      assert.equal(data.photosLocked, false);
      assert.ok(data.unlockedPhotos && data.unlockedPhotos.length > 0);
      assert.ok(data.unlockedPhotos[0].highres_url);
      unlockedPhotoP2 = data.unlockedPhotos[0];
    });

    it('verifies that unlocked photo assets actually exist on disk', () => {
      assert.ok(unlockedPhotoP1);
      assert.ok(unlockedPhotoP2);

      const p1Path = path.resolve('public', unlockedPhotoP1.highres_url.replace(/^\//, ''));
      const p2Path = path.resolve('public', unlockedPhotoP2.highres_url.replace(/^\//, ''));

      assert.ok(fs.existsSync(p1Path), `File should exist: ${p1Path}`);
      assert.ok(fs.existsSync(p2Path), `File should exist: ${p2Path}`);
    });
  });

  describe('3. Scenario 2: Untrusted / Spoofed Email Rejection', () => {
    it('executes spoofed_email scenario: rejects email at trust gate and keeps photos strictly locked', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/demo/run-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: 'spoofed_email',
          photographerId: 'photographer_rohan_01',
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.scenario, 'spoofed_email');
      assert.equal(data.photosLocked, true);
      assert.equal(data.unlockedPhotos.length, 0);
      assert.equal(data.outcome, 'UNTRUSTED_REJECTED');
      assert.ok(data.auditDecision.includes('REJECTED'));

      // Verify audit log has auth_check_passed = 0
      const auditLog = db.prepare(
        'SELECT * FROM email_audit_logs WHERE photographer_id = ? ORDER BY received_at DESC LIMIT 1'
      ).get('photographer_rohan_01');
      assert.equal(auditLog.auth_check_passed, 0);
    });
  });

  describe('4. Scenario 3: Duplicate UTR / Replay Attack Prevention', () => {
    it('executes duplicate_replay scenario: detects already-processed UTR and ignores idempotently', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/demo/run-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: 'duplicate_replay',
          photographerId: 'photographer_rohan_01',
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.scenario, 'duplicate_replay');
      assert.equal(data.outcome, 'DUPLICATE_IGNORED');
      assert.equal(data.photosLocked, true);
      assert.equal(data.unlockedPhotos.length, 0);
      assert.ok(data.auditDecision.includes('DUPLICATE'));
    });
  });

  describe('5. Scenario 4: Strict 5-Minute Window & Late Payment Isolation', () => {
    it('executes late_payment scenario: isolates late credit as LATE_PAYMENT_FLAGGED and NEVER unlocks photos', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/demo/run-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: 'late_payment',
          photographerId: 'photographer_rohan_01',
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.scenario, 'late_payment');
      assert.equal(data.status, 'LATE_PAYMENT_FLAGGED');
      assert.equal(data.outcome, 'LATE_NO_UNLOCK');
      assert.equal(data.photosLocked, true);
      assert.equal(data.unlockedPhotos.length, 0);

      // Verify DB payment request row is LATE_PAYMENT_FLAGGED
      const prRow = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(data.requestId);
      assert.equal(prRow.status, 'LATE_PAYMENT_FLAGGED');
      assert.equal(prRow.confirmed_at, null); // never confirmed

      // Verify DB processed_transactions row is LATE_NO_UNLOCK
      const ptRow = db.prepare('SELECT * FROM processed_transactions WHERE bank_txn_id = ?').get(data.bankTxnId);
      assert.equal(ptRow.outcome, 'LATE_NO_UNLOCK');
      assert.equal(ptRow.matched_request_id, data.requestId);

      // Verify GET /api/payment-requests/:id strictly keeps highres_url hidden
      const pollReq = new Request(`http://localhost:8787/api/payment-requests/${data.requestId}`);
      const pollRes = await worker.fetch(pollReq, env, {});
      const pollData = await pollRes.json();
      assert.equal(pollData.request.status, 'LATE_PAYMENT_FLAGGED');
      assert.equal(pollData.unlockedPhotos.length, 0);
      assert.equal(pollData.selectedPhotos[0].highres_url, null);
    });
  });
});
