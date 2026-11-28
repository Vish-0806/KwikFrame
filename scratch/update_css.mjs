import fs from 'fs';
import path from 'path';

const cssPath = path.resolve('src/client/App.css');
const content = fs.readFileSync(cssPath, 'utf8');

// Find start of Tab 1 section
const startMarker = '/* =========================================================================\r\n   2. TAB 1: ASYMMETRIC SPLIT DESKTOP LAYOUT';
const startMarkerLF = '/* =========================================================================\n   2. TAB 1: ASYMMETRIC SPLIT DESKTOP LAYOUT';

let startIndex = content.indexOf(startMarker);
if (startIndex === -1) {
  startIndex = content.indexOf(startMarkerLF);
}
if (startIndex === -1) {
  console.error('Could not find start marker!');
  process.exit(1);
}

// Find end marker (start of section 7)
const endMarker = '/* =========================================================================\r\n   7. DIRECT UPI 5-MINUTE CHECKOUT MODAL';
const endMarkerLF = '/* =========================================================================\n   7. DIRECT UPI 5-MINUTE CHECKOUT MODAL';

let endIndex = content.indexOf(endMarker);
if (endIndex === -1) {
  endIndex = content.indexOf(endMarkerLF);
}
if (endIndex === -1) {
  console.error('Could not find end marker!');
  process.exit(1);
}

