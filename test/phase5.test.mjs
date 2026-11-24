import { test, describe, before, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

describe('KwikFrame Phase 5 Verification Test Suite: Idempotent Matching, 5-Minute TTL & Photo Unlocking', () => {
  let db;
  let worker;
  let processInboundEmail;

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

    // 2. Import Worker and email pipeline
    const workerModule = await import('../src/worker/index.ts');
    worker = workerModule.default;

    const pipelineModule = await import('../src/worker/email/pipeline.ts');
    processInboundEmail = pipelineModule.processInboundEmail;
  });

  describe('1. Happy-Path Payment Matching & Selective Photo Unlocking within 5 Minutes', () => {
    let requestIdGarba;

    it('creates a 5-minute payment request for Photographer 1 (Rohan, 2 photos @ ₹150 = ₹300.00)', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_01', 'photo_garba_02'],
          guestSessionId: 'guest_happy_01',
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.request.status, 'PENDING');
      assert.equal(data.request.expected_amount_paise, 30000); // ₹300.00
      requestIdGarba = data.request.id;

      // Verify photos locked initially
      const pollReq = new Request(`http://localhost:8787/api/payment-requests/${requestIdGarba}`);
      const pollRes = await worker.fetch(pollReq, env, {});
      const pollData = await pollRes.json();
      assert.equal(pollData.request.status, 'PENDING');
      assert.equal(pollData.unlockedPhotos.length, 0);
      assert.equal(pollData.selectedPhotos[0].highres_url, null);
    });

    it('matches inbound trusted bank credit email within 5 minutes, transitions to SUCCESS, and unlocks only selected photos', async () => {
      const env = { DB: createD1Mock(db) };

      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: HDFC Bank Alert: Rs 300.00 Credited via UPI',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass; dmarc=pass',
        '',
        'Dear Customer, Rs 300.00 has been credited to your account on 24-NOV-24 by UPI transfer. UTR: HDFC432109876543.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env);

      assert.equal(result.ok, true);
      assert.equal(result.decision, 'MATCHED_UNLOCKED');
      assert.equal(result.matchedRequestId, requestIdGarba);
      assert.equal(result.parsedTxnId, 'HDFC432109876543');
      assert.equal(result.parsedAmountPaise, 30000);

      // Verify payment_requests updated in D1
      const reqRow = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(requestIdGarba);
      assert.equal(reqRow.status, 'SUCCESS');
      assert.equal(reqRow.matched_txn_id, 'HDFC432109876543');
      assert.ok(reqRow.confirmed_at > 0);

      // Verify processed_transactions row
      const txnRow = db.prepare('SELECT * FROM processed_transactions WHERE bank_txn_id = ?').get('HDFC432109876543');
      assert.ok(txnRow);
      assert.equal(txnRow.outcome, 'MATCHED');
      assert.equal(txnRow.matched_request_id, requestIdGarba);
      assert.equal(txnRow.amount_paise, 30000);

      // Verify GET /api/payment-requests/:requestId reveals high-res photos ONLY for selected photos
      const pollReq = new Request(`http://localhost:8787/api/payment-requests/${requestIdGarba}`);
      const pollRes = await worker.fetch(pollReq, env, {});
      const pollData = await pollRes.json();
      assert.equal(pollData.request.status, 'SUCCESS');
      assert.equal(pollData.unlockedPhotos.length, 2);

      const unlockedIds = pollData.unlockedPhotos.map((p) => p.id);
      assert.deepEqual(unlockedIds, ['photo_garba_01', 'photo_garba_02']);

      // Original high-res URLs are now present
      assert.equal(pollData.unlockedPhotos[0].highres_url, '/sample-photos/garba_01_highres.svg');
      assert.equal(pollData.unlockedPhotos[1].highres_url, '/sample-photos/garba_02_highres.svg');
      assert.equal(pollData.selectedPhotos[0].highres_url, '/sample-photos/garba_01_highres.svg');
    });

    it('matches Photographer 2 (Ananya Marathon) for 1 photo (₹200 = 20000 paise)', async () => {
      const env = { DB: createD1Mock(db) };

      // 1. Create request
      const createRes = await worker.fetch(
        new Request('http://localhost:8787/api/payment-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: 'evt_bengaluru10k_2026_01',
            selectedPhotoIds: ['photo_marathon_01'],
            guestSessionId: 'guest_marathon_01',
          }),
        }),
        env,
        {}
      );
      const createData = await createRes.json();
      assert.equal(createData.ok, true);
      const marathonReqId = createData.request.id;

      // 2. Inbound ICICI alert
      const rawEmail = [
        'From: ICICI Bank <alerts@icicibank.com>',
        'To: p2-ananya@pay.kwikframe.example',
        'Subject: Credit alert for your ICICI Bank Account',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Dear Customer, Your A/c XXXX has been credited with INR 200.00 on 24-Nov-24 via UPI. Ref no: ICICI998877665544.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env);
      assert.equal(result.ok, true);
      assert.equal(result.decision, 'MATCHED_UNLOCKED');
      assert.equal(result.matchedRequestId, marathonReqId);
      assert.equal(result.parsedTxnId, 'ICICI998877665544');
      assert.equal(result.parsedAmountPaise, 20000);

      // Verify D1 status
      const reqRow = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(marathonReqId);
      assert.equal(reqRow.status, 'SUCCESS');
      assert.equal(reqRow.matched_txn_id, 'ICICI998877665544');
    });
  });

  describe('2. Duplicate UTR Replay Prevention (Idempotency)', () => {
    it('rejects a duplicate bank email with the same UTR and does not match or unlock any request', async () => {
      const env = { DB: createD1Mock(db) };

      // Create a second pending request that would otherwise match amount 30000
      const createRes = await worker.fetch(
        new Request('http://localhost:8787/api/payment-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: 'evt_garba_2026_01',
            selectedPhotoIds: ['photo_garba_03', 'photo_garba_04'], // 30000 paise
            guestSessionId: 'guest_second_300',
          }),
        }),
        env,
        {}
      );
      const createData = await createRes.json();
      const secondReqId = createData.request.id;

      // Re-send the first test UTR 'HDFC432109876543'
      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: Duplicate Alert Test',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Dear Customer, Rs 300.00 credited via UPI. UTR: HDFC432109876543.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env);

      // Must be DUPLICATE_IGNORED
      assert.equal(result.ok, false);
      assert.equal(result.decision, 'DUPLICATE_IGNORED');
      assert.ok(result.decisionReason.includes('already processed'));

      // Verify the second request strictly remained PENDING (NOT unlocked)
      const secondReqRow = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(secondReqId);
      assert.equal(secondReqRow.status, 'PENDING');
      assert.equal(secondReqRow.matched_txn_id, null);

      // Verify audit log row
      const auditRow = db.prepare('SELECT * FROM email_audit_logs WHERE id = ?').get(result.auditLogId);
      assert.equal(auditRow.decision, 'DUPLICATE_IGNORED');
      assert.equal(auditRow.parsed_txn_id, 'HDFC432109876543');
    });
  });

  describe('3. Strict 5-Minute Window & Late Payment Isolation', () => {
    let expiredReqId;

    it('isolates a payment arriving after 5 minutes: updates to LATE_PAYMENT_FLAGGED and NEVER unlocks photos', async () => {
      const env = { DB: createD1Mock(db) };
      const now = Date.now();

      // Create an expired payment request (created 10 mins ago, expired 5 mins ago)
      expiredReqId = 'req_test_expired_101';
      db.prepare(`
        INSERT INTO payment_requests (
          id, photographer_id, event_id, guest_session_id, short_ref,
          selected_photo_ids_json, expected_amount_paise, upi_uri,
          status, matched_txn_id, created_at, expires_at, confirmed_at
        ) VALUES (
          ?, 'photographer_rohan_01', 'evt_garba_2026_01', 'guest_late_test', 'KF-LATE01',
          '["photo_garba_05"]', 15000, 'upi://pay?pa=test',
          'EXPIRED', NULL, ?, ?, NULL
        );
      `).run(expiredReqId, now - 600_000, now - 300_000);

      // Late payment email arrives for 15000 paise
      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: Late UPI Credit Notification',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Dear Customer, Rs 150.00 credited via UPI. Ref No: HDFCLATE999901.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env);

      assert.equal(result.ok, false);
      assert.equal(result.decision, 'LATE_PAYMENT_NO_UNLOCK');
      assert.equal(result.matchedRequestId, expiredReqId);
      assert.ok(result.decisionReason.includes('5-minute expiry window'));

      // Verify request is flagged LATE_PAYMENT_FLAGGED in D1
      const reqRow = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(expiredReqId);
      assert.equal(reqRow.status, 'LATE_PAYMENT_FLAGGED');
      assert.equal(reqRow.matched_txn_id, 'HDFCLATE999901');

      // Verify processed_transactions has outcome = 'LATE_NO_UNLOCK'
      const txnRow = db.prepare('SELECT * FROM processed_transactions WHERE bank_txn_id = ?').get('HDFCLATE999901');
      assert.ok(txnRow);
      assert.equal(txnRow.outcome, 'LATE_NO_UNLOCK');
      assert.equal(txnRow.matched_request_id, expiredReqId);

      // Verify GET /api/payment-requests/:requestId strictly keeps photos LOCKED
      const pollReq = new Request(`http://localhost:8787/api/payment-requests/${expiredReqId}`);
      const pollRes = await worker.fetch(pollReq, env, {});
      const pollData = await pollRes.json();
      assert.equal(pollData.request.status, 'LATE_PAYMENT_FLAGGED');
      assert.equal(pollData.unlockedPhotos.length, 0, 'Late payments must never unlock photos');
      assert.equal(pollData.selectedPhotos[0].highres_url, null, 'highres_url must remain null');
    });
  });

  describe('4. Photographer Isolation & Multi-Guest Amount Disambiguation', () => {
    it('ensures a payment to Photographer 1 does not unlock Photographer 2 pending request with same amount', async () => {
      const env = { DB: createD1Mock(db) };

      // Create pending request for Photographer 2 (Ananya) for 20000 paise
      const createRes = await worker.fetch(
        new Request('http://localhost:8787/api/payment-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: 'evt_bengaluru10k_2026_01',
            selectedPhotoIds: ['photo_marathon_02'], // 20000 paise
            guestSessionId: 'guest_ananya_iso',
          }),
        }),
        env,
        {}
      );
      const createData = await createRes.json();
      const ananyaReqId = createData.request.id;

      // Inbound email arrives for Photographer 1 (Rohan) with 20000 paise
      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: Rohan Credit Alert',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Dear Rohan, Rs 200.00 credited via UPI. UTR: ROHANISO200000.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env);

      // Rohan has no 20000 request, so outcome is UNMATCHED
      assert.equal(result.ok, false);
      assert.equal(result.decision, 'UNMATCHED');

      // Ananya request strictly remained PENDING
      const ananyaRow = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(ananyaReqId);
      assert.equal(ananyaRow.status, 'PENDING');
      assert.equal(ananyaRow.matched_txn_id, null);
    });

    it('disambiguates between two guests having different amounts for the same photographer', async () => {
      const env = { DB: createD1Mock(db) };

      // Guest A: 1 photo (15000 paise)
      const resA = await worker.fetch(
        new Request('http://localhost:8787/api/payment-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: 'evt_garba_2026_01',
            selectedPhotoIds: ['photo_garba_05'],
            guestSessionId: 'guest_a_150',
          }),
        }),
        env,
        {}
      );
      const reqIdA = (await resA.json()).request.id;

      // Guest B: 3 photos (45000 paise)
      const resB = await worker.fetch(
        new Request('http://localhost:8787/api/payment-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: 'evt_garba_2026_01',
            selectedPhotoIds: ['photo_garba_01', 'photo_garba_02', 'photo_garba_03'],
            guestSessionId: 'guest_b_450',
          }),
        }),
        env,
        {}
      );
      const reqIdB = (await resB.json()).request.id;

      // Bank alert arrives for 45000 paise (Guest B)
      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: Rs 450 Credited via UPI',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Dear Customer, Rs 450.00 credited via UPI. Ref No: HDFCDISAMB45000.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env);

      assert.equal(result.ok, true);
      assert.equal(result.decision, 'MATCHED_UNLOCKED');
      assert.equal(result.matchedRequestId, reqIdB);

      // Guest B is SUCCESS
      const rowB = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(reqIdB);
      assert.equal(rowB.status, 'SUCCESS');

      // Guest A strictly remained PENDING
      const rowA = db.prepare('SELECT * FROM payment_requests WHERE id = ?').get(reqIdA);
      assert.equal(rowA.status, 'PENDING');
    });
  });

  describe('5. Unparseable Bank Alert & Simulation API Verification', () => {
    it('rejects a trusted bank email that is missing a valid UTR or amount as REJECTED_UNPARSEABLE', async () => {
      const env = { DB: createD1Mock(db) };

      // Allowlisted sender and valid DKIM, but content is marketing/newsletter
      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: General Service Announcement',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Dear Customer, Thank you for banking with HDFC Bank. Please update your KYC.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env);

      assert.equal(result.ok, false);
      assert.equal(result.decision, 'REJECTED_UNPARSEABLE');
      assert.equal(result.authCheckPassed, 1);
      assert.ok(result.decisionReason.includes('Failed to extract'));

      const auditRow = db.prepare('SELECT * FROM email_audit_logs WHERE id = ?').get(result.auditLogId);
      assert.equal(auditRow.decision, 'REJECTED_UNPARSEABLE');
      assert.equal(auditRow.auth_check_passed, 1);
    });

    it('POST /api/email/simulate successfully processes bank alert and matches payment request end-to-end', async () => {
      const env = { DB: createD1Mock(db) };

      // 1. Create a 60000 paise request (4 photos) for Rohan
      const createRes = await worker.fetch(
        new Request('http://localhost:8787/api/payment-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: 'evt_garba_2026_01',
            selectedPhotoIds: ['photo_garba_01', 'photo_garba_02', 'photo_garba_03', 'photo_garba_04'], // 60000 paise (₹600.00)
            guestSessionId: 'guest_sim_01',
          }),
        }),
        env,
        {}
      );
      const simReqId = (await createRes.json()).request.id;

      // 2. Simulate bank alert via POST /api/email/simulate
      const payload = {
        rawEmail: [
          'From: HDFC Bank <alerts@hdfcbank.com>',
          'To: p1-rohan@pay.kwikframe.example',
          'Subject: Simulation Match Test',
          'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
          '',
          'Rs 600.00 credited via UPI. Ref No: SIMTEST998811.',
        ].join('\r\n'),
      };

      const simRes = await worker.fetch(
        new Request('http://localhost:8787/api/email/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
        env,
        {}
      );

      assert.equal(simRes.status, 200);
      const simData = await simRes.json();
      assert.equal(simData.ok, true);
      assert.equal(simData.decision, 'MATCHED_UNLOCKED');
      assert.equal(simData.matchedRequestId, simReqId);

      // 3. Confirm request is now SUCCESS with 4 unlocked photos
      const pollRes = await worker.fetch(
        new Request(`http://localhost:8787/api/payment-requests/${simReqId}`),
        env,
        {}
      );
      const pollData = await pollRes.json();
      assert.equal(pollData.request.status, 'SUCCESS');
      assert.equal(pollData.unlockedPhotos.length, 4);
      assert.equal(pollData.unlockedPhotos[0].id, 'photo_garba_01');
      assert.equal(pollData.unlockedPhotos[0].highres_url, '/sample-photos/garba_01_highres.svg');
    });
  });
});
