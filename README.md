# KwikFrame ⚡

> **Zero-Payment-Gateway Direct UPI Photo Sales & Bank-Email-Verified Photo Unlocking Engine**  
> *Built for Celebrare Event Photography*

---

## 🎯 Executive Overview

Traditional event photography platforms rely on payment gateways (Razorpay, Cashfree, Stripe) that levy transaction fees (2–3%), enforce settlement delays (T+2 days), and introduce checkout drop-offs.

**KwikFrame** introduces a zero-gateway architectural paradigm:
1. **Direct UPI Transfer**: Guests browse photos, select their favorites, and scan a dynamic UPI QR code that pays **100% directly** into the photographer's personal/business bank UPI ID.
2. **Strict 5-Minute Window**: Each checkout is backed by a cryptographically referenced 5-minute payment request (`short_ref`, `expires_at`).
3. **Atomic Bank-Email Verification**: When the bank alerts the photographer via email, the notification is routed directly to a Cloudflare Worker via **Cloudflare Email Routing**. The worker parses the Bank UTR / Transaction ID and amount, verifies DKIM/SPF authenticity, matches it against pending payment requests in Cloudflare D1, and unlocks the high-resolution photos immediately.
4. **Zero Gateway Intermediary**: Zero transaction cuts, instantaneous settlements, no merchant account lockouts.

---

## 📐 Standardization Conventions

To avoid floating-point rounding errors and timezone discrepancies, KwikFrame enforces two project-wide data standards across the entire database, worker backend, and React client:

### 1. Time Standard: Epoch Milliseconds (`INTEGER`)
- **Unit**: Milliseconds since UNIX epoch (`UTC`, Jan 1, 1970).
- **SQLite Storage**: `INTEGER NOT NULL`.
- **TypeScript Type**: `EpochMs` (`number`).
- **Rationale**: Eliminates string date parsing overhead, timezone drift, and locale mismatches. Sorting, window subtraction, and countdown timers are integer arithmetic operations.
- **Example**: `1732438800000` corresponds to `2024-11-24 14:30:00 IST`.

### 2. Currency Standard: Integer Paise (`INTEGER`)
- **Unit**: Indian Paise ($1\text{ INR} = 100\text{ paise}$).
- **SQLite Storage**: `INTEGER NOT NULL CHECK (amount > 0)`.
- **TypeScript Type**: `Paise` (`number`).
- **Rationale**: Completely prevents IEEE 754 binary floating-point representation anomalies (e.g. `0.1 + 0.2 !== 0.3`).
- **Example**: 
  - `15000` paise = ₹150.00 (Navratri Garba photo price)
  - `20000` paise = ₹200.00 (Marathon photo price)

---

## 🗄️ Database Architecture (`Cloudflare D1 / SQLite`)

The schema is defined in [`migrations/0001_init.sql`](migrations/0001_init.sql) and enforces strict relational integrity and check constraints.

```mermaid
erDiagram
    photographers ||--o{ events : "organizes"
    photographers ||--o{ payment_requests : "receives"
    photographers ||--o{ processed_transactions : "owns"
    photographers ||--o{ email_audit_logs : "associated"
    events ||--o{ photos : "contains"
    events ||--o{ payment_requests : "billed"
    payment_requests ||--o| processed_transactions : "matched_to"

    photographers {
        TEXT id PK
        TEXT name
        TEXT studio_name
        TEXT upi_id
        TEXT forward_email UK
        TEXT allowed_senders_json
        INTEGER created_at
    }

    events {
        TEXT id PK
        TEXT photographer_id FK
        TEXT title
        TEXT event_type
        INTEGER photo_price_paise
        INTEGER created_at
    }

    photos {
        TEXT id PK
        TEXT event_id FK
        TEXT title
        TEXT tag_or_bib
        TEXT preview_url
        TEXT highres_url
        INTEGER sort_order
    }

    payment_requests {
        TEXT id PK
        TEXT photographer_id FK
        TEXT event_id FK
        TEXT guest_session_id
        TEXT short_ref
        TEXT selected_photo_ids_json
        INTEGER expected_amount_paise
        TEXT upi_uri
        TEXT status
        TEXT matched_txn_id
        INTEGER created_at
        INTEGER expires_at
        INTEGER confirmed_at
    }

    processed_transactions {
        TEXT bank_txn_id PK
        TEXT photographer_id FK
        TEXT matched_request_id FK
        INTEGER amount_paise
        INTEGER txn_timestamp
        TEXT outcome
        TEXT raw_subject
        TEXT sender_address
        INTEGER created_at
    }

    email_audit_logs {
        TEXT id PK
        TEXT recipient_address
        TEXT sender_address
        TEXT photographer_id FK
        INTEGER auth_check_passed
        TEXT auth_details
        TEXT parsed_txn_id
        INTEGER parsed_amount_paise
        TEXT decision
        TEXT decision_reason
        INTEGER received_at
    }
```

