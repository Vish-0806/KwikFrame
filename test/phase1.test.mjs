import { test, describe, before, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Import compiled worker handler or build dynamic runner
describe('KwikFrame Phase 1 Verification Test Suite', () => {
  let db;

  // Adapt node:sqlite to Cloudflare D1 interface
  function createD1Mock(syncDb) {
    return {
      prepare(query) {
        return {
          bind(...params) {
            return this;
          },
          async all() {
            const stmt = syncDb.prepare(query);
            const results = stmt.all();
            return { results, success: true, meta: {} };
          },
          async run() {
            const stmt = syncDb.prepare(query);
            stmt.run();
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

  before(() => {
    // Initialize in-memory SQLite database and execute migrations
    db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');

    const migration1 = fs.readFileSync(path.resolve('migrations', '0001_init.sql'), 'utf-8');
    db.exec(migration1);

    const migration2 = fs.readFileSync(path.resolve('migrations', '0002_seed.sql'), 'utf-8');
    db.exec(migration2);
  });

  describe('Database Schema & Integrity Constraints', () => {
    it('seeds exactly 2 photographers, 2 events, and 12 photos', () => {
      const photographers = db.prepare('SELECT COUNT(*) as c FROM photographers').get();
      assert.equal(photographers.c, 2);

      const events = db.prepare('SELECT COUNT(*) as c FROM events').get();
      assert.equal(events.c, 2);

      const photos = db.prepare('SELECT COUNT(*) as c FROM photos').get();
      assert.equal(photos.c, 12);

      const paymentRequests = db.prepare('SELECT COUNT(*) as c FROM payment_requests').get();
      assert.equal(paymentRequests.c, 0);

      const processedTxns = db.prepare('SELECT COUNT(*) as c FROM processed_transactions').get();
      assert.equal(processedTxns.c, 0);

      const auditLogs = db.prepare('SELECT COUNT(*) as c FROM email_audit_logs').get();
      assert.equal(auditLogs.c, 0);
    });

    it('enforces seed idempotency (INSERT OR IGNORE)', () => {
      const migration2 = fs.readFileSync(path.resolve('migrations', '0002_seed.sql'), 'utf-8');
      // Execute a second time
      db.exec(migration2);

      const photographers = db.prepare('SELECT COUNT(*) as c FROM photographers').get();
      assert.equal(photographers.c, 2, 'Photographer count should remain 2 after re-seeding');

      const photos = db.prepare('SELECT COUNT(*) as c FROM photos').get();
      assert.equal(photos.c, 12, 'Photo count should remain 12 after re-seeding');
    });

    it('verifies Photographer 1 (Rohan Garba Frames) specifications', () => {
      const p = db.prepare('SELECT * FROM photographers WHERE id = ?').get('photographer_rohan_01');
      assert.ok(p, 'Rohan must exist');
      assert.equal(p.name, 'Rohan Kulkarni');
      assert.equal(p.studio_name, 'Rohan Garba Frames');
      assert.equal(p.upi_id, 'rohan.garba@okhdfcbank');
      assert.equal(p.forward_email, 'p1-rohan@pay.kwikframe.example');
      const senders = JSON.parse(p.allowed_senders_json);
      assert.deepEqual(senders, ['alerts@hdfcbank.com', 'instalerts@hdfcbank.net']);

      const event = db.prepare('SELECT * FROM events WHERE id = ?').get('evt_garba_2026_01');
      assert.ok(event, 'Garba event must exist');
      assert.equal(event.photo_price_paise, 15000, 'Price must be 15000 paise (₹150)');

      const photos = db.prepare('SELECT * FROM photos WHERE event_id = ? ORDER BY sort_order ASC').all('evt_garba_2026_01');
      assert.equal(photos.length, 6, 'Should have 6 photos');
      assert.equal(photos[0].tag_or_bib, 'CIRC-01');
    });

    it('verifies Photographer 2 (Ananya RacePix) specifications', () => {
      const p = db.prepare('SELECT * FROM photographers WHERE id = ?').get('photographer_ananya_02');
      assert.ok(p, 'Ananya must exist');
      assert.equal(p.name, 'Ananya Menon');
      assert.equal(p.studio_name, 'Ananya RacePix');
      assert.equal(p.upi_id, 'ananya.racepix@okicici');
      assert.equal(p.forward_email, 'p2-ananya@pay.kwikframe.example');
      const senders = JSON.parse(p.allowed_senders_json);
      assert.deepEqual(senders, ['alerts@icicibank.com', 'credit_alerts@icici.com']);

      const event = db.prepare('SELECT * FROM events WHERE id = ?').get('evt_bengaluru10k_2026_01');
      assert.ok(event, 'Marathon event must exist');
      assert.equal(event.photo_price_paise, 20000, 'Price must be 20000 paise (₹200)');

      const photos = db.prepare('SELECT * FROM photos WHERE event_id = ? ORDER BY sort_order ASC').all('evt_bengaluru10k_2026_01');
      assert.equal(photos.length, 6, 'Should have 6 photos');
      assert.equal(photos[0].tag_or_bib, 'BIB-1042');
    });

    it('enforces CHECK (photo_price_paise > 0) on events', () => {
      assert.throws(() => {
        db.prepare(`
          INSERT INTO events (id, photographer_id, title, event_type, photo_price_paise, created_at)
          VALUES ('invalid_event', 'photographer_rohan_01', 'Free Photos', 'Testing', 0, 1732438800000)
        `).run();
      }, /CHECK constraint failed/);
    });

    it('enforces CHECK constraint on payment_requests status', () => {
      assert.throws(() => {
        db.prepare(`
          INSERT INTO payment_requests (
            id, photographer_id, event_id, guest_session_id, short_ref, selected_photo_ids_json,
            expected_amount_paise, upi_uri, status, created_at, expires_at
          ) VALUES (
            'req_invalid', 'photographer_rohan_01', 'evt_garba_2026_01', 'sess_1', 'REF123', '["photo_garba_01"]',
            15000, 'upi://pay?...', 'INVALID_STATUS', 1732438800000, 1732439100000
          )
        `).run();
      }, /CHECK constraint failed/);
    });

    it('enforces CHECK (expires_at > created_at) on payment_requests', () => {
      assert.throws(() => {
        db.prepare(`
          INSERT INTO payment_requests (
            id, photographer_id, event_id, guest_session_id, short_ref, selected_photo_ids_json,
            expected_amount_paise, upi_uri, status, created_at, expires_at
          ) VALUES (
            'req_invalid_time', 'photographer_rohan_01', 'evt_garba_2026_01', 'sess_1', 'REF123', '["photo_garba_01"]',
            15000, 'upi://pay?...', 'PENDING', 1732438800000, 1732438800000
          )
        `).run();
      }, /CHECK constraint failed/);
    });

    it('enforces bank_txn_id PRIMARY KEY uniqueness on processed_transactions (Double-spend prevention)', () => {
      db.prepare(`
        INSERT INTO processed_transactions (
          bank_txn_id, photographer_id, matched_request_id, amount_paise, txn_timestamp, outcome, raw_subject, sender_address, created_at
        ) VALUES (
          'UTR_HDFC_99887766', 'photographer_rohan_01', NULL, 15000, 1732438850000, 'UNMATCHED', 'Credit Alert', 'alerts@hdfcbank.com', 1732438855000
        )
      `).run();

      // Attempting to process the same UTR/bank_txn_id again must throw PRIMARY KEY constraint error
      assert.throws(() => {
        db.prepare(`
          INSERT INTO processed_transactions (
            bank_txn_id, photographer_id, matched_request_id, amount_paise, txn_timestamp, outcome, raw_subject, sender_address, created_at
          ) VALUES (
            'UTR_HDFC_99887766', 'photographer_rohan_01', NULL, 15000, 1732438860000, 'DUPLICATE_IGNORED', 'Credit Alert 2', 'alerts@hdfcbank.com', 1732438865000
          )
        `).run();
      }, /UNIQUE constraint failed: processed_transactions.bank_txn_id/);
    });

    it('enforces CHECK (auth_check_passed IN (0, 1)) on email_audit_logs', () => {
      assert.throws(() => {
        db.prepare(`
          INSERT INTO email_audit_logs (
            id, recipient_address, sender_address, photographer_id, auth_check_passed, auth_details, decision, decision_reason, received_at
          ) VALUES (
            'log_invalid', 'p1-rohan@pay.kwikframe.example', 'alerts@hdfcbank.com', 'photographer_rohan_01',
            2, 'SPF=pass', 'ALLOW', 'Valid', 1732438800000
          )
        `).run();
      }, /CHECK constraint failed/);
    });
  });

  describe('Worker Fetch API Handler (/api/health and routing)', () => {
    let worker;

    before(async () => {
      // Dynamic import of worker source or bundled code
      // We can test the handler by importing src/worker/index.ts via tsx or dynamic compile
      // Let's create a minimal test runner for Worker fetch
      const workerModule = await import('../src/worker/index.ts');
      worker = workerModule.default;
    });

    it('returns 200 with required JSON structure on GET /api/health', async () => {
      const d1Mock = createD1Mock(db);
      const req = new Request('http://localhost:8787/api/health', { method: 'GET' });
      const env = { DB: d1Mock };

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('Content-Type'), 'application/json');

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.service, 'kwikframe');
      assert.equal(typeof body.timestamp, 'number');
      assert.ok(body.timestamp > 1700000000000, 'Timestamp should be epoch ms');

      assert.deepEqual(body.counts, {
        photographers: 2,
        events: 2,
        photos: 12,
        paymentRequests: 0,
        processedTransactions: 1, // 1 inserted in previous test
        emailAuditLogs: 0,
      });
    });

    it('returns 404 with structured JSON error on unknown /api/* routes', async () => {
      const d1Mock = createD1Mock(db);
      const req = new Request('http://localhost:8787/api/unknown-endpoint', { method: 'GET' });
      const env = { DB: d1Mock };

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 404);
      assert.equal(res.headers.get('Content-Type'), 'application/json');

      const body = await res.json();
      assert.equal(body.ok, false);
      assert.equal(body.error, 'Not Found');
      assert.equal(body.message, 'API route not found: /api/unknown-endpoint');
      assert.equal(typeof body.timestamp, 'number');
    });

    it('returns 204 on OPTIONS CORS preflight', async () => {
      const d1Mock = createD1Mock(db);
      const req = new Request('http://localhost:8787/api/health', { method: 'OPTIONS' });
      const env = { DB: d1Mock };

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 204);
      assert.equal(res.headers.get('Access-Control-Allow-Origin'), '*');
    });

    it('serves static assets via env.ASSETS for non-API routes', async () => {
      const req = new Request('http://localhost:8787/events/garba', { method: 'GET' });
      let assetsCalled = false;
      const env = {
        DB: createD1Mock(db),
        ASSETS: {
          fetch: async (r) => {
            assetsCalled = true;
            return new Response('Mock SPA index.html', { status: 200 });
          },
        },
      };

      const res = await worker.fetch(req, env, {});
      assert.equal(assetsCalled, true);
      assert.equal(res.status, 200);
      assert.equal(await res.text(), 'Mock SPA index.html');
    });
  });

  describe('Static Photo Asset Integrity', () => {
    it('verifies all 24 sample SVG photo assets exist and are non-empty', () => {
      const sampleDir = path.resolve('public', 'sample-photos');
      const files = fs.readdirSync(sampleDir);
      assert.equal(files.length, 24, 'Must have 24 SVG files (12 preview + 12 highres)');

      for (const file of files) {
        const fullPath = path.join(sampleDir, file);
        const stats = fs.statSync(fullPath);
        assert.ok(stats.size > 200, `File ${file} should have valid SVG content (size: ${stats.size} bytes)`);
        const content = fs.readFileSync(fullPath, 'utf-8');
        assert.ok(content.startsWith('<?xml') || content.startsWith('<svg'), `${file} must be valid XML/SVG`);
        if (file.includes('preview')) {
          assert.ok(content.includes('PREVIEW') || content.includes('KWIKFRAME'), `${file} must contain watermark preview text`);
        }
        if (file.includes('highres')) {
          assert.ok(content.includes('HIGH-RESOLUTION') || content.includes('VERIFIED ORIGINAL'), `${file} must contain high-res badges`);
        }
      }
    });
  });
});
