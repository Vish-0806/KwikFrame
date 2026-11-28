import fs from 'fs';
import path from 'path';

const cssPath = path.resolve('src/client/App.css');
let css = fs.readFileSync(cssPath, 'utf8');

const newStyles = `
/* ==========================================================================
   ENHANCED VERIFICATION STATION, TRANSFER COMPLETE HUB & ARCHITECTURE MODAL
   ========================================================================== */

/* Header & Hero Documentation Buttons */
.header-doc-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  background: var(--color-bg-subtle);
  border: var(--border-white-crisp);
  border-radius: var(--radius-full);
  padding: 0.35rem 0.85rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-primary);
  cursor: pointer;
  box-shadow: var(--shadow-daylight-card);
  transition: all var(--transition-fast);
}

.header-doc-btn:hover {
  background: #FFFFFF;
  border-color: var(--color-signal-cobalt);
  color: var(--color-signal-cobalt);
  transform: translateY(-1px);
}

.hero-trust-badge.interactive {
  background: var(--color-signal-cobalt-subtle);
  border-color: var(--color-signal-cobalt-border);
  color: var(--color-signal-cobalt);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.hero-trust-badge.interactive:hover {
  background: var(--color-signal-cobalt);
  color: #FFFFFF;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px var(--color-signal-cobalt-glow);
}

/* --- VERIFICATION STATION (IN PENDING MODAL) --- */
.verification-station {
  background: #FFFFFF;
  border: var(--border-white-crisp);
  border-radius: var(--radius-md);
  padding: 1.25rem;
  box-shadow: var(--shadow-daylight-card);
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.verification-station-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.verification-station-title {
  font-family: var(--font-display);
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.verification-station-desc {
  font-size: 0.78rem;
  color: var(--color-text-secondary);
  line-height: 1.45;
  margin: 0;
}

.btn-instant-verify {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  background: linear-gradient(135deg, #10B981 0%, #059669 100%);
  color: #FFFFFF;
  border: none;
  border-radius: var(--radius-sm);
  padding: 0.8rem 1.25rem;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);
  transition: all var(--transition-fast);
}

.btn-instant-verify:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(16, 185, 129, 0.45);
}

.btn-instant-verify:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.instant-verify-sub {
  font-size: 0.72rem;
  color: var(--color-text-tertiary);
  text-align: center;
  margin-top: -0.35rem;
}

.verification-divider {
  display: flex;
  align-items: center;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  margin: 0.25rem 0;
}

.verification-divider::before,
.verification-divider::after {
  content: '';
  flex: 1;
  border-bottom: var(--border-white-crisp);
}

.verification-divider span {
  padding: 0 0.75rem;
}

.utr-input-box {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.utr-input-label {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--color-text-secondary);
}

.utr-input-group {
  display: flex;
  gap: 0.5rem;
}

.utr-input {
  flex: 1;
  background: var(--color-bg-subtle);
  border: var(--border-white-crisp);
  border-radius: var(--radius-sm);
  padding: 0.6rem 0.85rem;
  font-size: 0.85rem;
  color: var(--color-text-primary);
  outline: none;
  transition: all var(--transition-fast);
}

.utr-input:focus {
  background: #FFFFFF;
  border-color: var(--color-signal-cobalt);
  box-shadow: 0 0 0 3px var(--color-signal-cobalt-subtle);
}

.btn-verify-utr {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  background: var(--color-bg-plate);
  border: var(--border-white-crisp);
  color: var(--color-text-primary);
  border-radius: var(--radius-sm);
  padding: 0 1rem;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: all var(--transition-fast);
}

.btn-verify-utr:hover:not(:disabled) {
  background: var(--color-signal-cobalt-subtle);
  border-color: var(--color-signal-cobalt-border);
  color: var(--color-signal-cobalt);
}

.btn-verify-utr:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.listening-pulse-row {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  font-size: 0.72rem;
  color: var(--color-text-tertiary);
  padding-top: 0.35rem;
  border-top: var(--border-white-crisp);
}

.pulse-beacon {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10B981;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.7);
  animation: pulseTimerAmber 1.6s infinite;
}

/* --- CELEBRATORY TRANSFER COMPLETE HUB --- */
.transfer-complete-hub {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.transfer-complete-header {
  display: flex;
  align-items: flex-start;
  gap: 1.25rem;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
}

.transfer-success-badge {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: #10B981;
  color: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 8px 24px rgba(16, 185, 129, 0.35);
}

.transfer-complete-titles {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.transfer-complete-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #059669;
}

.transfer-complete-title {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--color-text-primary);
  margin: 0;
}

.transfer-complete-desc {
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  line-height: 1.5;
  margin: 0;
}

.transfer-complete-desc strong {
  color: var(--color-text-primary);
}

/* Official Receipt Card */
.official-receipt-card {
  background: #FFFFFF;
  border: var(--border-white-crisp);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-daylight-card);
  overflow: hidden;
}

.receipt-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.35rem;
  background: var(--color-bg-subtle);
  border-bottom: var(--border-white-crisp);
}

.receipt-title-wrap {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.receipt-icon {
  color: #10B981;
}

.receipt-title {
  font-family: var(--font-display);
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
}

.receipt-zero-fee-pill {
  font-size: 0.68rem;
  font-weight: 700;
  color: #059669;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-radius: var(--radius-full);
  padding: 0.2rem 0.65rem;
}

.receipt-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  background: #E5E7EB;
}

@media (max-width: 768px) {
  .receipt-grid {
    grid-template-columns: 1fr;
  }
}

.receipt-cell {
  background: #FFFFFF;
  padding: 1rem 1.35rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.receipt-cell-label {
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-tertiary);
}

.receipt-cell-val {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.receipt-cell-val.highlight {
  color: #059669;
  font-size: 1.15rem;
}

.receipt-cell-sub {
  font-size: 0.72rem;
  color: var(--color-text-secondary);
}

/* Action Toolbar */
.transfer-actions-bar {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

.btn-download-all-primary {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%);
  color: #FFFFFF;
  border: none;
  border-radius: var(--radius-sm);
  padding: 0.85rem 1.6rem;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(37, 99, 235, 0.35);
  transition: all var(--transition-fast);
}

.btn-download-all-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(37, 99, 235, 0.45);
}

/* Email Receipt Section */
.email-receipt-card {
  background: var(--color-bg-subtle);
  border: var(--border-white-crisp);
  border-radius: var(--radius-md);
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.email-receipt-header {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
}

.email-receipt-icon {
  color: var(--color-signal-cobalt);
  display: flex;
  align-items: center;
  justify-content: center;
}

.email-receipt-title {
  font-family: var(--font-display);
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0 0 0.2rem 0;
}

.email-receipt-desc {
  font-size: 0.78rem;
  color: var(--color-text-secondary);
  line-height: 1.45;
  margin: 0;
}

.email-receipt-form {
  display: flex;
  gap: 0.65rem;
}

.email-receipt-input {
  flex: 1;
  background: #FFFFFF;
  border: var(--border-white-crisp);
  border-radius: var(--radius-sm);
  padding: 0.65rem 0.95rem;
  font-size: 0.85rem;
  color: var(--color-text-primary);
  outline: none;
  transition: all var(--transition-fast);
}

.email-receipt-input:focus {
  border-color: var(--color-signal-cobalt);
  box-shadow: 0 0 0 3px var(--color-signal-cobalt-subtle);
}

.btn-send-email-receipt {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  background: var(--color-signal-cobalt);
  color: #FFFFFF;
  border: none;
  border-radius: var(--radius-sm);
  padding: 0 1.25rem;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 2px 8px var(--color-signal-cobalt-glow);
  transition: all var(--transition-fast);
}

.btn-send-email-receipt:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 14px var(--color-signal-cobalt-glow);
}

.email-receipt-success-banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: var(--radius-sm);
  padding: 0.85rem 1rem;
  color: #065F46;
  font-size: 0.82rem;
}

.email-receipt-success-banner p {
  margin: 0.15rem 0 0 0;
  color: #047857;
}

/* Unlocked Downloads Section */
.unlocked-downloads-section {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.unlocked-downloads-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.unlocked-downloads-title {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text-primary);
  margin: 0;
}

.unlocked-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.72rem;
  font-weight: 700;
  color: #059669;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.25);
  padding: 0.25rem 0.75rem;
  border-radius: var(--radius-full);
}

.unlocked-photos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.25rem;
}

.unlocked-photo-card {
  background: #FFFFFF;
  border: var(--border-white-crisp);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-daylight-card);
  display: flex;
  flex-direction: column;
  transition: transform var(--transition-fast);
}

.unlocked-photo-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08);
}

.unlocked-img-wrap {
  position: relative;
  aspect-ratio: 4 / 3;
  background: #F1F5F9;
  overflow: hidden;
}

.unlocked-img-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.unlocked-seal {
  position: absolute;
  top: 10px;
  right: 10px;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  background: rgba(16, 185, 129, 0.95);
  color: #FFFFFF;
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-full);
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.unlocked-photo-info {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.unlocked-photo-title {
  font-size: 0.88rem;
  color: var(--color-text-primary);
  font-weight: 700;
}

.unlocked-photo-tag {
  font-size: 0.72rem;
  color: var(--color-text-secondary);
}

.unlocked-btn-group {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.btn-download-highres {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  background: #10B981;
  color: #FFFFFF;
  text-decoration: none;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.55rem 0.85rem;
  border-radius: var(--radius-xs);
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.3);
  transition: all var(--transition-fast);
}

.btn-download-highres:hover {
  background: #059669;
  transform: translateY(-1px);
}

.btn-inspect-photo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-subtle);
  border: var(--border-white-crisp);
  color: var(--color-text-secondary);
  padding: 0 0.75rem;
  border-radius: var(--radius-xs);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-inspect-photo:hover {
  background: #FFFFFF;
  color: var(--color-signal-cobalt);
  border-color: var(--color-signal-cobalt-border);
}

/* --- ARCHITECTURE & DECISIONS MODAL --- */
.architecture-modal-content {
  background: var(--glass-surface-modal);
  backdrop-filter: blur(var(--glass-blur-heavy));
  -webkit-backdrop-filter: blur(var(--glass-blur-heavy));
  border: var(--border-white-crisp);
  border-radius: var(--radius-xl);
  width: 100%;
  max-width: 960px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 2.25rem;
  box-shadow: var(--shadow-daylight-modal);
}

.arch-body {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.arch-executive-banner {
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%);
  border: 1px solid rgba(37, 99, 235, 0.25);
  border-radius: var(--radius-lg);
  padding: 1.35rem 1.6rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.arch-banner-title {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--color-signal-cobalt);
}

.arch-banner-text {
  font-size: 0.85rem;
  color: var(--color-text-secondary);
  line-height: 1.55;
  margin: 0;
}

.arch-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.35rem;
}

@media (max-width: 768px) {
  .arch-grid {
    grid-template-columns: 1fr;
  }
}

.arch-card {
  background: #FFFFFF;
  border: var(--border-white-crisp);
  border-radius: var(--radius-md);
  padding: 1.35rem;
  box-shadow: var(--shadow-daylight-card);
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.arch-card-badge {
  align-self: flex-start;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-signal-cobalt);
  background: var(--color-signal-cobalt-subtle);
  border: 1px solid var(--color-signal-cobalt-border);
  border-radius: var(--radius-full);
  padding: 0.2rem 0.65rem;
}

.arch-card-title {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 800;
  color: var(--color-text-primary);
  margin: 0;
}

.arch-card-desc {
  font-size: 0.8rem;
  color: var(--color-text-secondary);
  line-height: 1.5;
  margin: 0;
}

.arch-card-desc code {
  background: var(--color-bg-subtle);
  padding: 0.15rem 0.35rem;
  border-radius: 3px;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--color-signal-cobalt);
}

.arch-card-list {
  margin: 0;
  padding-left: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  font-size: 0.78rem;
  color: var(--color-text-secondary);
  line-height: 1.45;
}

.arch-card-list li strong {
  color: var(--color-text-primary);
}

.arch-card-list code {
  background: var(--color-bg-subtle);
  padding: 0.1rem 0.3rem;
  border-radius: 3px;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--color-signal-cobalt);
}

.arch-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 1rem;
  border-top: var(--border-white-crisp);
}
`;

fs.writeFileSync(cssPath, css + '\n' + newStyles, 'utf8');
console.log('App.css appended with enhanced verification & architecture styles!');