const newMiddle = `/* =========================================================================
   2. GALLERY MAIN VIEW & EDITORIAL HERO SECTION
   ========================================================================= */

.gallery-main-view {
  max-width: 1360px;
  margin: 0 auto;
  padding: 0 2rem 10rem;
}

.editorial-hero-section {
  padding: 3.5rem 0 2.5rem;
  text-align: center;
  max-width: 960px;
  margin: 0 auto;
}

.hero-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.35rem 0.9rem;
  background: var(--color-signal-cobalt-subtle);
  border: 1px solid var(--color-signal-cobalt-border);
  color: var(--color-signal-cobalt);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  border-radius: 9999px;
  margin-bottom: 1.25rem;
}

.hero-eyebrow .eyebrow-icon {
  color: var(--color-signal-cobalt);
}

.hero-title {
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 5vw, 3.6rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.03em;
  color: var(--color-text-primary);
  margin-bottom: 1.25rem;
}

.hero-title-accent {
  color: var(--color-signal-cobalt);
  font-style: italic;
}

.hero-description {
  font-size: 1.05rem;
  line-height: 1.6;
  color: var(--color-text-secondary);
  max-width: 700px;
  margin: 0 auto 2.5rem;
}

/* 3 Value Pillars Grid */
.hero-pillars-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.25rem;
  text-align: left;
  width: 100%;
}

.pillar-card {
  background: #FFFFFF;
  border: var(--border-white-crisp);
  border-radius: var(--radius-lg);
  padding: 1.35rem;
  box-shadow: var(--shadow-daylight-card);
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  transition: all var(--transition-normal);
}

.pillar-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-daylight-card-hover);
  border-color: #CBD5E1;
}

.pillar-icon-wrap {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.pillar-icon-wrap.zap {
  background: var(--color-signal-cobalt-subtle);
  color: var(--color-signal-cobalt);
}

.pillar-icon-wrap.clock {
  background: var(--color-editorial-amber-subtle);
  color: var(--color-editorial-amber);
}

.pillar-icon-wrap.shield {
  background: var(--color-status-success-subtle);
  color: var(--color-status-success);
}

.pillar-title {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 0.25rem;
}

.pillar-text {
  font-size: 0.78rem;
  line-height: 1.45;
  color: var(--color-text-tertiary);
}

/* =========================================================================
   3. EXHIBITION ROOMS SWITCHER SECTION
   ========================================================================= */

.exhibition-rooms-section {
  margin-top: 1rem;
  margin-bottom: 2.75rem;
}

.section-title-bar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 1.25rem;
}

.section-kicker {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--color-editorial-amber);
  letter-spacing: 0.08em;
  display: block;
  margin-bottom: 0.25rem;
}

.section-heading {
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--color-text-primary);
  letter-spacing: -0.02em;
}

.event-count-badge {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.3rem 0.75rem;
  background: var(--color-bg-well);
  border: var(--border-white-crisp);
  border-radius: 9999px;
  color: var(--color-text-secondary);
}

.exhibition-cards-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
}

.exhibition-card {
  background: #FFFFFF;
  border: 1.5px solid #E5E7EB;
  border-radius: var(--radius-xl);
  padding: 1.5rem;
  cursor: pointer;
  transition: all var(--transition-normal);
  box-shadow: var(--shadow-daylight-card);
  position: relative;
  overflow: hidden;
}

.exhibition-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-daylight-card-hover);
  border-color: #CBD5E1;
}

.exhibition-card.active {
  border-color: var(--color-signal-cobalt);
  box-shadow: 
    0 12px 36px -4px rgba(29, 78, 216, 0.12),
    inset 0 1px 0 #FFFFFF;
  background: linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%);
}

.exhibition-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.85rem;
}

.exhibition-type-pill {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  background: var(--color-bg-well);
  color: var(--color-text-secondary);
  letter-spacing: 0.04em;
}

.active-badge {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-status-success);
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: var(--color-status-success-subtle);
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  border: 1px solid var(--color-status-success-border);
}

.switch-prompt {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-signal-cobalt);
}

.exhibition-title {
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 1rem;
}

.exhibition-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
  padding: 0.85rem;
  background: var(--color-bg-well);
  border-radius: var(--radius-md);
  margin-bottom: 1.25rem;
}

.meta-item {
  display: flex;
  flex-direction: column;
}

.meta-label {
  font-size: 0.68rem;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--color-text-tertiary);
  letter-spacing: 0.05em;
  margin-bottom: 0.15rem;
}

.meta-val {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.meta-val.price {
  font-family: var(--font-mono);
  color: var(--color-signal-cobalt);
  font-size: 0.95rem;
}

.meta-sub {
  font-size: 0.72rem;
  color: var(--color-text-muted);
}

.exhibition-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.exhibition-upi-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  color: var(--color-text-secondary);
}

.exhibition-upi-pill .upi-icon {
  color: var(--color-signal-cobalt);
}

.photo-count-pill {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--color-text-tertiary);
  background: var(--color-bg-well);
  padding: 0.2rem 0.55rem;
  border-radius: 9999px;
}

/* =========================================================================
   4. ACTIVE EVENT CONTEXT & DISCOVERY DOCK
   ========================================================================= */

.gallery-curation-section {
  margin-bottom: 3rem;
}

.active-event-strip {
  background: #FFFFFF;
  border: var(--border-white-crisp);
  border-radius: var(--radius-lg);
  padding: 1.15rem 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: var(--shadow-daylight-card);
  margin-bottom: 1.25rem;
  flex-wrap: wrap;
  gap: 1rem;
}

.active-event-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.live-camera-pulse {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: var(--color-signal-cobalt-subtle);
  color: var(--color-signal-cobalt);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(29, 78, 216, 0.12);
}

.active-event-label-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.15rem;
}

.active-pill {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 700;
  color: var(--color-signal-cobalt);
  letter-spacing: 0.06em;
}

.active-type {
  font-size: 0.72rem;
  color: var(--color-text-tertiary);
}

.active-event-name {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.active-event-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.upi-copy-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.85rem;
  background: var(--color-bg-well);
  border: var(--border-white-crisp);
  border-radius: 9999px;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.upi-copy-chip:hover {
  background: #FFFFFF;
  border-color: #CBD5E1;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.upi-copy-chip svg {
  color: var(--color-signal-cobalt);
}

.copy-action-text {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--color-signal-cobalt);
  background: var(--color-signal-cobalt-subtle);
  padding: 0.15rem 0.5rem;
  border-radius: 9999px;
}

.price-tag-chip {
  display: inline-flex;
  align-items: baseline;
  gap: 0.35rem;
  padding: 0.45rem 0.85rem;
  background: #FFFFFF;
  border: 1px solid var(--border-white-crisp);
  border-radius: 9999px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.price-label {
  font-size: 0.72rem;
  color: var(--color-text-tertiary);
}

.price-val {
  font-family: var(--font-mono);
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--color-status-success);
}

.price-unit {
  font-size: 0.72rem;
  color: var(--color-text-muted);
}

/* Discovery Toolbar Dock */
.discovery-toolbar-dock {
  background: var(--glass-surface-white);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: var(--border-white-crisp);
  border-radius: var(--radius-lg);
  padding: 1rem 1.25rem;
  box-shadow: var(--shadow-daylight-card);
  margin-bottom: 1.75rem;
}

.toolbar-search-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.search-field-wrap {
  flex: 1;
  min-width: 260px;
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 0.9rem;
  color: var(--color-text-tertiary);
  pointer-events: none;
}

.search-field {
  width: 100%;
  padding: 0.65rem 2.4rem 0.65rem 2.5rem;
  border: var(--border-white-crisp);
  border-radius: var(--radius-md);
  background: var(--color-bg-well);
  font-family: inherit;
  font-size: 0.88rem;
  color: var(--color-text-primary);
  transition: all var(--transition-fast);
  box-shadow: var(--shadow-daylight-well);
}

.search-field:focus {
  background: #FFFFFF;
  border-color: var(--color-signal-cobalt);
  box-shadow: 0 0 0 3px var(--color-signal-cobalt-subtle);
  outline: none;
}

.search-clear-action {
  position: absolute;
  right: 0.75rem;
  background: none;
  border: none;
  color: var(--color-text-tertiary);
  cursor: pointer;
  padding: 0.2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
}

.view-filter-pills {
  display: flex;
  gap: 0.35rem;
  background: var(--color-bg-well);
  padding: 0.25rem;
  border-radius: var(--radius-md);
  border: var(--border-white-hairline);
  box-shadow: var(--shadow-daylight-well);
}

.filter-pill {
  padding: 0.45rem 0.85rem;
  font-size: 0.78rem;
  font-weight: 600;
  border-radius: var(--radius-sm);
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.filter-pill.active {
  background: #FFFFFF;
  color: var(--color-text-primary);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.btn-action {
  padding: 0.5rem 0.95rem;
  font-size: 0.8rem;
  font-weight: 600;
  border-radius: var(--radius-md);
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-action.select-all {
  background: var(--color-signal-cobalt-subtle);
  color: var(--color-signal-cobalt);
  border: 1px solid var(--color-signal-cobalt-border);
}

.btn-action.select-all:hover {
  background: rgba(29, 78, 216, 0.14);
}

.btn-action.clear {
  background: var(--color-bg-well);
  color: var(--color-text-secondary);
  border: var(--border-white-crisp);
}

.btn-action.clear:hover {
  background: #FFFFFF;
}

.quick-bib-strip {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.85rem;
  padding-top: 0.75rem;
  border-top: var(--border-white-hairline);
  overflow-x: auto;
}

.quick-bib-label {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--color-text-tertiary);
  letter-spacing: 0.06em;
  white-space: nowrap;
}

.quick-bib-chips {
  display: flex;
  gap: 0.45rem;
  align-items: center;
}

.quick-bib-chip {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.25rem 0.65rem;
  border-radius: 9999px;
  background: var(--color-bg-well);
  border: var(--border-white-crisp);
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all var(--transition-fast);
  white-space: nowrap;
}

.quick-bib-chip:hover {
  background: #FFFFFF;
  border-color: #CBD5E1;
}

.quick-bib-chip.active {
  background: var(--color-signal-cobalt);
  color: #FFFFFF;
  border-color: var(--color-signal-cobalt);
}

/* =========================================================================
   5. PHOTO CONTACT-SHEET GRID (3-Column Spacious Presentation)
   ========================================================================= */

.photo-contact-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
  margin-bottom: 2rem;
}

@media (max-width: 1024px) {
  .photo-contact-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .photo-contact-grid {
    grid-template-columns: 1fr;
  }
}

.photo-card {
  background: #FFFFFF;
  border-radius: var(--radius-xl);
  overflow: hidden;
  border: 1.5px solid #E5E7EB;
  box-shadow: var(--shadow-daylight-card);
  transition: all var(--transition-normal);
  cursor: pointer;
  user-select: none;
}

.photo-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-daylight-card-hover);
  border-color: #CBD5E1;
}

.photo-card.selected {
  border-color: var(--color-signal-cobalt);
  box-shadow: 
    0 0 0 2px var(--color-signal-cobalt),
    0 16px 40px -6px rgba(29, 78, 216, 0.18);
}

.photo-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 11;
  background: #0F172A;
  overflow: hidden;
}

.photo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
  display: block;
}

.photo-card:hover .photo-img {
  transform: scale(1.025);
}

/* Photo Top HUD Controls */
.photo-hud-top {
  position: absolute;
  top: 0.85rem;
  left: 0.85rem;
  right: 0.85rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 5;
}

.watermark-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.6rem;
  border-radius: 9999px;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  background: rgba(0, 0, 0, 0.6);
  color: #FFFFFF;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.jewel-checkbox {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1.5px solid rgba(0, 0, 0, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-fast);
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.jewel-checkbox:hover {
  transform: scale(1.08);
}

.jewel-checkbox.checked {
  background: var(--color-signal-cobalt);
  border-color: var(--color-signal-cobalt);
  color: #FFFFFF;
  box-shadow: 0 4px 14px rgba(29, 78, 216, 0.4);
}

/* Hover Overlay for Lightbox Preview */
.photo-hover-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.25);
  opacity: 0;
  transition: opacity 0.2s ease;
  z-index: 4;
}

.photo-card:hover .photo-hover-overlay {
  opacity: 1;
}

.btn-lightbox-preview {
  padding: 0.5rem 1rem;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.95);
  color: var(--color-text-primary);
  font-size: 0.8rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-lightbox-preview:hover {
  background: #FFFFFF;
  transform: scale(1.04);
}

/* Bottom Frosted Title Ribbon */
.photo-ribbon-bottom {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 0.85rem 1rem;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.4) 70%, transparent 100%);
  color: #FFFFFF;
  z-index: 5;
}

.photo-title {
  font-size: 0.92rem;
  font-weight: 600;
  color: #FFFFFF;
  margin-bottom: 0.25rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.photo-badge-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.photo-bib-tag {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  padding: 0.15rem 0.5rem;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.2);
  color: #FFFFFF;
}

.photo-price-tag {
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-weight: 700;
  color: #34D399;
}

/* Empty Gallery State */
.gallery-empty-state {
  text-align: center;
  padding: 4rem 2rem;
  background: #FFFFFF;
  border-radius: var(--radius-xl);
  border: var(--border-white-crisp);
  box-shadow: var(--shadow-daylight-card);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  max-width: 500px;
  margin: 2rem auto;
}

.gallery-empty-state .empty-icon {
  color: var(--color-text-muted);
}

.gallery-empty-state .empty-title {
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.gallery-empty-state .empty-text {
  font-size: 0.88rem;
  color: var(--color-text-secondary);
  line-height: 1.5;
}

/* =========================================================================
   6. FLOATING SMART CART & IDLE PROMPTS
   ========================================================================= */

.floating-smart-cart {
  position: fixed;
  bottom: 2rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 90;
  width: min(860px, calc(100% - 2.5rem));
  animation: slide-up 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes slide-up {
  from {
    opacity: 0;
    transform: translate(-50%, 20px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

.smart-cart-inner {
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1.5px solid rgba(0, 0, 0, 0.08);
  border-radius: 9999px;
  padding: 0.75rem 1rem 0.75rem 1.35rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  box-shadow: 
    0 24px 64px -12px rgba(15, 23, 42, 0.2),
    0 4px 16px rgba(0, 0, 0, 0.06),
    inset 0 1px 0 #FFFFFF;
}

.cart-avatar-stack {
  display: flex;
  align-items: center;
}

.cart-avatar-img {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  object-fit: cover;
  border: 2.5px solid #FFFFFF;
  margin-right: -12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

.cart-avatar-more {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: var(--color-bg-well);
  color: var(--color-text-secondary);
  border: 2.5px solid #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

.cart-summary-col {
  flex: 1;
}

.cart-main-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.cart-count-badge {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--color-text-primary);
}

.cart-sep {
  color: var(--color-text-muted);
}

.cart-price-total {
  font-family: var(--font-mono);
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--color-signal-cobalt);
}

.cart-sub-text {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  color: var(--color-text-tertiary);
}

.cart-zap {
  color: var(--color-editorial-amber);
}

.cart-error-inline {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  color: var(--color-status-danger);
  margin-top: 0.2rem;
}

.btn-smart-checkout {
  position: relative;
  overflow: hidden;
  padding: 0.85rem 1.65rem;
  border-radius: 9999px;
  background: linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%);
  color: #FFFFFF;
  font-weight: 700;
  font-size: 0.92rem;
  border: none;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  box-shadow: 
    0 8px 24px -4px rgba(29, 78, 216, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-smart-checkout:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 28px -4px rgba(29, 78, 216, 0.5);
}

.btn-smart-checkout:active {
  transform: translateY(1.5px);
}

.btn-smart-checkout:disabled {
  opacity: 0.65;
  cursor: not-allowed;
  transform: none;
}

.floating-idle-prompt {
  position: fixed;
  bottom: 2rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 80;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 9999px;
  padding: 0.55rem 1.35rem;
  font-size: 0.8rem;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
  user-select: none;
}

.prompt-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-signal-cobalt);
}

.floating-resume-pill {
  position: fixed;
  bottom: 6.5rem;
  right: 2rem;
  z-index: 85;
  background: #FFFFFF;
  border: 1.5px solid var(--color-editorial-amber);
  border-radius: 9999px;
  padding: 0.65rem 1.25rem;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--color-editorial-amber);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  box-shadow: 0 12px 30px rgba(180, 83, 9, 0.2);
  transition: all var(--transition-fast);
}

.floating-resume-pill:hover {
  transform: translateY(-2px);
  box-shadow: 0 16px 36px rgba(180, 83, 9, 0.25);
}

/* =========================================================================
   7. "HOW DIRECT UPI UNLOCKING WORKS" SECTION
   ========================================================================= */

.how-it-works-section {
  padding: 4.5rem 0 3.5rem;
  border-top: var(--border-white-crisp);
  margin-top: 2rem;
}

.how-it-works-header {
  text-align: center;
  max-width: 650px;
  margin: 0 auto 3.5rem;
}

.section-subtext {
  font-size: 0.95rem;
  color: var(--color-text-tertiary);
  margin-top: 0.5rem;
}

.how-steps-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
}

@media (max-width: 860px) {
  .how-steps-grid {
    grid-template-columns: 1fr;
  }
}

.step-card {
  background: #FFFFFF;
  border: var(--border-white-crisp);
  border-radius: var(--radius-xl);
  padding: 2.25rem 1.75rem;
  position: relative;
  box-shadow: var(--shadow-daylight-card);
  transition: all var(--transition-normal);
}

.step-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-daylight-card-hover);
  border-color: #CBD5E1;
}

.step-number {
  font-family: var(--font-mono);
  font-size: 2.5rem;
  font-weight: 800;
  color: rgba(29, 78, 216, 0.08);
  position: absolute;
  top: 1.25rem;
  right: 1.5rem;
}

.step-icon-wrap {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: var(--color-signal-cobalt-subtle);
  color: var(--color-signal-cobalt);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.5rem;
  box-shadow: 0 4px 12px rgba(29, 78, 216, 0.1);
}

.step-title {
  font-family: var(--font-sans);
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 0.5rem;
}

.step-desc {
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--color-text-secondary);
}

`;

