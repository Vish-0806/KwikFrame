import { test, describe, before, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

describe('KwikFrame Phase 4 Verification Test Suite: Email Routing, MIME & Authenticity Verification', () => {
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

  describe('1. Recipient Normalization & Unknown Recipient Rejection', () => {
    it('rejects an email to an unknown recipient address and logs audit record with photographer_id = null', async () => {
      const env = { DB: createD1Mock(db) };

      const rawEmail = [
        'From: Alert <alerts@hdfcbank.net>',
        'To: nonexistent.user@kwikframe.com',
        'Subject: Bank Alert: Funds Credited',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Rs 500 credited via UPI. UTR 112233445566.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env, { skipMatching: true });

      assert.equal(result.ok, false);
      assert.equal(result.decision, 'REJECTED_UNKNOWN_RECIPIENT');
      assert.equal(result.authCheckPassed, 0);
      assert.equal(result.photographerId, null);
      assert.ok(result.auditLogId.startsWith('audit_'));

      // Verify DB row in email_audit_logs
      const auditRow = db
        .prepare('SELECT * FROM email_audit_logs WHERE id = ?')
        .get(result.auditLogId);
      assert.ok(auditRow);
      assert.equal(auditRow.recipient_address, 'nonexistent.user@kwikframe.com');
      assert.equal(auditRow.photographer_id, null);
      assert.equal(auditRow.auth_check_passed, 0);
      assert.equal(auditRow.decision, 'REJECTED_UNKNOWN_RECIPIENT');

      // Verify no processed_transactions or payment_requests were touched
      const txnRow = db
        .prepare('SELECT * FROM processed_transactions WHERE bank_txn_id = ?')
        .get('112233445566');
      assert.equal(txnRow, undefined, 'Unknown recipient must not record processed transaction');
    });

    it('resolves recipient address with "+tag" subaddressing to the base photographer forward_email', async () => {
      const env = { DB: createD1Mock(db) };

      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: Rohan Frames <p1-rohan+bankalerts@pay.kwikframe.example>',
        'Subject: UPI Credit Notification',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Dear Customer, Rs 150.00 credited via UPI. Ref no: 432109876543.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env, { skipMatching: true });

      assert.equal(result.ok, true);
      assert.equal(result.decision, 'TRUSTED_PENDING_MATCHING');
      assert.equal(result.authCheckPassed, 1);
      assert.equal(result.photographerId, 'photographer_rohan_01');
      assert.equal(result.parsedTxnId, '432109876543');
      assert.equal(result.parsedAmountPaise, 15000);

      // Verify DB row
      const auditRow = db
        .prepare('SELECT * FROM email_audit_logs WHERE id = ?')
        .get(result.auditLogId);
      assert.ok(auditRow);
      assert.equal(auditRow.photographer_id, 'photographer_rohan_01');
      assert.equal(auditRow.auth_check_passed, 1);
      assert.equal(auditRow.parsed_txn_id, '432109876543');
      assert.equal(auditRow.parsed_amount_paise, 15000);
    });
  });

  describe('2. Strict Anti-Spoofing & Sender Allowlist Gate', () => {
    it('rejects an untrusted spoofed sender (attacker@evil-spoof.com) claiming UPI credit to a valid photographer', async () => {
      const env = { DB: createD1Mock(db) };

      const rawEmail = [
        'From: Spoofed Bank <attacker@evil-spoof.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: Fake UPI Credit Alert: Rs 150 Received',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass', // Spoofing SPF from their own malicious domain
        '',
        'Dear Rohan, Rs 150.00 has been credited to your account via UPI. UTR: 999888777666.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env, { skipMatching: true });

      assert.equal(result.ok, false);
      assert.equal(result.decision, 'REJECTED_UNTRUSTED');
      assert.equal(result.authCheckPassed, 0);
      assert.equal(result.photographerId, 'photographer_rohan_01');
      assert.ok(result.decisionReason.includes('not authorized in photographer allowed senders allowlist'));

      // Verify audit log row
      const auditRow = db
        .prepare('SELECT * FROM email_audit_logs WHERE id = ?')
        .get(result.auditLogId);
      assert.ok(auditRow);
      assert.equal(auditRow.auth_check_passed, 0);
      assert.equal(auditRow.decision, 'REJECTED_UNTRUSTED');
      assert.equal(auditRow.parsed_txn_id, '999888777666');
      assert.equal(auditRow.parsed_amount_paise, 15000);

      // Verify UNTRUSTED_REJECTED row inserted into processed_transactions to permanently flag the fake UTR
      const txnRow = db
        .prepare('SELECT * FROM processed_transactions WHERE bank_txn_id = ?')
        .get('999888777666');
      assert.ok(txnRow, 'Must record untrusted transaction row');
      assert.equal(txnRow.outcome, 'UNTRUSTED_REJECTED');
      assert.equal(txnRow.amount_paise, 15000);
      assert.equal(txnRow.photographer_id, 'photographer_rohan_01');
      assert.equal(txnRow.matched_request_id, null);

      // Verify repeating the spoofed UTR is safely ignored (idempotent ON CONFLICT DO NOTHING)
      const repeatResult = await processInboundEmail({ raw: rawEmail }, env);
      assert.equal(repeatResult.decision, 'REJECTED_UNTRUSTED');
    });

    it('rejects an email missing the Authentication-Results header (cannot verify DKIM/SPF)', async () => {
      const env = { DB: createD1Mock(db) };

      // Allowlisted sender address, but no Authentication-Results header
      const rawEmail = [
        'From: HDFC Bank Alerts <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: Alert: You have received money via UPI',
        '',
        'Dear Customer, Rs 150.00 credited via UPI. UTR 554433221100.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env, { skipMatching: true });

      assert.equal(result.ok, false);
      assert.equal(result.decision, 'REJECTED_UNTRUSTED');
      assert.equal(result.authCheckPassed, 0);
      assert.ok(result.decisionReason.includes('missing Authentication-Results header'));

      const auditRow = db
        .prepare('SELECT * FROM email_audit_logs WHERE id = ?')
        .get(result.auditLogId);
      assert.equal(auditRow.auth_check_passed, 0);
      assert.equal(auditRow.decision, 'REJECTED_UNTRUSTED');
    });

    it('rejects an email with explicit SPF/DKIM failure in Authentication-Results', async () => {
      const env = { DB: createD1Mock(db) };

      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: UPI Credit Notification',
        'Authentication-Results: mx.cloudflare.net; spf=fail; dkim=fail; dmarc=fail',
        '',
        'Dear Customer, Rs 150.00 credited via UPI. UTR 667788990011.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env, { skipMatching: true });

      assert.equal(result.ok, false);
      assert.equal(result.decision, 'REJECTED_UNTRUSTED');
      assert.equal(result.authCheckPassed, 0);
      assert.ok(result.decisionReason.includes('failed explicitly'));
    });
  });

  describe('3. Valid Bank Alert Acceptance & Test Simulation Flags', () => {
    it('accepts a valid bank alert from allowlisted sender with passing SPF & DKIM authentication', async () => {
      const env = { DB: createD1Mock(db) };

      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: HDFC Bank Alert: UPI Credit',
        'Authentication-Results: mx.cloudflare.net; spf=pass (mx.cloudflare.net: domain of alerts@hdfcbank.com designates permitted sender); dkim=pass header.i=@hdfcbank.com; dmarc=pass',
        '',
        'Dear Customer, Rs 300.00 credited to account **1234 on 24-NOV-24 by UPI/P2A/889900112233/ROH. UPI Ref no 889900112233.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env, { skipMatching: true });

      assert.equal(result.ok, true);
      assert.equal(result.decision, 'TRUSTED_PENDING_MATCHING');
      assert.equal(result.authCheckPassed, 1);
      assert.equal(result.photographerId, 'photographer_rohan_01');
      assert.equal(result.parsedTxnId, '889900112233');
      assert.equal(result.parsedAmountPaise, 30000);

      const auditRow = db
        .prepare('SELECT * FROM email_audit_logs WHERE id = ?')
        .get(result.auditLogId);
      assert.ok(auditRow);
      assert.equal(auditRow.auth_check_passed, 1);
      assert.equal(auditRow.decision, 'TRUSTED_PENDING_MATCHING');
      assert.equal(auditRow.parsed_txn_id, '889900112233');
      assert.equal(auditRow.parsed_amount_paise, 30000);
    });

    it('accepts alert for Photographer 2 (Ananya) from ICICI Bank allowlisted sender', async () => {
      const env = { DB: createD1Mock(db) };

      const rawEmail = [
        'From: ICICI Bank <alerts@icicibank.com>',
        'To: p2-ananya@pay.kwikframe.example',
        'Subject: Credit alert for your ICICI Bank Account',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Dear Customer, Your A/c XXXX has been credited with INR 400.00 on 24-Nov-24 via UPI. Ref no: 778899001122.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env, { skipMatching: true });

      assert.equal(result.ok, true);
      assert.equal(result.decision, 'TRUSTED_PENDING_MATCHING');
      assert.equal(result.authCheckPassed, 1);
      assert.equal(result.photographerId, 'photographer_ananya_02');
      assert.equal(result.parsedTxnId, '778899001122');
      assert.equal(result.parsedAmountPaise, 40000);
    });

    it('honors structured test bypass flag strictly via internal option and records testBypass in auth_details', async () => {
      const env = { DB: createD1Mock(db) };

      // Email has no Authentication-Results, but options.testBypassAuth is explicitly passed in code
      const rawEmail = [
        'From: alerts@hdfcbank.com',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: Test Bank Simulation',
        '',
        'Rs 150 credited. UTR 123456789012.',
      ].join('\r\n');

      const result = await processInboundEmail({ raw: rawEmail }, env, {
        testBypassAuth: true,
        skipMatching: true,
        testAuthDetails: { suite: 'unit-test-runner' },
      });

      assert.equal(result.ok, true);
      assert.equal(result.authCheckPassed, 1);
      assert.equal(result.decision, 'TRUSTED_PENDING_MATCHING');

      const auditRow = db
        .prepare('SELECT * FROM email_audit_logs WHERE id = ?')
        .get(result.auditLogId);
      const authDetails = JSON.parse(auditRow.auth_details);
      assert.equal(authDetails.testBypass, true);
      assert.equal(authDetails.custom.suite, 'unit-test-runner');
    });
  });

  describe('4. Audit Log API Endpoint (GET /api/email-audit-logs)', () => {
    it('returns all email audit logs ordered by received_at DESC', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/email-audit-logs');

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.ok(Array.isArray(body.logs));
      assert.ok(body.logs.length >= 6, 'Should have recorded multiple audit log entries from previous tests');

      // Verify order by received_at DESC
      for (let i = 0; i < body.logs.length - 1; i++) {
        assert.ok(body.logs[i].received_at >= body.logs[i + 1].received_at);
      }
    });

    it('filters audit logs by photographerId query parameter', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request(
        'http://localhost:8787/api/email-audit-logs?photographerId=photographer_ananya_02'
      );

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.ok(body.logs.length >= 1);
      for (const log of body.logs) {
        assert.equal(log.photographer_id, 'photographer_ananya_02');
      }
    });

    it('respects limit query parameter', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/email-audit-logs?limit=2');

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.logs.length, 2);
    });
  });

  describe('5. Worker Email Receiver & Simulation Endpoint', () => {
    it('invokes native worker.email handler without throwing and logs audit record', async () => {
      const env = { DB: createD1Mock(db) };

      const rawEmail = [
        'From: HDFC Bank <alerts@hdfcbank.com>',
        'To: p1-rohan@pay.kwikframe.example',
        'Subject: Worker Email Handler Event',
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
        '',
        'Dear Customer, Rs 150 credited. UTR 332211009988.',
      ].join('\r\n');

      const mockMessage = {
        from: 'alerts@hdfcbank.com',
        to: 'p1-rohan@pay.kwikframe.example',
        headers: new Headers(),
        raw: rawEmail,
      };

      await assert.doesNotReject(async () => {
        await worker.email(mockMessage, env, {});
      });

      // Confirm row was logged
      const auditRows = db
        .prepare('SELECT * FROM email_audit_logs WHERE parsed_txn_id = ?')
        .all('332211009988');
      assert.equal(auditRows.length, 1);
      assert.equal(auditRows[0].auth_check_passed, 1);
    });

    it('POST /api/email/simulate successfully processes raw email and returns structured JSON', async () => {
      const env = { DB: createD1Mock(db) };

      const payload = {
        skipMatching: true,
        rawEmail: [
          'From: HDFC Bank <alerts@hdfcbank.com>',
          'To: p1-rohan@pay.kwikframe.example',
          'Subject: Simulation API Test',
          'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
          '',
          'Rs 150.00 credited. Ref No: 445566778899.',
        ].join('\r\n'),
      };

      const req = new Request('http://localhost:8787/api/email/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.decision, 'TRUSTED_PENDING_MATCHING');
      assert.equal(body.authCheckPassed, 1);
      assert.equal(body.parsedTxnId, '445566778899');
    });

    it('POST /api/email/simulate returns 400 when rawEmail is missing or empty', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/email/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawEmail: '   ' }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 400);

      const body = await res.json();
      assert.equal(body.ok, false);
      assert.equal(body.error, 'Validation Error');
    });
  });
});
