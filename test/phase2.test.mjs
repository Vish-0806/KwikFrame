import { test, describe, before, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

describe('KwikFrame Phase 2 Verification Test Suite: APIs, Onboarding & Cart Quotes', () => {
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
    // 1. Initialize SQLite in-memory DB with Phase 1 migrations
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

  describe('Photographer APIs (/api/photographers)', () => {
    it('GET /api/photographers: returns seeded photographers enriched with events_count', async () => {
      const req = new Request('http://localhost:8787/api/photographers', { method: 'GET' });
      const env = { DB: createD1Mock(db) };

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(Array.isArray(body.photographers), true);
      assert.equal(body.photographers.length, 2);

      const rohan = body.photographers.find((p) => p.name === 'Rohan Kulkarni');
      assert.ok(rohan, 'Rohan must be present');
      assert.equal(rohan.studio_name, 'Rohan Garba Frames');
      assert.equal(rohan.events_count, 1);
      assert.equal(Array.isArray(rohan.allowed_senders), true);
      assert.equal(rohan.allowed_senders.includes('alerts@hdfcbank.com'), true);

      const ananya = body.photographers.find((p) => p.name === 'Ananya Menon');
      assert.ok(ananya, 'Ananya must be present');
      assert.equal(ananya.studio_name, 'Ananya RacePix');
      assert.equal(ananya.events_count, 1);
    });

    it('POST /api/photographers: rejects payload with missing or invalid fields', async () => {
      const env = { DB: createD1Mock(db) };

      // Missing name
      const req1 = new Request('http://localhost:8787/api/photographers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studioName: 'Lens Magic', upiId: 'lens@okaxis', forwardEmail: 'lens@pay.kwikframe.example' }),
      });
      const res1 = await worker.fetch(req1, env, {});
      assert.equal(res1.status, 400);
      const b1 = await res1.json();
      assert.equal(b1.ok, false);
      assert.equal(b1.error, 'Validation Error');

      // Invalid UPI format
      const req2 = new Request('http://localhost:8787/api/photographers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Vikram', studioName: 'Lens Magic', upiId: 'invalid-upi-no-bank', forwardEmail: 'vikram@pay.kwikframe.example' }),
      });
      const res2 = await worker.fetch(req2, env, {});
      assert.equal(res2.status, 400);

      // Invalid email format
      const req3 = new Request('http://localhost:8787/api/photographers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Vikram', studioName: 'Lens Magic', upiId: 'vikram@okaxis', forwardEmail: 'not-an-email' }),
      });
      const res3 = await worker.fetch(req3, env, {});
      assert.equal(res3.status, 400);
    });

    it('POST /api/photographers: rejects duplicate forward_email with 409 Conflict', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/photographers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Imposter Rohan',
          studioName: 'Fake Studio',
          upiId: 'fake.rohan@okhdfcbank',
          forwardEmail: 'p1-rohan@pay.kwikframe.example', // already exists
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 409);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.equal(body.error, 'Conflict');
    });

    it('POST /api/photographers: successfully onboards a new photographer (201)', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/photographers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Tanvi Sharma',
          studioName: 'Tanvi Wedding Stories',
          upiId: 'tanvi.stories@oksbi',
          forwardEmail: 'p3-tanvi@pay.kwikframe.example',
          allowedSenders: ['alerts@sbi.co.in', 'customeralert@sbi.co.in'],
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.photographer.name, 'Tanvi Sharma');
      assert.equal(body.photographer.studio_name, 'Tanvi Wedding Stories');
      assert.equal(body.photographer.upi_id, 'tanvi.stories@oksbi');
      assert.equal(body.photographer.forward_email, 'p3-tanvi@pay.kwikframe.example');
      assert.equal(typeof body.photographer.created_at, 'number');
      assert.ok(body.photographer.id.startsWith('photo_'));

      // Verify persistence in SQLite
      const count = db.prepare('SELECT COUNT(*) as c FROM photographers WHERE forward_email = ?').get('p3-tanvi@pay.kwikframe.example');
      assert.equal(count.c, 1);
    });
  });

  describe('Events APIs (/api/events)', () => {
    it('GET /api/events: returns all events enriched with photographer info and photos_count', async () => {
      const req = new Request('http://localhost:8787/api/events', { method: 'GET' });
      const env = { DB: createD1Mock(db) };

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.ok(body.events.length >= 2);

      const garba = body.events.find((e) => e.id === 'evt_garba_2026_01');
      assert.ok(garba);
      assert.equal(garba.title, 'Navratri Garba Night 1');
      assert.equal(garba.photographer_name, 'Rohan Kulkarni');
      assert.equal(garba.photo_price_paise, 15000);
      assert.equal(garba.photos_count, 6);

      const marathon = body.events.find((e) => e.id === 'evt_bengaluru10k_2026_01');
      assert.ok(marathon);
      assert.equal(marathon.title, 'Bengaluru 10K Marathon');
      assert.equal(marathon.photographer_name, 'Ananya Menon');
      assert.equal(marathon.photo_price_paise, 20000);
      assert.equal(marathon.photos_count, 6);
    });

    it('GET /api/events/:eventId: returns event details, photographer, and ordered photos', async () => {
      const req = new Request('http://localhost:8787/api/events/evt_garba_2026_01', { method: 'GET' });
      const env = { DB: createD1Mock(db) };

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.event.id, 'evt_garba_2026_01');
      assert.equal(body.photographer.name, 'Rohan Kulkarni');
      assert.equal(body.photos.length, 6);
      assert.equal(body.photos[0].sort_order, 1);
      assert.equal(body.photos[0].tag_or_bib, 'CIRC-01');
      assert.equal(body.photos[5].sort_order, 6);
    });

    it('GET /api/events/:eventId: returns 404 on non-existent eventId', async () => {
      const req = new Request('http://localhost:8787/api/events/evt_non_existent_999', { method: 'GET' });
      const env = { DB: createD1Mock(db) };

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 404);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.equal(body.error, 'Not Found');
    });

    it('POST /api/events: validates input and creates event with initial photos (201)', async () => {
      const env = { DB: createD1Mock(db) };

      // Invalid price (<= 0)
      const badReq = new Request('http://localhost:8787/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photographerId: 'photographer_rohan_01',
          title: 'Diwali Gala 2026',
          eventType: 'Festival',
          photoPricePaise: 0,
        }),
      });
      const badRes = await worker.fetch(badReq, env, {});
      assert.equal(badRes.status, 400);

      // Unknown photographerId
      const unknownPhotographerReq = new Request('http://localhost:8787/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photographerId: 'ghost_photographer',
          title: 'Diwali Gala 2026',
          eventType: 'Festival',
          photoPricePaise: 18000,
        }),
      });
      const unknownRes = await worker.fetch(unknownPhotographerReq, env, {});
      assert.equal(unknownRes.status, 400);

      // Valid Event Creation with sample photos
      const validReq = new Request('http://localhost:8787/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photographerId: 'photographer_rohan_01',
          title: 'Diwali Lights & Dandiya 2026',
          eventType: 'Cultural Festival',
          photoPricePaise: 18000,
          photos: [
            { title: 'Diya Lighting Ceremony', tagOrBib: 'DIYA-01', previewUrl: '/sample-photos/garba_01_preview.svg', highresUrl: '/sample-photos/garba_01_highres.svg', sortOrder: 1 },
            { title: 'Firework Grand Finale', tagOrBib: 'FIRE-99', previewUrl: '/sample-photos/garba_02_preview.svg', highresUrl: '/sample-photos/garba_02_highres.svg', sortOrder: 2 },
          ],
        }),
      });

      const validRes = await worker.fetch(validReq, env, {});
      assert.equal(validRes.status, 201);
      const validBody = await validRes.json();
      assert.equal(validBody.ok, true);
      assert.equal(validBody.event.title, 'Diwali Lights & Dandiya 2026');
      assert.equal(validBody.event.photo_price_paise, 18000);
      assert.equal(validBody.event.photos_count, 2);

      // Verify in DB
      const dbEvent = db.prepare('SELECT * FROM events WHERE title = ?').get('Diwali Lights & Dandiya 2026');
      assert.ok(dbEvent);
      assert.equal(dbEvent.photo_price_paise, 18000);
    });
  });

  describe('Cart Quote API (/api/cart/quote)', () => {
    it('rejects empty selectedPhotoIds array with 400', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/cart/quote', {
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

    it('rejects duplicate photo IDs in selectedPhotoIds with 400', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/cart/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_01', 'photo_garba_01'],
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.match(body.message, /duplicate photo IDs/);
    });

    it('rejects unknown or non-existent photo IDs with 400', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/cart/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_01', 'phantom_photo_id_xyz'],
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.match(body.message, /do not exist/);
    });

    it('rejects cross-event photo selection with 400', async () => {
      const env = { DB: createD1Mock(db) };
      // Attempting to buy a marathon photo under a garba event ID
      const req = new Request('http://localhost:8787/api/cart/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_01', 'photo_marathon_01'], // photo_marathon_01 belongs to evt_bengaluru10k_2026_01
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(body.ok, false);
      assert.match(body.message, /Cross-event selection rejected/);
    });

    it('computes exact authoritative price for valid Garba selection (3 photos * 15000 = 45000 paise)', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/cart/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_garba_2026_01',
          selectedPhotoIds: ['photo_garba_01', 'photo_garba_02', 'photo_garba_03'],
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.eventId, 'evt_garba_2026_01');
      assert.equal(body.eventTitle, 'Navratri Garba Night 1');
      assert.equal(body.photographer.name, 'Rohan Kulkarni');
      assert.equal(body.photographer.upiId, 'rohan.garba@okhdfcbank');
      assert.equal(body.photoCount, 3);
      assert.equal(body.unitPricePaise, 15000);
      assert.equal(body.totalAmountPaise, 45000); // 3 * 15000 paise = ₹450.00
      assert.equal(body.formattedUnitPrice, '₹150.00');
      assert.equal(body.formattedTotalAmount, '₹450.00');
      assert.equal(body.photos.length, 3);
    });

    it('computes exact authoritative price for Marathon selection (2 photos * 20000 = 40000 paise)', async () => {
      const env = { DB: createD1Mock(db) };
      const req = new Request('http://localhost:8787/api/cart/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_bengaluru10k_2026_01',
          selectedPhotoIds: ['photo_marathon_01', 'photo_marathon_05'],
        }),
      });

      const res = await worker.fetch(req, env, {});
      assert.equal(res.status, 200);

      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.eventId, 'evt_bengaluru10k_2026_01');
      assert.equal(body.photoCount, 2);
      assert.equal(body.unitPricePaise, 20000);
      assert.equal(body.totalAmountPaise, 40000); // 2 * 20000 paise = ₹400.00
      assert.equal(body.formattedUnitPrice, '₹200.00');
      assert.equal(body.formattedTotalAmount, '₹400.00');
    });
  });
});
