-- KwikFrame Phase 1 Initial Schema
-- Standardization:
-- 1. All timestamps are INTEGER stored as Unix epoch milliseconds (e.g. 1732438800000).
-- 2. All currency amounts are INTEGER stored in paise (e.g. 15000 = ₹150.00).

-- Table: photographers
CREATE TABLE IF NOT EXISTS photographers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    studio_name TEXT NOT NULL,
    upi_id TEXT NOT NULL,
    forward_email TEXT NOT NULL UNIQUE,
    allowed_senders_json TEXT NOT NULL,
    created_at INTEGER NOT NULL
);

-- Table: events
CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    photographer_id TEXT NOT NULL REFERENCES photographers(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    event_type TEXT NOT NULL,
    photo_price_paise INTEGER NOT NULL CHECK (photo_price_paise > 0),
    created_at INTEGER NOT NULL
);

-- Table: photos
CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    tag_or_bib TEXT NOT NULL,
    preview_url TEXT NOT NULL,
    highres_url TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

-- Table: payment_requests
CREATE TABLE IF NOT EXISTS payment_requests (
    id TEXT PRIMARY KEY,
    photographer_id TEXT NOT NULL REFERENCES photographers(id),
    event_id TEXT NOT NULL REFERENCES events(id),
    guest_session_id TEXT NOT NULL,
    short_ref TEXT NOT NULL,
    selected_photo_ids_json TEXT NOT NULL,
    expected_amount_paise INTEGER NOT NULL CHECK (expected_amount_paise > 0),
    upi_uri TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'SUCCESS', 'EXPIRED', 'LATE_PAYMENT_FLAGGED')),
    matched_txn_id TEXT,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL CHECK (expires_at > created_at),
    confirmed_at INTEGER
);

-- Table: processed_transactions
-- bank_txn_id is the primary key to enforce DB-level idempotency so a UTR/bank txn can never be processed more than once.
CREATE TABLE IF NOT EXISTS processed_transactions (
    bank_txn_id TEXT PRIMARY KEY,
    photographer_id TEXT NOT NULL REFERENCES photographers(id),
    matched_request_id TEXT REFERENCES payment_requests(id),
    amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
    txn_timestamp INTEGER NOT NULL,
    outcome TEXT NOT NULL CHECK (outcome IN ('MATCHED', 'DUPLICATE_IGNORED', 'UNTRUSTED_REJECTED', 'LATE_NO_UNLOCK', 'UNMATCHED')),
    raw_subject TEXT,
    sender_address TEXT,
    created_at INTEGER NOT NULL
);

-- Table: email_audit_logs
CREATE TABLE IF NOT EXISTS email_audit_logs (
    id TEXT PRIMARY KEY,
    recipient_address TEXT NOT NULL,
    sender_address TEXT NOT NULL,
    photographer_id TEXT REFERENCES photographers(id),
    auth_check_passed INTEGER NOT NULL CHECK (auth_check_passed IN (0, 1)),
    auth_details TEXT NOT NULL,
    parsed_txn_id TEXT,
    parsed_amount_paise INTEGER,
    decision TEXT NOT NULL,
    decision_reason TEXT NOT NULL,
    received_at INTEGER NOT NULL
);

-- Indexes for performance & query lookups
CREATE INDEX IF NOT EXISTS idx_events_photographer_id ON events(photographer_id);
CREATE INDEX IF NOT EXISTS idx_photos_event_id ON photos(event_id);
CREATE INDEX IF NOT EXISTS idx_payment_requests_lookup ON payment_requests(photographer_id, status, expected_amount_paise, expires_at);
CREATE INDEX IF NOT EXISTS idx_email_audit_logs_photographer_received ON email_audit_logs(photographer_id, received_at);
