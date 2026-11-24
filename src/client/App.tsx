import { useState, useEffect } from 'react';
import { HealthResponse } from '../shared/types';
import { formatPaiseToInr, formatEpochMs, PAYMENT_WINDOW_MS, formatCountdown } from '../shared/units';
import './App.css';

interface SamplePhotoItem {
  id: string;
  title: string;
  tag: string;
  previewUrl: string;
  highresUrl: string;
}

const ROHAN_PHOTOS: SamplePhotoItem[] = [
  { id: 'photo_garba_01', title: 'Grand Aarti Circle', tag: 'CIRC-01', previewUrl: '/sample-photos/garba_01_preview.svg', highresUrl: '/sample-photos/garba_01_highres.svg' },
  { id: 'photo_garba_02', title: 'Dandiya Raas Duo', tag: 'DANDIYA-12', previewUrl: '/sample-photos/garba_02_preview.svg', highresUrl: '/sample-photos/garba_02_highres.svg' },
  { id: 'photo_garba_03', title: 'Synchronized Sticks Action', tag: 'DANDIYA-15', previewUrl: '/sample-photos/garba_03_preview.svg', highresUrl: '/sample-photos/garba_03_highres.svg' },
  { id: 'photo_garba_04', title: 'Live Dhol & Stage Percussion', tag: 'STAGE-03', previewUrl: '/sample-photos/garba_04_preview.svg', highresUrl: '/sample-photos/garba_04_highres.svg' },
  { id: 'photo_garba_05', title: 'Festival Arena Aerial Swirl', tag: 'CROWD-08', previewUrl: '/sample-photos/garba_05_preview.svg', highresUrl: '/sample-photos/garba_05_highres.svg' },
  { id: 'photo_garba_06', title: 'Traditional Chaniya Choli Twirl', tag: 'TWIRL-22', previewUrl: '/sample-photos/garba_06_preview.svg', highresUrl: '/sample-photos/garba_06_highres.svg' },
];

const ANANYA_PHOTOS: SamplePhotoItem[] = [
  { id: 'photo_marathon_01', title: 'Cubbon Park Dawn Stride', tag: 'BIB-1042', previewUrl: '/sample-photos/marathon_01_preview.svg', highresUrl: '/sample-photos/marathon_01_highres.svg' },
  { id: 'photo_marathon_02', title: 'MG Road Lead Pack Breakaway', tag: 'BIB-2189', previewUrl: '/sample-photos/marathon_02_preview.svg', highresUrl: '/sample-photos/marathon_02_highres.svg' },
  { id: 'photo_marathon_03', title: 'Hydration Station Quick Splash', tag: 'BIB-1042', previewUrl: '/sample-photos/marathon_03_preview.svg', highresUrl: '/sample-photos/marathon_03_highres.svg' },
  { id: 'photo_marathon_04', title: 'Vidhana Soudha Majestic Flyby', tag: 'BIB-3301', previewUrl: '/sample-photos/marathon_04_preview.svg', highresUrl: '/sample-photos/marathon_04_highres.svg' },
  { id: 'photo_marathon_05', title: 'Finish Line Ribbon Breakthrough', tag: 'FINISH-LINE', previewUrl: '/sample-photos/marathon_05_preview.svg', highresUrl: '/sample-photos/marathon_05_highres.svg' },
  { id: 'photo_marathon_06', title: 'Elite Top 3 Champions Podium', tag: 'PODIUM-TOP3', previewUrl: '/sample-photos/marathon_06_preview.svg', highresUrl: '/sample-photos/marathon_06_highres.svg' },
];

