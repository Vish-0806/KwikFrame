-- KwikFrame Phase 1 Idempotent Seed Data
-- Uses INSERT OR IGNORE so running multiple times causes no duplicates or constraint errors.
-- Timestamps: Unix epoch milliseconds (1732438800000 = Nov 24, 2024).
-- Amounts: Integer paise (15000 = ₹150.00, 20000 = ₹200.00).

-- 1. Photographers
INSERT OR IGNORE INTO photographers (id, name, studio_name, upi_id, forward_email, allowed_senders_json, created_at)
VALUES
(
    'photographer_rohan_01',
    'Rohan Kulkarni',
    'Rohan Garba Frames',
    'rohan.garba@okhdfcbank',
    'p1-rohan@pay.kwikframe.example',
    '["alerts@hdfcbank.com", "instalerts@hdfcbank.net"]',
    1732438800000
),
(
    'photographer_ananya_02',
    'Ananya Menon',
    'Ananya RacePix',
    'ananya.racepix@okicici',
    'p2-ananya@pay.kwikframe.example',
    '["alerts@icicibank.com", "credit_alerts@icici.com"]',
    1732438800000
);

-- 2. Events
INSERT OR IGNORE INTO events (id, photographer_id, title, event_type, photo_price_paise, created_at)
VALUES
(
    'evt_garba_2026_01',
    'photographer_rohan_01',
    'Navratri Garba Night 1',
    'Cultural Dance Festival',
    15000,
    1732438800000
),
(
    'evt_bengaluru10k_2026_01',
    'photographer_ananya_02',
    'Bengaluru 10K Marathon',
    'Marathon & Sports',
    20000,
    1732438800000
);

-- 3. Photos for Event 1: Navratri Garba Night 1 (Rohan Garba Frames)
INSERT OR IGNORE INTO photos (id, event_id, title, tag_or_bib, preview_url, highres_url, sort_order)
VALUES
(
    'photo_garba_01',
    'evt_garba_2026_01',
    'Grand Aarti Circle',
    'CIRC-01',
    '/sample-photos/garba_01_preview.svg',
    '/sample-photos/garba_01_highres.svg',
    1
),
(
    'photo_garba_02',
    'evt_garba_2026_01',
    'Dandiya Raas Duo',
    'DANDIYA-12',
    '/sample-photos/garba_02_preview.svg',
    '/sample-photos/garba_02_highres.svg',
    2
),
(
    'photo_garba_03',
    'evt_garba_2026_01',
    'Synchronized Sticks Action',
    'DANDIYA-15',
    '/sample-photos/garba_03_preview.svg',
    '/sample-photos/garba_03_highres.svg',
    3
),
(
    'photo_garba_04',
    'evt_garba_2026_01',
    'Live Dhol & Stage Percussion',
    'STAGE-03',
    '/sample-photos/garba_04_preview.svg',
    '/sample-photos/garba_04_highres.svg',
    4
),
(
    'photo_garba_05',
    'evt_garba_2026_01',
    'Festival Arena Aerial Swirl',
    'CROWD-08',
    '/sample-photos/garba_05_preview.svg',
    '/sample-photos/garba_05_highres.svg',
    5
),
(
    'photo_garba_06',
    'evt_garba_2026_01',
    'Traditional Chaniya Choli Twirl',
    'TWIRL-22',
    '/sample-photos/garba_06_preview.svg',
    '/sample-photos/garba_06_highres.svg',
    6
);

-- 4. Photos for Event 2: Bengaluru 10K Marathon (Ananya RacePix)
INSERT OR IGNORE INTO photos (id, event_id, title, tag_or_bib, preview_url, highres_url, sort_order)
VALUES
(
    'photo_marathon_01',
    'evt_bengaluru10k_2026_01',
    'Cubbon Park Dawn Stride',
    'BIB-1042',
    '/sample-photos/marathon_01_preview.svg',
    '/sample-photos/marathon_01_highres.svg',
    1
),
(
    'photo_marathon_02',
    'evt_bengaluru10k_2026_01',
    'MG Road Lead Pack Breakaway',
    'BIB-2189',
    '/sample-photos/marathon_02_preview.svg',
    '/sample-photos/marathon_02_highres.svg',
    2
),
(
    'photo_marathon_03',
    'evt_bengaluru10k_2026_01',
    'Hydration Station Quick Splash',
    'BIB-1042',
    '/sample-photos/marathon_03_preview.svg',
    '/sample-photos/marathon_03_highres.svg',
    3
),
(
    'photo_marathon_04',
    'evt_bengaluru10k_2026_01',
    'Vidhana Soudha Majestic Flyby',
    'BIB-3301',
    '/sample-photos/marathon_04_preview.svg',
    '/sample-photos/marathon_04_highres.svg',
    4
),
(
    'photo_marathon_05',
    'evt_bengaluru10k_2026_01',
    'Finish Line Ribbon Breakthrough',
    'FINISH-LINE',
    '/sample-photos/marathon_05_preview.svg',
    '/sample-photos/marathon_05_highres.svg',
    5
),
(
    'photo_marathon_06',
    'evt_bengaluru10k_2026_01',
    'Elite Top 3 Champions Podium',
    'PODIUM-TOP3',
    '/sample-photos/marathon_06_preview.svg',
    '/sample-photos/marathon_06_highres.svg',
    6
);
