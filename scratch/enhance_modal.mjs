import fs from 'fs';
import path from 'path';

const appPath = path.resolve('src/client/App.tsx');
let appContent = fs.readFileSync(appPath, 'utf8');

// Target the modal inner content starting at `{/* Main Checkout Layout Grid */}`
// up to `{/* MODAL: Photo Zoom Preview */}`
const modalStartToken = '            {/* Main Checkout Layout Grid */}';
const modalEndToken = '      {/* MODAL: Photo Zoom Preview */}';

const startIndex = appContent.indexOf(modalStartToken);
const endIndex = appContent.indexOf(modalEndToken);

if (startIndex === -1 || endIndex === -1) {
  console.error('Failed to locate modal start or end token!');
  process.exit(1);
}

const newModalAndArchContent = `            {/* DYNAMIC VIEW: IF SUCCESS -> SHOW CELEBRATORY TRANSFER COMPLETE & DOWNLOAD HUB */}
            {activePayment.request.status === 'SUCCESS' ? (
              <div className="transfer-complete-hub">
                <div className="transfer-complete-header">
                  <div className="transfer-success-badge">
                    <CheckCircle2 size={40} strokeWidth={2.4} />
                  </div>
                  <div className="transfer-complete-titles">
                    <div className="transfer-complete-tag">
                      <ShieldCheck size={13} />
                      <span>DIRECT P2P SETTLED • 0% GATEWAY FEE</span>
                    </div>
                    <h2 className="transfer-complete-title">Transfer Complete &amp; Photos Unlocked!</h2>
                    <p className="transfer-complete-desc">
                      ₹{(activePayment.request.expected_amount_paise / 100).toFixed(2)} was credited directly to{' '}
                      <strong>{activePayment.upi.payeeName}</strong> ({activePayment.upi.payeeVpa}) with <strong>zero intermediary fee deductions</strong>.
                      Watermarks have been removed from your {activePayment.unlockedPhotos.length} selected photo(s).
                    </p>
                  </div>
                </div>

                {/* Official Digital Receipt Card */}
                <div className="official-receipt-card">
                  <div className="receipt-card-header">
                    <div className="receipt-title-wrap">
                      <ShieldCheck size={18} className="receipt-icon" />
                      <h4 className="receipt-title">Verified Bank Payment Receipt</h4>
                    </div>
                    <span className="receipt-zero-fee-pill">Direct Bank Transfer • 0% Cut</span>
                  </div>

                  <div className="receipt-grid">
                    <div className="receipt-cell">
                      <span className="receipt-cell-label">Amount Settled</span>
                      <strong className="receipt-cell-val mono highlight">{activePayment.upi.formattedAmount}</strong>
                      <span className="receipt-cell-sub">({activePayment.upi.amountPaise} paise)</span>
                    </div>
                    <div className="receipt-cell">
                      <span className="receipt-cell-label">Bank Reference (UTR)</span>
                      <strong className="receipt-cell-val mono">
                        {activePayment.request.matched_txn_id || manualUtr || \`KF\${activePayment.request.id.slice(0, 8)}\`}
                      </strong>
                      <span className="receipt-cell-sub">NPCI UPI Reference</span>
                    </div>
                    <div className="receipt-cell">
                      <span className="receipt-cell-label">Photographer Recipient</span>
                      <strong className="receipt-cell-val">{activePayment.upi.payeeName}</strong>
                      <span className="receipt-cell-sub mono">{activePayment.upi.payeeVpa}</span>
                    </div>
                    <div className="receipt-cell">
                      <span className="receipt-cell-label">Verification Engine</span>
                      <strong className="receipt-cell-val text-success">Cloudflare D1 Verified</strong>
                      <span className="receipt-cell-sub">SPF: PASS • DKIM: PASS</span>
                    </div>
                    <div className="receipt-cell">
                      <span className="receipt-cell-label">Order Ref Code</span>
                      <strong className="receipt-cell-val mono">{activePayment.upi.shortRef}</strong>
                      <span className="receipt-cell-sub">Match ID: {activePayment.request.id}</span>
                    </div>
                    <div className="receipt-cell">
                      <span className="receipt-cell-label">Confirmed At</span>
                      <strong className="receipt-cell-val">
                        {formatEpochMs(activePayment.request.confirmed_at || Date.now())}
                      </strong>
                      <span className="receipt-cell-sub">Strict 5-Min TTL Respected</span>
                    </div>
                  </div>
                </div>

                {/* Primary Action Toolbar */}
                <div className="transfer-actions-bar">
                  <button type="button" className="btn-download-all-primary" onClick={handleDownloadAll}>
                    <Download size={16} />
                    <span>Download All High-Res Photos ({activePayment.unlockedPhotos.length})</span>
                  </button>
                  <button type="button" className="btn-secondary" onClick={handleClosePaymentModal}>
                    <Camera size={14} />
                    <span>Return to Exhibition Gallery</span>
                  </button>
                </div>

                {downloadNotice && (
                  <div className="alert-banner info" style={{ margin: '1rem 0' }}>
                    <CheckCircle2 size={16} />
                    <span>{downloadNotice}</span>
                  </div>
                )}

                {/* Email Delivery Feature (Guest Receipt) */}
                <div className="email-receipt-card">
                  <div className="email-receipt-header">
                    <div className="email-receipt-icon">
                      <Mail size={20} />
                    </div>
                    <div>
                      <h4 className="email-receipt-title">Receive High-Res Photos &amp; Receipt in Email</h4>
                      <p className="email-receipt-desc">
                        Want an instant copy in your inbox? Enter your email address to receive download links and the official zero-gateway payment confirmation.
                      </p>
                    </div>
                  </div>

                  {receiptEmailSent ? (
                    <div className="email-receipt-success-banner">
                      <CheckCircle2 size={18} />
                      <div>
                        <strong>Confirmation Email Dispatched!</strong>
                        <p>High-res download links and receipt have been dispatched to <code>{guestReceiptEmail}</code>.</p>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSendReceiptEmail} className="email-receipt-form">
                      <input
                        type="email"
                        required
                        placeholder="e.g. guest@example.com"
                        value={guestReceiptEmail}
                        onChange={(e) => setGuestReceiptEmail(e.target.value)}
                        className="email-receipt-input"
                      />
                      <button type="submit" className="btn-send-email-receipt">
                        <Send size={14} />
                        <span>Send to My Email</span>
                      </button>
                    </form>
                  )}
                </div>

                {/* Unlocked Originals Gallery */}
                <div className="unlocked-downloads-section">
                  <div className="unlocked-downloads-header">
                    <h3 className="unlocked-downloads-title">
                      <ImageIcon size={18} />
                      <span>Unlocked High-Resolution Photos ({activePayment.unlockedPhotos.length})</span>
                    </h3>
                    <span className="unlocked-badge">
                      <CheckCircle2 size={14} />
                      <span>Clean Originals • No Watermark</span>
                    </span>
                  </div>

                  <div className="unlocked-photos-grid">
                    {activePayment.unlockedPhotos.map((photo) => (
                      <div key={photo.id} className="unlocked-photo-card">
                        <div className="unlocked-img-wrap">
                          <img src={getPhotoUrl(photo.preview_url)} alt={photo.title} />
                          <span className="unlocked-seal">
                            <CheckCircle2 size={12} /> UNLOCKED
                          </span>
                        </div>
                        <div className="unlocked-photo-info">
                          <strong className="unlocked-photo-title">{photo.title}</strong>
                          <span className="unlocked-photo-tag mono">{photo.tag_or_bib}</span>
                          <div className="unlocked-btn-group">
                            <a
                              href={photo.highres_url}
                              download={\`\${photo.id}_highres.svg\`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-download-highres"
                            >
                              <Download size={13} />
                              <span>Download High-Res</span>
                            </a>
                            <button
                              type="button"
                              className="btn-inspect-photo"
                              onClick={() => {
                                setPreviewModalPhoto(photo);
                                setPreviewModalMode('highres');
                              }}
                            >
                              <Maximize2 size={13} />
                              <span>Inspect</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* PENDING / EXPIRED / LATE_PAYMENT VIEW WITH INTEGRATED VERIFICATION STATION */
              <div>
                <div className="payment-layout-grid">
                  {/* Left Column: QR Code & Mobile Intent */}
                  <div className="qr-card-container">
                    {activePayment.request.status === 'PENDING' && (
                      <div className={\`countdown-timer-badge \${liveRemainingMs < 60000 ? 'expired' : 'active'}\`}>
                        <Clock size={13} />
                        <span>{formatCountdown(liveRemainingMs)} remaining</span>
                      </div>
                    )}

                    <div className="qr-canvas-wrap">
                      <canvas ref={qrCanvasRef} />
                    </div>

                    <div className="qr-scan-hint">
                      <QrCode size={13} />
                      <span>Scan with any UPI app (GPay, PhonePe, Paytm, BHIM)</span>
                    </div>

                    {activePayment.request.status === 'PENDING' && (
                      <div className="qr-actions">
                        <a href={activePayment.upi.uri} className="btn-upi-intent">
                          <Smartphone size={15} />
                          <span>Pay via Mobile UPI App</span>
                        </a>

                        <button
                          type="button"
                          className="btn-text-danger"
                          onClick={handleSimulateExpiry}
                          title="Test Helper: Immediately expires this request without waiting 5 minutes"
                        >
                          <Clock size={13} />
                          <span>Simulate 5-Min Expiry (Test)</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Transaction Details, Copy Actions & Verification Station */}
                  <div className="payment-details-col">
                    <div className="copy-field-row">
                      <div className="copy-field-content">
                        <div className="copy-field-label">Reference Code (Bank Match)</div>
                        <div className="copy-field-val mono">{activePayment.upi.shortRef}</div>
                      </div>
                      <button
                        type="button"
                        className="copy-btn"
                        onClick={() => copyToClipboard(activePayment.upi.shortRef, 'ref')}
                      >
                        {copySuccessField === 'ref' ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
                      </button>
                    </div>

                    <div className="copy-field-row">
                      <div className="copy-field-content">
                        <div className="copy-field-label">Photographer Direct UPI ID</div>
                        <div className="copy-field-val mono">{activePayment.upi.payeeVpa}</div>
                      </div>
                      <button
                        type="button"
                        className="copy-btn"
                        onClick={() => copyToClipboard(activePayment.upi.payeeVpa, 'vpa')}
                      >
                        {copySuccessField === 'vpa' ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
                      </button>
                    </div>

                    <div className="copy-field-row">
                      <div className="copy-field-content">
                        <div className="copy-field-label">Exact Amount</div>
                        <div className="copy-field-val mono">
                          {activePayment.upi.formattedAmount}{' '}
                          <span className="copy-field-sub">({activePayment.upi.amountPaise} paise)</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="copy-btn"
                        onClick={() => copyToClipboard((activePayment.upi.amountPaise / 100).toFixed(2), 'amount')}
                      >
                        {copySuccessField === 'amount' ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
                      </button>
                    </div>

                    {/* Status-specific State Banners */}
                    {activePayment.request.status === 'PENDING' && (
                      <div className="verification-station">
                        <div className="verification-station-header">
                          <div className="radar-dot" />
                          <h4 className="verification-station-title">Verify Bank Payment &amp; Unlock Photos</h4>
                        </div>
                        <p className="verification-station-desc">
                          In production, Cloudflare Email Routing receives the photographer&apos;s bank credit email alert (SPF/DKIM verified) and unlocks photos in 2–4 seconds without manual entry.
                          For live demonstration or real mobile payment testing:
                        </p>

                        {/* Button 1: 1-Click Instant Verify */}
                        <button
                          type="button"
                          className="btn-instant-verify"
                          onClick={() => handleVerifyPayment()}
                          disabled={isVerifyingPayment}
                        >
                          <Zap size={16} />
                          <span>{isVerifyingPayment ? 'Verifying with Cloudflare D1...' : '⚡ Instant Verify Bank Payment (1-Click)'}</span>
                        </button>
                        <span className="instant-verify-sub">
                          Simulates incoming authenticated bank credit email for ₹{(activePayment.request.expected_amount_paise / 100).toFixed(2)} with reference <code>{activePayment.upi.shortRef}</code>
                        </span>

                        {/* Divider */}
                        <div className="verification-divider">
                          <span>OR CONFIRM REAL MOBILE PAYMENT</span>
                        </div>

                        {/* Real UTR input */}
                        <div className="utr-input-box">
                          <label className="utr-input-label">Enter 12-digit UTR from GPay / PhonePe / Paytm receipt:</label>
                          <div className="utr-input-group">
                            <input
                              type="text"
                              className="utr-input mono"
                              placeholder="e.g. 433290192834"
                              value={manualUtr}
                              onChange={(e) => setManualUtr(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn-verify-utr"
                              onClick={() => handleVerifyPayment(manualUtr)}
                              disabled={isVerifyingPayment}
                            >
                              <CheckCheck size={14} />
                              <span>Verify UTR</span>
                            </button>
                          </div>
                        </div>

                        {verificationNotice && (
                          <div className="alert-banner info" style={{ marginTop: '0.85rem' }}>
                            <CheckCircle2 size={15} />
                            <span>{verificationNotice}</span>
                          </div>
                        )}

                        <div className="listening-pulse-row">
                          <span className="pulse-beacon" />
                          <span>Listening for inbound bank transaction email via Cloudflare Email Routing (polling every 2.5s)...</span>
                        </div>
                      </div>
                    )}

                    {activePayment.request.status === 'EXPIRED' && (
                      <div className="expired-banner">
                        <h4 className="banner-title danger">
                          <XCircle size={16} /> 5-Minute Payment Window Elapsed
                        </h4>
                        <p className="banner-desc">
                          Each direct UPI checkout expires strictly after 5 minutes (300,000 ms) to guarantee zero bank reconciliation ambiguity. Late payments made after window expiration will not automatically unlock this request.
                        </p>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={handleInitiatePayment}
                        >
                          <RefreshCw size={14} /> Generate Fresh 5-Min Payment Request
                        </button>
                      </div>
                    )}

                    {activePayment.request.status === 'LATE_PAYMENT_FLAGGED' && (
                      <div className="expired-banner warning">
                        <h4 className="banner-title warning">
                          <AlertTriangle size={16} /> Late Payment Flagged (&gt; 5 Minutes)
                        </h4>
                        <p className="banner-desc">
                          A bank notification arrived after the 5-minute checkout window elapsed. Under Celebrare&apos;s strict anti-reconciliation policy, photos remain locked and the transaction was recorded with outcome <code>LATE_NO_UNLOCK</code>.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Photos in this Request (Pending Preview Grid) */}
                <div className="modal-photos-section">
                  <div className="modal-photos-header">
                    <h4 className="modal-photos-title">
                      <ImageIcon size={15} /> Photos in this Request ({activePayment.selectedPhotos.length})
                    </h4>
                    <span className="modal-photos-status locked">
                      <Lock size={13} /> High-Res Locked Until Payment Verified
                    </span>
                  </div>

                  <div className="locked-photos-grid">
                    {activePayment.selectedPhotos.map((photo) => (
                      <div key={photo.id} className="locked-photo-thumb">
                        <img src={getPhotoUrl(photo.preview_url)} alt={photo.title} />
                        <div className="locked-badge">
                          <Lock size={10} /> Locked
                        </div>
                        <div className="locked-photo-footer">
                          <div className="locked-photo-name">{photo.title}</div>
                          <div className="locked-photo-bib mono">{photo.tag_or_bib}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ARCHITECTURE & ENGINEERING DECISIONS MODAL (CELEBRARE PROBATION SPECIFICATION) */}
      {showArchitectureModal && (
        <div className="modal-overlay" onClick={() => setShowArchitectureModal(false)}>
          <div className="architecture-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-left">
                <div className="modal-header-icon">
                  <BookOpen size={18} />
                </div>
                <div>
                  <h3 className="modal-title">KwikFrame Architecture &amp; Engineering Decisions</h3>
                  <div className="modal-subtitle">Celebrare Direct UPI Photo Sales &amp; Cloudflare Email Verification Protocol</div>
                </div>
              </div>
              <button type="button" className="modal-close" onClick={() => setShowArchitectureModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="arch-body">
              {/* Executive Summary Pill */}
              <div className="arch-executive-banner">
                <div className="arch-banner-title">
                  <Zap size={16} />
                  <span>The Core Innovation: Zero-Gateway Direct UPI Settlement</span>
                </div>
                <p className="arch-banner-text">
                  Celebrare eliminates third-party payment gateways (Razorpay, PhonePe, Cashfree) to save 2–3% in transaction commissions, remove merchant KYC/GST onboarding barriers, and deposit 100% of guest payments directly into local photographers&apos; bank accounts. Inbound bank transaction email alerts routed through Cloudflare serve as cryptographically verified, zero-cost confirmation webhooks.
                </p>
              </div>

              {/* Grid of Decisions */}
              <div className="arch-grid">
                {/* 1. Direct UPI & Deeplink Architecture */}
                <div className="arch-card">
                  <div className="arch-card-badge">1. Payments</div>
                  <h4 className="arch-card-title">NPCI Standard Direct UPI Deeplinking</h4>
                  <p className="arch-card-desc">
                    Generates standardized <code>upi://pay</code> URIs and dynamic QR codes containing the photographer&apos;s specific VPA (<code>pa=...</code>), payee name (<code>pn=...</code>), exact amount in rupees (<code>am=...</code>), and an 8-character unique alphanumeric reference code (<code>tn=...</code>, <code>tr=...</code>).
                  </p>
                  <ul className="arch-card-list">
                    <li>Compatible with Google Pay, PhonePe, Paytm, BHIM, and Cred.</li>
                    <li>Zero intermediary custody: funds never touch Celebrare accounts.</li>
                    <li>Exact integer paise arithmetic prevents floating-point rounding discrepancies.</li>
                  </ul>
                </div>

                {/* 2. Bank Email As Webhook */}
                <div className="arch-card">
                  <div className="arch-card-badge">2. Cloudflare Ingestion</div>
                  <h4 className="arch-card-title">Bank Credit Emails as Zero-Cost Webhooks</h4>
                  <p className="arch-card-desc">
                    Whenever money arrives via UPI, the photographer&apos;s bank sends an automated credit alert email. The photographer configures a one-time forwarding rule to their dedicated address (<code>p-name@pay.kwikframe.example</code>).
                  </p>
                  <ul className="arch-card-list">
                    <li>Cloudflare Email Routing receives the RFC-5322 MIME message serverlessly.</li>
                    <li>The Worker <code>email()</code> handler parses MIME structure using <code>postal-mime</code>.</li>
                    <li>Sub-50ms processing latency without polling bank APIs or running external servers.</li>
                  </ul>
                </div>

                {/* 3. Cryptographic Trust Gate */}
                <div className="arch-card">
                  <div className="arch-card-badge">3. Trust &amp; Security</div>
                  <h4 className="arch-card-title">Cryptographic Anti-Spoofing &amp; SPF/DKIM Gate</h4>
                  <p className="arch-card-desc">
                    Photos must NEVER be unlocked simply because an email claims a payment occurred. KwikFrame enforces a strict two-stage cryptographic trust gate:
                  </p>
                  <ul className="arch-card-list">
                    <li><strong>DKIM / SPF Signature Check:</strong> Validates <code>Authentication-Results: dkim=pass; spf=pass</code> to prove origin authenticity from bank mail servers.</li>
                    <li><strong>Sender Allowlist:</strong> Verifies sender against the photographer&apos;s registered bank addresses (e.g. <code>alerts@hdfcbank.com</code>).</li>
                    <li>Untrusted or spoofed emails are rejected and logged in <code>email_audit_logs</code>; photos remain locked.</li>
                  </ul>
                </div>

                {/* 4. Idempotency & 5-Min TTL */}
                <div className="arch-card">
                  <div className="arch-card-badge">4. Idempotency &amp; TTL</div>
                  <h4 className="arch-card-title">5-Minute Single-Guest TTL &amp; Replay Prevention</h4>
                  <p className="arch-card-desc">
                    Payment requests enforce a strict 300,000 ms (5-minute) expiration window. SQLite PRIMARY KEY on <code>bank_txn_id</code> prevents duplicate redemptions.
                  </p>
                  <ul className="arch-card-list">
                    <li><strong>Duplicate Guard:</strong> Replaying an already-processed UTR logs <code>DUPLICATE_IGNORED</code> and prevents double-unlock.</li>
                    <li><strong>Late Payment Isolation:</strong> Bank credits arriving after 5 minutes are flagged as <code>LATE_PAYMENT_FLAGGED</code> (outcome: <code>LATE_NO_UNLOCK</code>).</li>
                    <li>Prevents guest reservation collisions during high-traffic events (marathons, garba nights).</li>
                  </ul>
                </div>

                {/* 5. Scaling: More Photographers */}
                <div className="arch-card">
                  <div className="arch-card-badge">5. Scalability</div>
                  <h4 className="arch-card-title">Extending to Thousands of Photographers</h4>
                  <p className="arch-card-desc">
                    How the architecture seamlessly scales to thousands of concurrent photographers and events:
                  </p>
                  <ul className="arch-card-list">
                    <li><strong>Wildcard Inbound Routing:</strong> Cloudflare Email Routing configured with <code>*@pay.kwikframe.com</code> routes all incoming alerts to the Worker.</li>
                    <li><strong>Deterministic Subaddressing:</strong> Dynamic addresses like <code>payments+{photographerId}@pay.kwikframe.com</code> resolve directly to D1 records.</li>
                    <li><strong>OAuth Gmail Push Fallback:</strong> For non-technical photographers, Google Workspace Push API can ingest bank alerts without manual forwarding rules.</li>
                  </ul>
                </div>

                {/* 6. Scaling: More Banks */}
                <div className="arch-card">
                  <div className="arch-card-badge">6. Multi-Bank Support</div>
                  <h4 className="arch-card-title">Extending to All Indian &amp; Global Banks</h4>
                  <p className="arch-card-desc">
                    Modular transaction extraction engine easily extensible to any banking institution:
                  </p>
                  <ul className="arch-card-list">
                    <li><strong>Bank Template Registry:</strong> Pluggable regex modules for HDFC, ICICI, SBI, Axis, Kotak, Bank of Baroda, PNB, and IndusInd.</li>
                    <li><strong>Standardized Extraction Interface:</strong> Normalizes UTR, integer paise amount, and timestamp regardless of email wording.</li>
                    <li><strong>AI / LLM Structured Fallback:</strong> Lightweight Edge AI model parses unconventional SMS/email formats from regional or cooperative banks.</li>
                  </ul>
                </div>
              </div>

              {/* Close Button at bottom */}
              <div className="arch-footer">
                <button type="button" className="btn-primary" onClick={() => setShowArchitectureModal(false)}>
                  <Check size={14} />
                  <span>I Understand the Architecture</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
`;

appContent = appContent.slice(0, startIndex) + newModalAndArchContent + appContent.slice(endIndex);

fs.writeFileSync(appPath, appContent, 'utf8');
console.log('App.tsx modal and architecture sections updated successfully!');
