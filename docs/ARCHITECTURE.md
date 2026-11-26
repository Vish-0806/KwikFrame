# KwikFrame Architecture & Scaling Guide

> **Zero-Payment-Gateway Direct UPI Photo Sales & Bank-Email-Verified Unlocking Engine**  
> *Production Architecture, Security Model, and Scaling Blueprint for Celebrare*

---

## 1. Executive Summary & Problem Space

Event photography platforms (weddings, marathons, cultural fests, corporate summits) face a severe monetization bottleneck:
1. **Payment Gateway Intermediary Tax**: Traditional aggregators (Razorpay, Cashfree, Stripe) levy 2.0% – 3.0% platform fees plus 18% GST on fees.
2. **Settlement Delays**: Payouts typically settle on T+2 or T+3 rolling schedules, starving gig photographers of immediate event liquidity.
3. **Merchant Onboarding Friction**: Photographers must undergo extensive corporate merchant KYC, GST registration, and bank onboarding before accepting payments.
4. **Checkout Drop-Off**: Multi-step redirects and gateway checkout popups increase mobile drop-off on congested event cellular networks.

**KwikFrame** solves this with a **Zero-Payment-Gateway** direct-to-bank peer-to-merchant UPI flow:
- **100% Direct Payouts**: Guests pay directly into the photographer's personal or business UPI ID (`upi://pay?pa=...`) via GPay, PhonePe, Paytm, or BHIM.
- **Sub-Second Edge Verification**: Bank credit email alerts are routed via **Cloudflare Email Routing** to a serverless Cloudflare Worker `email()` event handler.
- **Automated Selective Unlocking**: The worker authenticates the email via SPF/DKIM/DMARC, parses the Bank UTR and credited amount, matches it against time-bounded D1 payment requests within a strict 5-minute window, and unlocks high-resolution downloads exclusively for the purchased photos.

---

## 2. Core Architectural Decisions

### 2.1 Direct UPI Payment (`upi://pay`)
Instead of redirecting users to an aggregator checkout, KwikFrame generates standard NPCI UPI Intent URIs:
```
upi://pay?pa=<photographer_vpa>&pn=<studio_name>&am=<rupees_2dec>&cu=INR&tn=<short_ref>
```
- **Mobile Guests**: Clicking the "Pay via UPI" button triggers the native Android/iOS UPI application chooser (GPay, PhonePe, Paytm) with pre-filled payee, exact amount, and reference code.
- **Desktop Guests**: Dynamically rendered on-canvas QR codes allow rapid scanning from any mobile camera or UPI app.
- **Cost**: ₹0.00 gateway processing fee. 100% of the funds land directly in the photographer's account instantly.

### 2.2 Serverless Push Ingress via Cloudflare Email Routing
Rather than running persistent IMAP/POP3 polling daemons (which introduce latency, polling overhead, and credential storage security risks), KwikFrame leverages **Cloudflare Email Routing**:
- Banks dispatch automated transactional alerts (`alerts@hdfcbank.com`, `credit_alerts@icicibank.com`) to photographer-specific email addresses (e.g. `p1-rohan@pay.kwikframe.example`).
- Cloudflare edge ingress intercepts the SMTP envelope and executes the Worker's `export default { async email(message, env, ctx) }` handler directly in memory.
- **Latency**: Sub-second execution from SMTP arrival to D1 database update.

### 2.3 Lossless Data Standardization
To guarantee financial and temporal correctness across the system:
- **Integer Paise (`Paise = number`)**: All prices and amounts are stored in Indian Paise ($1\text{ INR} = 100\text{ paise}$). This eliminates binary floating-point representation drift (e.g., `0.1 + 0.2 !== 0.3`).
- **Epoch Milliseconds (`EpochMs = number`)**: All timestamps (`created_at`, `expires_at`, `confirmed_at`, `received_at`) are stored as Unix epoch milliseconds (`INTEGER NOT NULL`). Time arithmetic (countdown calculation, window validation) uses integer operations without timezone parsing overhead.

### 2.4 DB-Enforced UTR Idempotency & Replay Prevention
Double-spend and transaction replay attacks are prevented at the database storage engine layer:
```sql
CREATE TABLE processed_transactions (
    bank_txn_id TEXT PRIMARY KEY,
    photographer_id TEXT NOT NULL REFERENCES photographers(id),
    matched_request_id TEXT REFERENCES payment_requests(id),
    amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
    txn_timestamp INTEGER NOT NULL,
    outcome TEXT NOT NULL CHECK (outcome IN ('MATCHED', 'DUPLICATE_IGNORED', 'UNTRUSTED_REJECTED', 'LATE_NO_UNLOCK', 'UNMATCHED')),
    created_at INTEGER NOT NULL
);
```
- `bank_txn_id PRIMARY KEY` enforces that no Bank UTR / UPI Reference Number can ever be recorded or matched more than once.
- Subsequent inbound notifications referencing an already-processed UTR are caught idempotently and logged as `DUPLICATE_IGNORED` without unlocking any photo request.