export default function App() {
  const [healthData, setHealthData] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [showJsonModal, setShowJsonModal] = useState(false);
  const [activePhoto, setActivePhoto] = useState<SamplePhotoItem | null>(null);
  const [viewMode, setViewMode] = useState<'preview' | 'highres'>('preview');

  const fetchHealth = async () => {
    setLoading(true);
    setError(null);
    const start = performance.now();
    try {
      const res = await fetch('/api/health');
      const duration = Math.round(performance.now() - start);
      setLatencyMs(duration);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      const data: HealthResponse = await res.json();
      setHealthData(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="brand-wrapper">
          <div className="brand-logo">⚡</div>
          <div>
            <h1 className="brand-title">KwikFrame</h1>
            <p className="brand-subtitle">Celebrare Zero-Gateway Direct UPI Photo Unlocking Engine</p>
          </div>
        </div>
        <div className="badge-phase">
          <span>●</span> Phase 1: Foundation & D1 Schema Live
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-card">
        <h2 className="hero-title">
          Direct UPI Instant Payments <br />
          <span className="hero-highlight">Bank-Email-Verified Photo Unlocks</span>
        </h2>
        <p className="hero-description">
          KwikFrame eliminates payment gateway aggregators and transaction fees (0% cut to gateways).
          Event guests pay the photographer&apos;s personal UPI ID directly within a strict 5-minute window.
          Incoming bank alert emails routed through Cloudflare Workers are verified atomically against D1
          records before immediately unlocking only the paid high-resolution photos.
        </p>
        <div className="feature-chips">
          <div className="chip">⏱️ Strict 5-Min Payment Window ({formatCountdown(PAYMENT_WINDOW_MS)})</div>
          <div className="chip">💰 Direct UPI (0% Gateway Deduction)</div>
          <div className="chip">✉️ Bank Email UTR Match</div>
          <div className="chip">🔒 Cloudflare D1 Idempotent Ledger</div>
          <div className="chip">📐 Unit Standards: Epoch ms & Integer Paise</div>
        </div>
      </section>

      {/* Health Status Bar */}
      <section className="status-bar">
        <div className="status-indicator">
          <div className={`status-dot ${error ? 'error' : ''}`} />
          <div>
            <div className="status-label">
              {loading ? 'Querying Cloudflare D1...' : error ? 'Database Connection Error' : 'D1 Database Online & Synced'}
            </div>
            <div className="status-sub">
              {healthData ? (
                <>
                  Service: <strong>{healthData.service}</strong> • Ping: <strong>{latencyMs}ms</strong> • Checked: {formatEpochMs(healthData.timestamp)}
                </>
              ) : error ? (
                <span style={{ color: '#F87171' }}>{error}</span>
              ) : (
                'Connecting to worker endpoint...'
              )}
            </div>
          </div>
        </div>
        <div className="status-actions">
          <button className="btn-secondary" onClick={() => setShowJsonModal(true)} disabled={!healthData}>
            Raw Health JSON
          </button>
          <button className="btn-primary" onClick={fetchHealth} disabled={loading}>
            {loading ? 'Refreshing...' : '↻ Refresh Status'}
          </button>
        </div>
      </section>

      {/* Metrics Grid */}
      <section className="section-title-wrap">
        <h3 className="section-title">
          <span>📊</span> Live D1 Entity Counts
        </h3>
        <span style={{ fontSize: '0.85rem', color: '#94A3B8' }}>Queried live from SQLite / Cloudflare D1</span>
      </section>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-title">Photographers</span>
            <div className="metric-icon">📸</div>
          </div>
          <div className="metric-count">{healthData ? healthData.counts.photographers : '—'}</div>
          <span style={{ fontSize: '0.75rem', color: '#10B981' }}>✓ Seeded (Rohan & Ananya)</span>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-title">Events</span>
            <div className="metric-icon">🎉</div>
          </div>
          <div className="metric-count">{healthData ? healthData.counts.events : '—'}</div>
          <span style={{ fontSize: '0.75rem', color: '#10B981' }}>✓ Seeded (Garba & 10K)</span>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-title">Photos</span>
            <div className="metric-icon">🖼️</div>
          </div>
          <div className="metric-count">{healthData ? healthData.counts.photos : '—'}</div>
          <span style={{ fontSize: '0.75rem', color: '#10B981' }}>✓ 12 Sample Assets Mounted</span>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-title">Payment Requests</span>
            <div className="metric-icon">🧾</div>
          </div>
          <div className="metric-count">{healthData ? healthData.counts.paymentRequests : '—'}</div>
          <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Ready for Phase 2 Checkouts</span>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-title">Processed Txns</span>
            <div className="metric-icon">💳</div>
          </div>
          <div className="metric-count">{healthData ? healthData.counts.processedTransactions : '—'}</div>
          <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Idempotent UTR Ledger</span>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span className="metric-title">Email Audit Logs</span>
            <div className="metric-icon">📬</div>
          </div>
          <div className="metric-count">{healthData ? healthData.counts.emailAuditLogs : '—'}</div>
          <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>DKIM/SPF Security Log</span>
        </div>
      </div>

      {/* Seeded Data Showcase */}
      <section className="section-title-wrap">
        <h3 className="section-title">
          <span>🎯</span> Seeded Photographers & Verified Events
        </h3>
        <span style={{ fontSize: '0.85rem', color: '#94A3B8' }}>Click any thumbnail to preview watermarked vs unlocked asset</span>
      </section>

      <div className="showcase-grid">
        {/* Photographer 1: Rohan */}
        <div className="photographer-card">
          <div className="photographer-top">
            <div>
              <h4 className="studio-title">Rohan Garba Frames</h4>
              <p className="photographer-name">Rohan Kulkarni (ID: photographer_rohan_01)</p>
            </div>
            <span className="event-badge garba">Cultural Dance</span>
          </div>

          <div className="specs-list">
            <div className="spec-item">
              <span className="spec-key">Event Title:</span>
              <span className="spec-val">Navratri Garba Night 1</span>
            </div>
            <div className="spec-item">
              <span className="spec-key">Direct UPI ID:</span>
              <span className="spec-val">rohan.garba@okhdfcbank</span>
            </div>
            <div className="spec-item">
              <span className="spec-key">Cloudflare Forward Email:</span>
              <span className="spec-val">p1-rohan@pay.kwikframe.example</span>
            </div>
            <div className="spec-item">
              <span className="spec-key">Allowed Bank Senders:</span>
              <span className="spec-val">alerts@hdfcbank.com, instalerts@hdfcbank.net</span>
            </div>
            <div className="spec-item">
              <span className="spec-key">Photo Price:</span>
              <span className="spec-val price">{formatPaiseToInr(15000)} (15,000 paise)</span>
            </div>
          </div>

          <h5 style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: '#CBD5E1' }}>Event Photos (6 Seeded Assets):</h5>
          <div className="photo-preview-carousel">
            {ROHAN_PHOTOS.map((photo) => (
              <div key={photo.id} className="photo-thumb-card" onClick={() => { setActivePhoto(photo); setViewMode('preview'); }}>
                <img src={photo.previewUrl} alt={photo.title} className="photo-thumb-img" />
                <span className="photo-thumb-bib">{photo.tag}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Photographer 2: Ananya */}
        <div className="photographer-card">
          <div className="photographer-top">
            <div>
              <h4 className="studio-title">Ananya RacePix</h4>
              <p className="photographer-name">Ananya Menon (ID: photographer_ananya_02)</p>
            </div>
            <span className="event-badge marathon">Marathon & Sports</span>
          </div>

          <div className="specs-list">
            <div className="spec-item">
              <span className="spec-key">Event Title:</span>
              <span className="spec-val">Bengaluru 10K Marathon</span>
            </div>
            <div className="spec-item">
              <span className="spec-key">Direct UPI ID:</span>
              <span className="spec-val">ananya.racepix@okicici</span>
            </div>
            <div className="spec-item">
              <span className="spec-key">Cloudflare Forward Email:</span>
              <span className="spec-val">p2-ananya@pay.kwikframe.example</span>
            </div>
            <div className="spec-item">
              <span className="spec-key">Allowed Bank Senders:</span>
              <span className="spec-val">alerts@icicibank.com, credit_alerts@icici.com</span>
            </div>
            <div className="spec-item">
              <span className="spec-key">Photo Price:</span>
              <span className="spec-val price">{formatPaiseToInr(20000)} (20,000 paise)</span>
            </div>
          </div>

          <h5 style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: '#CBD5E1' }}>Event Photos (6 Seeded Assets):</h5>
          <div className="photo-preview-carousel">
            {ANANYA_PHOTOS.map((photo) => (
              <div key={photo.id} className="photo-thumb-card" onClick={() => { setActivePhoto(photo); setViewMode('preview'); }}>
                <img src={photo.previewUrl} alt={photo.title} className="photo-thumb-img" />
                <span className="photo-thumb-bib">{photo.tag}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Architecture & Units Standardization */}
      <section className="section-title-wrap">
        <h3 className="section-title">
          <span>📐</span> KwikFrame Architectural Standardization
        </h3>
      </section>

      <div className="standards-grid">
        <div className="standard-card">
          <h4 className="standard-card-title">
            <span>⏱️</span> Uniform Time Standard: Epoch Milliseconds
          </h4>
          <p style={{ color: '#94A3B8', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
            Every timestamp column across all tables (<code>created_at</code>, <code>expires_at</code>, <code>confirmed_at</code>, <code>txn_timestamp</code>, <code>received_at</code>) is strictly typed as an <strong>INTEGER</strong> storing milliseconds since UNIX epoch.
          </p>
          <table className="standard-table">
            <thead>
              <tr>
                <th>Field</th>
                <th>Format</th>
                <th>Example Value</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Database Type</td>
                <td><code>INTEGER</code></td>
                <td>1732438800000</td>
              </tr>
              <tr>
                <td>Runtime Type</td>
                <td><code>number (EpochMs)</code></td>
                <td>Date.now()</td>
              </tr>
              <tr>
                <td>Display Format</td>
                <td><code>IST (Asia/Kolkata)</code></td>
                <td>{formatEpochMs(1732438800000)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="standard-card">
          <h4 className="standard-card-title">
            <span>🪙</span> Uniform Currency Standard: Integer Paise
          </h4>
          <p style={{ color: '#94A3B8', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
            To eliminate IEEE 754 floating-point rounding errors in financial transactions and UTR verification, all monetary amounts are stored as integer <strong>paise</strong> (1 INR = 100 paise).
          </p>
          <table className="standard-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Paise (DB Integer)</th>
                <th>Formatted INR</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Garba Photo</td>
                <td><code>15000</code></td>
                <td>{formatPaiseToInr(15000)}</td>
              </tr>
              <tr>
                <td>Marathon Photo</td>
                <td><code>20000</code></td>
                <td>{formatPaiseToInr(20000)}</td>
              </tr>
              <tr>
                <td>Bundle (3 Photos)</td>
                <td><code>45000</code></td>
                <td>{formatPaiseToInr(45000)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Photo Preview Modal */}
      {activePhoto && (
        <div className="modal-overlay" onClick={() => setActivePhoto(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 700 }}>{activePhoto.title}</h3>
                <p style={{ color: '#94A3B8', fontSize: '0.85rem' }}>Tag: {activePhoto.tag}</p>
              </div>
              <button className="modal-close" onClick={() => setActivePhoto(null)}>✕</button>
            </div>

            <div className="toggle-group">
              <button
                className={`toggle-btn ${viewMode === 'preview' ? 'active' : ''}`}
                onClick={() => setViewMode('preview')}
              >
                🔒 Watermarked Preview
              </button>
              <button
                className={`toggle-btn ${viewMode === 'highres' ? 'active' : ''}`}
                onClick={() => setViewMode('highres')}
              >
                ✓ Unlocked High-Res Original
              </button>
            </div>

            <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
              <img
                src={viewMode === 'preview' ? activePhoto.previewUrl : activePhoto.highresUrl}
                alt={activePhoto.title}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Raw Health JSON Modal */}
      {showJsonModal && (
        <div className="modal-overlay" onClick={() => setShowJsonModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>GET /api/health Response</h3>
              <button className="modal-close" onClick={() => setShowJsonModal(false)}>✕</button>
            </div>
            <pre className="json-viewer">{JSON.stringify(healthData, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
