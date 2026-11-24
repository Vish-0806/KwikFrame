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

### Table Specifications:

1. **`photographers`**:
   - `forward_email`: Unique forwarding inbox provisioned on Cloudflare Email Routing (e.g. `p1-rohan@pay.kwikframe.example`).
   - `allowed_senders_json`: JSON array of trusted bank alert sender addresses (e.g. `["alerts@hdfcbank.com"]`).
2. **`events`**:
   - `photo_price_paise`: Per-photo price in paise (CHECK `> 0`).
   - Cascades deletion to photos if an event is pruned.
3. **`photos`**:
   - Stores `preview_url` (watermarked preview asset) and `highres_url` (unlocked full-resolution asset).
   - `tag_or_bib`: Searchable bib number or zone tag (e.g., `BIB-1042`, `DANDIYA-12`).
4. **`payment_requests`**:
   - `status`: Restricted to `('PENDING', 'SUCCESS', 'EXPIRED', 'LATE_PAYMENT_FLAGGED')`.
   - `expires_at`: Strict check constraint enforcing `expires_at > created_at` (typically `created_at + 300000ms`).
5. **`processed_transactions`**:
   - `bank_txn_id` as **PRIMARY KEY**: Enforces DB-level idempotency so a UTR/bank transaction cannot be credited or processed more than once.
   - `outcome`: Restricted to `('MATCHED', 'DUPLICATE_IGNORED', 'UNTRUSTED_REJECTED', 'LATE_NO_UNLOCK', 'UNMATCHED')`.
6. **`email_audit_logs`**:
   - Immutable security audit trail recording SPF/DKIM validation (`auth_check_passed`), raw headers, and decisions.

---

## 🌾 Seed Data (`migrations/0002_seed.sql`)

The seed migration uses `INSERT OR IGNORE` to guarantee safe idempotent execution:

| Photographer | Studio | Direct UPI ID | Forward Email | Event Title | Price | Photos |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Rohan Kulkarni** | Rohan Garba Frames | `rohan.garba@okhdfcbank` | `p1-rohan@pay.kwikframe.example` | Navratri Garba Night 1 | ₹150.00 (`15000` paise) | 6 sample photos (`CIRC-01`, `DANDIYA-12`...) |
| **Ananya Menon** | Ananya RacePix | `ananya.racepix@okicici` | `p2-ananya@pay.kwikframe.example` | Bengaluru 10K Marathon | ₹200.00 (`20000` paise) | 6 sample photos (`BIB-1042`, `FINISH-LINE`...) |

All 12 photos have self-contained local SVG assets mounted under `/public/sample-photos/`:
- `*_preview.svg`: Features diagonal dynamic watermarking, locked preview stamps, and tag badges.
- `*_highres.svg`: High-resolution unlocked rendering with EXIF camera badge and verified watermark-free graphic.

---

## 🛠️ Project Structure

```
KwikFrame/
├── .gitignore                     # Git ignore rules for Wrangler, Vite & Node
├── index.html                     # Frontend HTML entrypoint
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
│   │   ├── App.css
│   │   ├── App.tsx                # Health & entity inspection dashboard
│   │   ├── index.css
│   │   └── main.tsx
│   ├── shared/                    # Shared Types & Unit Helpers
│   │   ├── types.ts               # D1 Models, HealthResponse, ApiErrorResponse
│   │   └── units.ts               # formatPaiseToInr, formatEpochMs, etc.
│   └── worker/                    # Cloudflare Worker Backend
│       ├── index.ts               # GET /api/health, static fallback & email handler
│       └── types.ts               # Env bindings (DB, ASSETS)
├── tsconfig.json                  # Client & shared TypeScript config
├── tsconfig.worker.json           # Cloudflare Worker TypeScript config
├── vite.config.ts                 # Vite bundler config
└── wrangler.jsonc                 # Cloudflare Wrangler configuration (D1 & Assets)
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Database Migrations (Local D1)
```bash
npm run db:migrate:local
```

### 3. Seed Database (Local D1)
```bash
npm run db:seed:local
```

### 4. Run Typecheck & Build
```bash
npm run typecheck
npm run build
```

### 5. Start Development
To run the full-stack worker and static assets locally:
```bash
npm run dev:worker
```
Or to run the Vite dev server with API proxying:
```bash
npm run dev
```

---

## 🩺 API Verification

### `GET /api/health`
Returns live D1 connectivity status and entity counts across all 6 tables:

```json
{
  "ok": true,
  "service": "kwikframe",
  "counts": {
    "photographers": 2,
    "events": 2,
    "photos": 12,
    "paymentRequests": 0,
    "processedTransactions": 0,
    "emailAuditLogs": 0
  },
  "timestamp": 1732438800000
}
```

### Error Responses for Unknown `/api/*` Routes
```json
{
  "ok": false,
  "error": "Not Found",
  "message": "API route not found: /api/unknown",
  "timestamp": 1732438800000
}
```
Non-API routes automatically fall back to serving the React SPA via Cloudflare Workers Static Assets (`env.ASSETS`).