---

## 📡 API Endpoints (Phases 1–4)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Validates D1 database connectivity and returns live counts for all 6 core tables. |
| `GET` | `/api/photographers` | Returns all registered photographers enriched with their active events count. |
| `POST` | `/api/photographers` | Onboards a new photographer with unique `forward_email`, direct UPI ID, and trusted bank alert domains. |
| `GET` | `/api/events` | Returns all events joined with photographer details (`photographer_name`, `studio_name`, `upi_id`) and photo count. |
| `POST` | `/api/events` | Creates a new event under a photographer with `photo_price_paise (> 0)` and optional starter photos. |
| `GET` | `/api/events/:eventId` | Returns event details, photographer info, and ordered photo gallery (`sort_order ASC, id ASC`). |
| `POST` | `/api/cart/quote` | Validates that selected photo IDs are non-empty, unique, and strictly belong to `eventId`. Queries authoritative price in D1 and calculates integer paise total. |
| `POST` | `/api/payment-requests` | Validates photo selection against D1, calculates authoritative paise total, sets strict 5-min window (`expires_at = created_at + 300_000`), generates `short_ref` (`KF-XXXXXX`), and encodes a compliant `upi://pay` URI. |
| `GET` | `/api/payment-requests/:id` | Polls payment request state with remaining countdown milliseconds. Auto-expires pending requests in D1 when expired. Strictly protects `highres_url` until `SUCCESS`. |
| `POST` | `/api/payment-requests/:id/expire-now` | Test/demo helper that expires an active pending request immediately for automated test suites and live UI validation. |
| `GET` | `/api/email-audit-logs` | Queries recent inbound bank email authenticity decisions, filterable by `?photographerId=` and `?limit=`. Ordered by `received_at DESC`. |
| `POST` | `/api/email/simulate` | Dev/test helper endpoint that accepts raw email MIME payloads to simulate inbound Cloudflare Email Routing events with instant audit feedback. |

---

## 🎨 Frontend Navigation & Experience

The application is structured into cohesive user views:

1. **📸 Event Gallery & Photo Cart (Primary Guest Flow)**:
   - Dynamic event switcher (`Navratri Garba Night 1`, `Bengaluru 10K Marathon`, or newly added events).
   - Event banner with direct UPI ID, photographer details, and price in ₹ and paise.
   - Search by photo title or bib/tag (e.g. `BIB-1042`, `CIRC-01`).
   - Quick filters (`All`, `Selected`, `Unselected`) and multi-select actions (`Select All`, `Clear`).
   - Interactive photo cards with preview watermarks, locked tags, selection checkboxes, and zoom modal.
   - Sticky selection cart bar computing live quotes via `/api/cart/quote` with zero-gateway direct settlement assurance.

2. **⚡ Direct UPI Payment & Live 5-Minute Status Flow (Phase 3)**:
   - Dynamic UPI QR Code rendered directly onto an HTML `<canvas>` using `qrcode`.
   - Native mobile deep-link intent (`upi://pay?...`) allowing one-tap checkout in GPay, PhonePe, Paytm, and BHIM.
   - Clear payee breakdown: exact amount in ₹, photographer's verified UPI ID, and short reference tag (`KF-XXXXXX`) with one-click copy buttons.
   - Live visual countdown timer (`MM:SS` from 5:00 to 0:00) synchronized with server-side `remainingMs`.
   - Real-time reactive status polling (every 2.5s) monitoring Cloudflare D1 state transitions (`PENDING` ➔ `SUCCESS` or `EXPIRED`).
   - Deep-linkable & refresh-tolerant URL state (`?requestId=...`).
   - Instant deterministic expiry testing via "Simulate 5-Min Expiry (Test)" button.
   - Automatic photo unlocking: strictly releases high-resolution download URLs upon bank-verified `SUCCESS`.