### 2.5 Strict 5-Minute Window & Late-Payment Isolation
- Payment requests are valid for strictly **300,000 milliseconds (5 minutes)**.
- If a guest sends payment after the request has expired:
  1. The payment request status is updated to `LATE_PAYMENT_FLAGGED`.
  2. The transaction is recorded in D1 with `outcome = 'LATE_NO_UNLOCK'`.
  3. The audit log records `MATCHED_EXPIRED_NO_UNLOCK`.
  4. **Security Invariant**: High-resolution photo URLs are **never disclosed** for late payments. The photographer can review flagged late payments from their Studio dashboard.

### 2.6 Selective High-Resolution Photo Unlocking
- Photos in public event galleries display watermarked previews (`preview_url`).
- Database queries for active or pending payment requests scrub `highres_url` (`NULL`).
- Unlocked `highres_url` links and download triggers are only generated and returned when `payment_requests.status === 'SUCCESS'`, and strictly for the photo IDs contained in `selected_photo_ids_json`.

---

## 3. System Architecture & Component Flow

```mermaid
flowchart TD
    Guest["👤 Event Guest"] -->|Selects Photos & Clicks Buy| UI["🌐 KwikFrame React SPA"]
    UI -->|POST /api/payment-requests| WorkerAPI["⚡ Worker HTTP API"]
    WorkerAPI -->|D1 Pricing & Validation| D1[("🗄️ Cloudflare D1 (SQLite)")]
    WorkerAPI -->|Returns UPI URI & ShortRef| UI
    
    Guest -->|Scans QR / Clicks UPI Intent| UPI["📱 UPI App (GPay/PhonePe)"]
    UPI -->|Direct ₹ Transfer| Bank["🏦 Photographer Bank Account"]
    
    Bank -->|Automated Credit Alert Email| CF_MX["📨 Cloudflare Email Routing"]
    CF_MX -->|Native email event| WorkerEmail["⚡ Worker Inbound Email Handler"]
    
    WorkerEmail --> PostalMime["📦 Postal-MIME Parser"]
    WorkerEmail --> AuthGate["🛡️ SPF / DKIM / DMARC & Sender Allowlist Gate"]
    WorkerEmail --> Extractor["🔍 Bank Regex & UTR Extractor"]
    WorkerEmail --> Matcher["⚖️ Idempotency & 5-Min Matching Engine"]
    
    Matcher -->|Updates status='SUCCESS'| D1
    UI -->|Polls GET /api/payment-requests/:id| WorkerAPI
    WorkerAPI -->|Status SUCCESS + High-Res URLs| UI
    UI -->|Reveals Direct Downloads| Guest
```

---

## 4. Scaling Blueprint

### 4.1 Scaling to More Photographers

As Celebrare onboards thousands of event photographers across India, the platform scales efficiently using four architectural pillars:

#### 1. Subaddressing & Catch-All Routing
Rather than managing dedicated DNS records for each photographer, KwikFrame supports RFC 5233 subaddressed email aliases:
```
pay+<photographer_id>@photos.celebrare.in
```
- A single catch-all routing rule forwards `*@photos.celebrare.in` to the KwikFrame worker.
- The pipeline normalizes the recipient (`envelopeTo.split('+')[0] + '@' + domain` or extracts `<photographer_id>` directly).
- Each photographer configures their bank to forward credit notifications to their unique alias.

#### 2. Per-Photographer Multi-Bank Allowlists
Each photographer can maintain multiple bank accounts (e.g. HDFC for studio bookings, ICICI for events):
- The `photographers.allowed_senders_json` column stores an authoritative JSON array of verified bank sender addresses:
  ```json
  ["alerts@hdfcbank.com", "instalerts@hdfcbank.net", "credit_alerts@icicibank.com"]
  ```
- The email trust gate dynamically validates inbound emails against the recipient photographer's specific allowlist.

#### 3. Database Indexing & Partitioning
Cloudflare D1 is optimized with targeted indexes:
```sql
CREATE INDEX idx_payment_requests_photographer ON payment_requests(photographer_id, status);
CREATE INDEX idx_payment_requests_lookup ON payment_requests(photographer_id, expected_amount_paise, status, created_at);
CREATE INDEX idx_processed_transactions_photographer ON processed_transactions(photographer_id, created_at);
CREATE INDEX idx_email_audit_photographer ON email_audit_logs(photographer_id, received_at);
```
- `idx_payment_requests_lookup` enables sub-5ms FIFO queries for matching pending requests by photographer and amount.

#### 4. Concurrent-Guest Collision Resolution
When hundreds of guests purchase photos simultaneously at a large event (e.g. a marathon finish line):
1. **Primary: UPI Transaction Note (`short_ref`)**:
   - The UPI intent URI embeds a unique human-readable tag: `tn=KF-X9K2P1`.
   - When supported by the guest's bank alert, the extractor extracts the note and achieves an exact 1:1 match.
2. **Secondary: Dynamic Micro-Paise Disambiguation**:
   - If two guests initiate checkout for the exact same photo count (e.g. 2 photos @ ₹150 = ₹300.00) within the same 5-minute window, the quote generator applies an optional micro-paise offset (e.g. ₹300.01 vs ₹300.02).
   - This ensures every concurrent pending request for that photographer has a distinct integer paise amount.