// Footer styles to append to the end of the file
const footerStyles = `
/* =========================================================================
   12. GLOBAL PROFESSIONAL SITE FOOTER
   ========================================================================= */

.global-site-footer {
  background: #FFFFFF;
  border-top: var(--border-white-crisp);
  padding: 4.5rem 0 2.5rem;
  margin-top: 5rem;
  width: 100%;
}

.footer-inner {
  max-width: 1360px;
  margin: 0 auto;
  padding: 0 2rem;
}

.footer-grid {
  display: grid;
  grid-template-columns: 2fr 1.2fr 1fr 1.4fr;
  gap: 3rem;
  margin-bottom: 3.5rem;
}

@media (max-width: 1024px) {
  .footer-grid {
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
  }
}

@media (max-width: 640px) {
  .footer-grid {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
}

.footer-brand-row {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 0.85rem;
}

.footer-logo-mark {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--color-signal-cobalt);
  color: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
}

.footer-brand-title {
  font-family: var(--font-sans);
  font-weight: 800;
  font-size: 1.15rem;
  color: var(--color-text-primary);
  letter-spacing: -0.02em;
}

.footer-brand-desc {
  font-size: 0.82rem;
  line-height: 1.6;
  color: var(--color-text-tertiary);
  margin-bottom: 1.25rem;
  max-width: 340px;
}

.footer-trust-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.35rem 0.75rem;
  background: var(--color-bg-well);
  border: var(--border-white-crisp);
  border-radius: var(--radius-sm);
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--color-text-secondary);
}

.footer-trust-tag svg {
  color: var(--color-status-success);
}

.footer-col-title {
  font-family: var(--font-sans);
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-primary);
  margin-bottom: 1.15rem;
}

.footer-links-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.footer-links-list li span {
  font-size: 0.82rem;
  color: var(--color-text-tertiary);
  line-height: 1.4;
}

.footer-links-list.interactive button {
  background: none;
  border: none;
  padding: 0;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--color-text-secondary);
  cursor: pointer;
  text-align: left;
  transition: color var(--transition-fast);
}

.footer-links-list.interactive button:hover {
  color: var(--color-signal-cobalt);
}

.footer-telemetry-box {
  background: var(--color-bg-well);
  border: var(--border-white-crisp);
  border-radius: var(--radius-md);
  padding: 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  box-shadow: var(--shadow-daylight-well);
}

.telemetry-status-row {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.78rem;
  color: var(--color-text-secondary);
  padding-bottom: 0.45rem;
  border-bottom: var(--border-white-hairline);
}

.status-val.success {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 800;
  color: var(--color-status-success);
  margin-left: auto;
}

.telemetry-detail {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
  color: var(--color-text-tertiary);
}

.telemetry-detail .mono {
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--color-text-primary);
}

.footer-bottom-bar {
  border-top: var(--border-white-hairline);
  padding-top: 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  color: var(--color-text-muted);
  flex-wrap: wrap;
  gap: 1rem;
}

.footer-copyright {
  color: var(--color-text-tertiary);
}

.footer-bottom-links span {
  font-family: var(--font-mono);
  font-size: 0.72rem;
}
`;

const updatedContent = content.substring(0, startIndex) + newMiddle + content.substring(endIndex) + footerStyles;
fs.writeFileSync(cssPath, updatedContent, 'utf8');
console.log('App.css successfully updated! Total length:', updatedContent.length);