3. **🏢 Photographer & Event Studio**:
   - Management cards for registered photographers showing UPI IDs, forwarding addresses, and trusted bank senders.
   - Interactive forms to onboard new photographers (with automated email address generation) and launch new events.

4. **📊 D1 Health & Email Security Ledger (Phase 4)**:
   - Live query latency monitor and table counts across all 6 Cloudflare D1 tables.
   - **Inbound Email Routing & Anti-Spoofing Audit Table**: Live view of all incoming email verification decisions, SPF/DKIM auth status, extracted UTRs, and rejection reasons.
   - **Interactive Bank Alert Simulator**: Pre-built presets to test valid HDFC/ICICI bank credit emails, spoofed sender attacks (`attacker@evil-spoof.com`), and unknown recipient rejections with real-time feedback.
   - Raw JSON response viewer and architectural unit standards guide.

---

## 🛠️ Project Structure

```
KwikFrame/
├── .gitignore
├── index.html
├── migrations/
│   ├── 0001_init.sql              # Initial D1 schema with constraints & indexes
│   └── 0002_seed.sql              # Idempotent seed data (Rohan & Ananya)
├── package.json                   # Scripts & dependencies
├── public/
│   └── sample-photos/             # 24 local SVG assets (preview & highres)
├── scripts/
│   └── generate_sample_photos.js  # Asset generation utility
├── src/
│   ├── client/                    # React 18 Frontend
│   │   ├── App.css                # Dark-mode UI with QR, modal & audit log table styles
│   │   ├── App.tsx                # Multi-tab gallery, studio, health, simulator & Demo Lab
│   │   ├── index.css
│   │   └── main.tsx
│   ├── shared/                    # Shared Types & Unit Helpers
│   │   ├── types.ts               # Core domain models, API DTOs & response contracts
│   │   └── units.ts               # formatPaiseToInr, inrToPaise, formatEpochMs
│   └── worker/                    # Cloudflare Worker Backend
│       ├── index.ts               # API router & email() entrypoint
│       ├── types.ts               # Env bindings (DB, ASSETS)
│       ├── utils.ts               # JSON & error response helpers
│       ├── email/                 # Inbound Email & Payment Matching Engine
│       │   ├── authenticator.ts   # SPF/DKIM/DMARC & sender allowlist verification
│       │   ├── extractor.ts       # Bank UTR & integer paise amount extraction
│       │   ├── matcher.ts         # Idempotency, 5-minute rule & payment matching engine
│       │   ├── pipeline.ts        # processInboundEmail core processing pipeline
│       │   └── types.ts           # Email pipeline DTOs & verification interfaces
│       └── routes/
│           ├── auditLogs.ts       # GET /api/email-audit-logs & POST /api/email/simulate
│           ├── cart.ts            # POST /api/cart/quote authoritative calculation
│           ├── demo.ts            # POST /api/demo/run-scenario (Phase 6 demo harness)
│           ├── events.ts          # GET/POST /api/events & GET /api/events/:id
│           ├── payments.ts        # POST /api/payment-requests, GET /:id, GET / (list)
│           ├── photographers.ts   # GET/POST /api/photographers
│           └── transactions.ts    # GET /api/transactions (Phase 6 observability)
├── test/
│   ├── phase1.test.mjs            # 14 schema and basic worker tests
│   ├── phase2.test.mjs            # 14 photographer, event & cart quote tests
│   ├── phase3.test.mjs            # 11 payment request, UPI URI, polling & expiry tests
│   ├── phase4.test.mjs            # 14 email routing, MIME, SPF/DKIM & allowlist tests
│   ├── phase5.test.mjs            # 9 idempotent matching, 5-min TTL & unlock tests
│   └── phase6.test.mjs            # End-to-end multi-photographer & demo lab tests
├── docs/
│   └── ARCHITECTURE.md            # Deep-dive architecture decisions & scaling blueprint
├── tsconfig.json
├── tsconfig.worker.json
├── vite.config.ts
└── wrangler.jsonc                 # D1 & Email Routing worker configuration
```

---

## 🏛️ Comprehensive Architecture Guide

For an in-depth breakdown of architectural decisions, threat models, scaling to thousands of photographers and banks, and wiring live Cloudflare Email Routing on real domains:

👉 **[Read the Full Architecture Guide: docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**

---

## 🚀 Running Verification & Tests

```bash
# Typecheck across client and worker
npm run typecheck

# Run full automated test suite across all 6 phases
npm test

# Production build (Vite bundle + Worker compilation)
npm run build
```