3. **Tertiary: Deterministic FIFO Reconciliation**:
   - In standard mode, the engine resolves ties using `ORDER BY created_at ASC LIMIT 1`, ensuring the oldest active request is matched first.

---

### 4.2 Scaling to More Banks (Pluggable Bank Adapter Pattern)

Indian banks format their transactional alert emails with slight stylistic variations. KwikFrame utilizes a pluggable `BankAdapter` registry pattern:

```typescript
export interface BankAdapter {
  bankName: string;
  senderDomains: string[];
  canHandle(fromAddress: string, subject: string): boolean;
  extract(subject: string, textBody: string, htmlBody: string): ExtractedTxn | null;
}
```

#### Implemented Adapters:
1. **HDFC Bank**:
   - Sender: `alerts@hdfcbank.com`, `instalerts@hdfcbank.net`
   - Subject: `Alert: INR 150.00 credited to your account via UPI`
   - Body Regex: `UPI Ref (?:No[:\s]*)?([A-Z0-9]{12,})`
2. **ICICI Bank**:
   - Sender: `credit_alerts@icicibank.com`
   - Subject: `Transaction Alert: Account Credited`
   - Body Regex: `(?:UTR|Ref No|RRN)[:\s]*([A-Z0-9]{12,})`
3. **State Bank of India (SBI)**:
   - Sender: `alerts@sbi.co.in`, `sbialerts@sbi.co.in`
   - Subject: `SBI UPI Alert: Credited`
   - Body Regex: `UPI/([A-Z0-9]+)/`
4. **Axis Bank**:
   - Sender: `alerts@axisbank.com`
   - Body Regex: `credited by UPI Ref No ([A-Z0-9]+)`

#### Admin Review Queue for Unparseable Alerts
When a bank updates its notification template or a customer receives an unrecognized email format:
- The system logs an audit entry with `decision = 'REJECTED_UNPARSEABLE'`.
- The photographer and admin can inspect the raw text in the Demo Lab / Audit view.
- A single new regex pattern added to the adapter immediately restores automatic matching for all future alerts.

---

## 5. Production Setup: Wiring Cloudflare Email Routing

To deploy KwikFrame on a live custom domain (e.g. `photos.celebrare.in`):

### Step 1: DNS MX Configuration
In your Cloudflare DNS dashboard, configure the standard Cloudflare Email Routing MX records:

| Type | Name | Content / Mail Server | Priority | Proxy Status |
| :--- | :--- | :--- | :--- | :--- |
| `MX` | `photos` | `isaac.mx.cloudflare.net` | 10 | DNS Only |
| `MX` | `photos` | `linda.mx.cloudflare.net` | 20 | DNS Only |
| `MX` | `photos` | `amir.mx.cloudflare.net` | 30 | DNS Only |

### Step 2: SPF TXT Record
Authorize Cloudflare mail delivery and preserve bank SPF alignment:
```
Type: TXT
Name: photos
Content: v=spf1 include:_spf.mx.cloudflare.net ~all
```

### Step 3: Cloudflare Email Routing Worker Rule
1. Navigate to **Cloudflare Dashboard** → **Email Routing** → **Routing Rules**.
2. Click **Create Rule**:
   - **Match**: Custom address (e.g. `pay@photos.celebrare.in` or Catch-All `*@photos.celebrare.in`).
   - **Action**: **Send to a Worker**.
   - **Destination**: Select your deployed `kwikframe-worker`.
3. Enable the rule.

### Step 4: Verification
Send a test email to `pay+p1-rohan@photos.celebrare.in`. The Cloudflare Worker's `email()` handler triggers immediately, validates authenticity, and records an audit log entry in D1.

---

## 6. Security Analysis & Threat Model

| Threat | Mitigation Mechanism in KwikFrame |
| :--- | :--- |
| **Phishing / Email Spoofing** | Strict DKIM, SPF, and DMARC verification via `Authentication-Results` header. Emails with failing auth or unauthorized sender domains are rejected at the trust gate (`REJECTED_UNTRUSTED_SENDER`, `REJECTED_AUTH_FAIL`). |
| **Double-Spending / UTR Replay** | Database-level `bank_txn_id PRIMARY KEY` constraint on `processed_transactions`. Replayed transactions trigger `DUPLICATE_IGNORED` and never match another payment request. |
| **Late Payments** | Strict 300,000ms TTL. Payments received after expiration are tagged `LATE_PAYMENT_FLAGGED` (`LATE_NO_UNLOCK`) and high-res photos remain locked. |
| **Cross-Event Cart Tampering** | Backend `POST /api/cart/quote` and `POST /api/payment-requests` query D1 authoritatively, rejecting mismatched or duplicate photo IDs. Client-supplied totals are completely ignored. |
| **High-Res Photo Scraping** | Public API responses and pending payment requests strip `highres_url`. Download links are only returned when status is strictly `SUCCESS` and for purchased photo IDs. |
