import React, { useState, useEffect, useMemo, useRef } from 'react';
import QRCode from 'qrcode';
import type {
  HealthResponse,
  EnrichedEvent,
  PhotographerWithCount,
  Photo,
  CartQuoteResponse,
  CreatePaymentResponse,
  PaymentRequestDetailResponse,
  EmailAuditLog,
  EmailAuditLogsResponse,
  EnrichedPaymentRequest,
  EnrichedProcessedTransaction,
  DemoScenarioType,
  DemoScenarioResponse,
  PaymentRequestsListResponse,
  TransactionsListResponse,
} from '../shared/types';
import {
  formatPaiseToInr,
  formatEpochMs,
  inrToPaise,
  PAYMENT_WINDOW_MS,
  formatCountdown,
} from '../shared/units';
import './App.css';

export default function App() {
  const [activeTab, setActiveTab] = useState<'gallery' | 'studio' | 'health' | 'demolab'>('gallery');

  // Health data
  const [healthData, setHealthData] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [showJsonModal, setShowJsonModal] = useState(false);

  // Phase 4: Email Audit Logs & Simulation State
  const [auditLogs, setAuditLogs] = useState<EmailAuditLog[]>([]);
  const [auditLogsLoading, setAuditLogsLoading] = useState(false);
  const [auditLogFilter, setAuditLogFilter] = useState('');
  const [simulatingEmail, setSimulatingEmail] = useState(false);
  const [simulationResult, setSimulationResult] = useState<any>(null);

  // Phase 6: Demo Lab & Observability State
  const [demoPhotographerId, setDemoPhotographerId] = useState<string>('');
  const [demoRunningScenario, setDemoRunningScenario] = useState<DemoScenarioType | null>(null);
  const [demoResult, setDemoResult] = useState<DemoScenarioResponse | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [paymentRequests, setPaymentRequests] = useState<EnrichedPaymentRequest[]>([]);
  const [paymentRequestsLoading, setPaymentRequestsLoading] = useState(false);
  const [transactions, setTransactions] = useState<EnrichedProcessedTransaction[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [demoInspectionTab, setDemoInspectionTab] = useState<'requests' | 'transactions' | 'audit'>('requests');

  // Events & Gallery state
  const [events, setEvents] = useState<EnrichedEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [currentEventDetail, setCurrentEventDetail] = useState<{
    event: EnrichedEvent;
    photos: Photo[];
  } | null>(null);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  // Selection & Search state
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'selected' | 'unselected'>('all');

  // Cart Quote state
  const [cartQuote, setCartQuote] = useState<CartQuoteResponse | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);

  // Phase 3: Active Payment Request & Live Status State
  const [activePayment, setActivePayment] = useState<PaymentRequestDetailResponse | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [liveRemainingMs, setLiveRemainingMs] = useState<number>(300_000);
  const [copySuccessField, setCopySuccessField] = useState<string | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Photo Preview Modal
  const [previewModalPhoto, setPreviewModalPhoto] = useState<Photo | null>(null);
  const [previewModalMode, setPreviewModalMode] = useState<'preview' | 'highres'>('preview');

  // Photographers Studio state
  const [photographers, setPhotographers] = useState<PhotographerWithCount[]>([]);
  const [studioLoading, setStudioLoading] = useState(false);
  const [showAddPhotographer, setShowAddPhotographer] = useState(false);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [formSuccessMessage, setFormSuccessMessage] = useState<string | null>(null);
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);

  // Photographer Form State
  const [newPhotoName, setNewPhotoName] = useState('');
  const [newStudioName, setNewStudioName] = useState('');
  const [newUpiId, setNewUpiId] = useState('');
  const [newForwardEmail, setNewForwardEmail] = useState('');
  const [newAllowedSenders, setNewAllowedSenders] = useState('alerts@hdfcbank.com, instalerts@hdfcbank.net');

  // Event Form State
  const [newEventPhotographerId, setNewEventPhotographerId] = useState('');
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventType, setNewEventType] = useState('Cultural Dance Festival');
  const [newEventPriceInr, setNewEventPriceInr] = useState('150');

  // --- API Fetchers ---

  const fetchHealth = async () => {
    setHealthLoading(true);
    setHealthError(null);
    const start = performance.now();
    try {
      const res = await fetch('/api/health');
      setLatencyMs(Math.round(performance.now() - start));
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data: HealthResponse = await res.json();
      setHealthData(data);
    } catch (err: unknown) {
      setHealthError(err instanceof Error ? err.message : String(err));
    } finally {
      setHealthLoading(false);
    }
  };

  const fetchEvents = async () => {
    setEventsLoading(true);
    setEventsError(null);
    try {
      const res = await fetch('/api/events');
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      const list: EnrichedEvent[] = data.events ?? [];
      setEvents(list);
      if (list.length > 0 && !selectedEventId) {
        setSelectedEventId(list[0].id);
      }
    } catch (err: unknown) {
      setEventsError(err instanceof Error ? err.message : String(err));
    } finally {
      setEventsLoading(false);
    }
  };

  const fetchEventDetail = async (eventId: string) => {
    if (!eventId) return;
    setEventsLoading(true);
    setEventsError(null);
    try {
      const res = await fetch(`/api/events/${eventId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setCurrentEventDetail({
        event: {
          ...data.event,
          photographer_name: data.photographer.name,
          studio_name: data.photographer.studio_name,
          upi_id: data.photographer.upi_id,
          forward_email: data.photographer.forward_email,
          photos_count: (data.photos ?? []).length,
        },
        photos: data.photos ?? [],
      });
      // Clear selection when event switches
      setSelectedPhotoIds(new Set());
      setCartQuote(null);
    } catch (err: unknown) {
      setEventsError(err instanceof Error ? err.message : String(err));
    } finally {
      setEventsLoading(false);
    }
  };

  const fetchPhotographers = async () => {
    setStudioLoading(true);
    try {
      const res = await fetch('/api/photographers');
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setPhotographers(data.photographers ?? []);
      if (data.photographers?.length > 0 && !newEventPhotographerId) {
        setNewEventPhotographerId(data.photographers[0].id);
      }
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setStudioLoading(false);
    }
  };

  // Phase 4: Fetch Email Audit Logs
  const fetchAuditLogs = async (photographerId?: string) => {
    setAuditLogsLoading(true);
    try {
      const url = photographerId
        ? `/api/email-audit-logs?photographerId=${encodeURIComponent(photographerId)}`
        : '/api/email-audit-logs';
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data: EmailAuditLogsResponse = await res.json();
      setAuditLogs(data.logs ?? []);
    } catch (err: unknown) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setAuditLogsLoading(false);
    }
  };

  // Phase 4: Simulate Inbound Bank Alert Email
  const simulateEmailPreset = async (preset: 'valid' | 'spoofed' | 'unknown') => {
    setSimulatingEmail(true);
    setSimulationResult(null);
    try {
      let rawEmail = '';
      if (preset === 'valid') {
        const u = Date.now().toString().slice(-12);
        rawEmail = [
          'From: HDFC Bank <alerts@hdfcbank.com>',
          'To: p1-rohan@pay.kwikframe.example',
          'Subject: HDFC Bank Alert: UPI Credit',
          'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass; dmarc=pass',
          '',
          `Dear Customer, Rs 150.00 credited to a/c **1234 on 24-NOV-24 via UPI. Ref No: ${u}.`,
        ].join('\r\n');
      } else if (preset === 'spoofed') {
        const u = Date.now().toString().slice(-9);
        rawEmail = [
          'From: Malicious Attacker <attacker@evil-spoof.com>',
          'To: p1-rohan@pay.kwikframe.example',
          'Subject: Fake Credit Notification: Rs 150',
          'Authentication-Results: mx.cloudflare.net; spf=pass',
          '',
          `Dear Rohan, Rs 150.00 credited. UTR: 999${u}.`,
        ].join('\r\n');
      } else {
        rawEmail = [
          'From: ICICI Bank <alerts@icicibank.com>',
          'To: unknown-photographer@kwikframe.example',
          'Subject: UPI Credit Notification',
          'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass',
          '',
          'Rs 200 credited via UPI. UTR 112233445566.',
        ].join('\r\n');
      }

      const res = await fetch('/api/email/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawEmail }),
      });
      const data = await res.json();
      setSimulationResult(data);
      fetchAuditLogs(auditLogFilter || undefined);
      fetchHealth();
    } catch (err: unknown) {
      console.error('Failed to simulate email:', err);
    } finally {
      setSimulatingEmail(false);
    }
  };

  // Phase 6: Fetch Recent Payment Requests
  const fetchPaymentRequests = async (photographerId?: string) => {
    setPaymentRequestsLoading(true);
    try {
      const pId = photographerId !== undefined ? photographerId : demoPhotographerId;
      const url = pId ? `/api/payment-requests?photographerId=${encodeURIComponent(pId)}` : '/api/payment-requests';
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data: PaymentRequestsListResponse = await res.json();
      setPaymentRequests(data.requests || []);
    } catch (err: unknown) {
      console.error('Failed to fetch payment requests:', err);
    } finally {
      setPaymentRequestsLoading(false);
    }
  };

  // Phase 6: Fetch Recent Processed Transactions
  const fetchTransactions = async (photographerId?: string) => {
    setTransactionsLoading(true);
    try {
      const pId = photographerId !== undefined ? photographerId : demoPhotographerId;
      const url = pId ? `/api/transactions?photographerId=${encodeURIComponent(pId)}` : '/api/transactions';
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data: TransactionsListResponse = await res.json();
      setTransactions(data.transactions || []);
    } catch (err: unknown) {
      console.error('Failed to fetch transactions:', err);
    } finally {
      setTransactionsLoading(false);
    }
  };

  // Phase 6: Run Demo Edge-Case Scenario
  const runDemoScenario = async (scenario: DemoScenarioType) => {
    setDemoRunningScenario(scenario);
    setDemoError(null);
    setDemoResult(null);
    try {
      const res = await fetch('/api/demo/run-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario,
          photographerId: demoPhotographerId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.message || `Scenario failed: HTTP ${res.status}`);
      }
      setDemoResult(data);
      // Automatically refresh inspection views
      fetchPaymentRequests();
      fetchTransactions();
      fetchAuditLogs(demoPhotographerId || undefined);
      fetchHealth();
    } catch (err: unknown) {
      setDemoError(err instanceof Error ? err.message : String(err));
    } finally {
      setDemoRunningScenario(null);
    }
  };

  // Poll Payment Request by ID
  const fetchPaymentRequest = async (requestId: string, silent = false) => {
    if (!silent) setPaymentLoading(true);
    try {
      const res = await fetch(`/api/payment-requests/${requestId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data: PaymentRequestDetailResponse = await res.json();
      setActivePayment(data);
      setLiveRemainingMs(data.remainingMs);
    } catch (err: unknown) {
      setPaymentError(err instanceof Error ? err.message : String(err));
    } finally {
      if (!silent) setPaymentLoading(false);
    }
  };

  // Initial load & check for ?requestId= in URL
  useEffect(() => {
    fetchHealth();
    fetchEvents();
    fetchPhotographers();

    const params = new URLSearchParams(window.location.search);
    const reqId = params.get('requestId');
    if (reqId) {
      fetchPaymentRequest(reqId);
    }
  }, []);

  // When selected event changes, load photos
  useEffect(() => {
    if (selectedEventId) {
      fetchEventDetail(selectedEventId);
    }
  }, [selectedEventId]);

  // Request Authoritative Cart Quote from D1
  useEffect(() => {
    const photoIds = Array.from(selectedPhotoIds);
    if (!selectedEventId || photoIds.length === 0) {
      setCartQuote(null);
      setCartError(null);
      return;
    }

    let isMounted = true;
    setCartLoading(true);
    setCartError(null);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/cart/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId: selectedEventId,
            selectedPhotoIds: photoIds,
          }),
        });

        if (!res.ok) {
          const errBody = await res.json();
          throw new Error(errBody.message || `Error ${res.status}`);
        }

        const data: CartQuoteResponse = await res.json();
        if (isMounted) {
          setCartQuote(data);
        }
      } catch (err: unknown) {
        if (isMounted) {
          setCartError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (isMounted) setCartLoading(false);
      }
    }, 150);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [selectedPhotoIds, selectedEventId]);

  // Render QR Code onto Canvas whenever activePayment changes
  useEffect(() => {
    if (activePayment && qrCanvasRef.current && activePayment.upi?.uri) {
      QRCode.toCanvas(qrCanvasRef.current, activePayment.upi.uri, {
        width: 220,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      }).catch((err) => console.error('Failed to render QR Code:', err));
    }
  }, [activePayment, activePayment?.upi?.uri]);

  // Live Timer Countdown & Polling while PENDING
  useEffect(() => {
    if (!activePayment || activePayment.request.status !== 'PENDING') return;

    // Local tick every 1000ms for smooth MM:SS display
    const countdownInterval = setInterval(() => {
      setLiveRemainingMs((prev) => {
        const next = Math.max(0, prev - 1000);
        if (next === 0 && activePayment.request.status === 'PENDING') {
          // Window elapsed locally, poll immediately for server expiry
          fetchPaymentRequest(activePayment.request.id, true);
        }
        return next;
      });
    }, 1000);

    // Poll server every ~2500ms to check if bank alert matched
    const pollInterval = setInterval(() => {
      fetchPaymentRequest(activePayment.request.id, true);
    }, 2500);

    return () => {
      clearInterval(countdownInterval);
      clearInterval(pollInterval);
    };
  }, [activePayment?.request.id, activePayment?.request.status]);

  // Create 5-Minute Payment Request
  const handleInitiatePayment = async () => {
    const photoIds = Array.from(selectedPhotoIds);
    if (!selectedEventId || photoIds.length === 0) return;

    setPaymentLoading(true);
    setPaymentError(null);

    try {
      const res = await fetch('/api/payment-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: selectedEventId,
          selectedPhotoIds: photoIds,
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || 'Failed to initiate payment request');
      }

      const created: CreatePaymentResponse = body;
      // Set active payment details
      setActivePayment({
        ok: true,
        request: {
          ...created.request,
          event_title: currentEventDetail?.event.title,
          photographer_name: currentEventDetail?.event.photographer_name,
          studio_name: currentEventDetail?.event.studio_name,
          photographer_upi_id: currentEventDetail?.event.upi_id,
        },
        remainingMs: created.remainingMs,
        upi: created.upi,
        selectedPhotos: created.selectedPhotos.map((p) => ({ ...p, highres_url: null })),
        unlockedPhotos: [],
        timestamp: created.timestamp,
      });

      setLiveRemainingMs(created.remainingMs);

      // Bookmarkable URL update
      const newUrl = `${window.location.pathname}?requestId=${created.request.id}`;
      window.history.pushState(null, '', newUrl);

      // Refresh health counts in background
      fetchHealth();
    } catch (err: unknown) {
      setPaymentError(err instanceof Error ? err.message : String(err));
    } finally {
      setPaymentLoading(false);
    }
  };

  // Immediate Expiry simulation (Test & Demo Helper)
  const handleSimulateExpiry = async () => {
    if (!activePayment) return;
    try {
      const res = await fetch(`/api/payment-requests/${activePayment.request.id}/expire-now`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to expire request');
      // Re-fetch to update state
      await fetchPaymentRequest(activePayment.request.id);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : String(err));
    }
  };

  // Close payment modal and clear query param
  const handleClosePaymentModal = () => {
    setActivePayment(null);
    setPaymentError(null);
    const cleanUrl = window.location.pathname;
    window.history.pushState(null, '', cleanUrl);
  };

  // Copy helper
  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopySuccessField(fieldName);
    setTimeout(() => setCopySuccessField(null), 2000);
  };

  // Toggle single photo selection
  const togglePhotoSelection = (photoId: string) => {
    setSelectedPhotoIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) {
        next.delete(photoId);
      } else {
        next.add(photoId);
      }
      return next;
    });
  };

  // Filtered photos
  const filteredPhotos = useMemo(() => {
    const list = currentEventDetail?.photos ?? [];
    return list.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.tag_or_bib.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (filterStatus === 'selected') return selectedPhotoIds.has(p.id);
      if (filterStatus === 'unselected') return !selectedPhotoIds.has(p.id);
      return true;
    });
  }, [currentEventDetail?.photos, searchQuery, filterStatus, selectedPhotoIds]);

  const selectAllFiltered = () => {
    setSelectedPhotoIds((prev) => {
      const next = new Set(prev);
      filteredPhotos.forEach((p) => next.add(p.id));
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedPhotoIds(new Set());
  };

  // Submit new photographer
  const handleOnboardPhotographer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrorMessage(null);
    setFormSuccessMessage(null);

    try {
      const res = await fetch('/api/photographers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPhotoName,
          studioName: newStudioName,
          upiId: newUpiId,
          forwardEmail: newForwardEmail,
          allowedSenders: newAllowedSenders,
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || 'Failed to onboard photographer');
      }

      setFormSuccessMessage(`Photographer "${body.photographer.name}" onboarded successfully!`);
      setNewPhotoName('');
      setNewStudioName('');
      setNewUpiId('');
      setNewForwardEmail('');
      setShowAddPhotographer(false);
      fetchPhotographers();
      fetchHealth();
    } catch (err: unknown) {
      setFormErrorMessage(err instanceof Error ? err.message : String(err));
    }
  };

  // Submit new event
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrorMessage(null);
    setFormSuccessMessage(null);

    const pricePaise = inrToPaise(parseFloat(newEventPriceInr) || 150);

    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photographerId: newEventPhotographerId,
          title: newEventTitle,
          eventType: newEventType,
          photoPricePaise: pricePaise,
          photos: [
            {
              title: `${newEventTitle} - Highlights #1`,
              tagOrBib: 'SPOT-01',
              previewUrl: '/sample-photos/garba_01_preview.svg',
              highresUrl: '/sample-photos/garba_01_highres.svg',
              sortOrder: 1,
            },
            {
              title: `${newEventTitle} - Portrait #2`,
              tagOrBib: 'SPOT-02',
              previewUrl: '/sample-photos/marathon_02_preview.svg',
              highresUrl: '/sample-photos/marathon_02_highres.svg',
              sortOrder: 2,
            },
          ],
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || 'Failed to create event');
      }

      setFormSuccessMessage(`Event "${body.event.title}" created with 2 sample photos!`);
      setNewEventTitle('');
      setShowAddEvent(false);
      fetchEvents();
      fetchHealth();
    } catch (err: unknown) {
      setFormErrorMessage(err instanceof Error ? err.message : String(err));
    }
  };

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

        {/* Navigation Tabs */}
        <nav className="nav-tabs">
          <button
            className={`nav-tab-btn ${activeTab === 'gallery' ? 'active' : ''}`}
            onClick={() => setActiveTab('gallery')}
          >
            <span>📸</span> Event Gallery & Cart
          </button>
          <button
            className={`nav-tab-btn ${activeTab === 'studio' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('studio');
              fetchPhotographers();
            }}
          >
            <span>🏢</span> Photographer Studio
          </button>
          <button
            className={`nav-tab-btn ${activeTab === 'health' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('health');
              fetchHealth();
              fetchAuditLogs();
            }}
          >
            <span>📊</span> D1 Health & Schema
          </button>
          <button
            className={`nav-tab-btn ${activeTab === 'demolab' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('demolab');
              fetchPhotographers();
              fetchPaymentRequests();
              fetchTransactions();
              fetchAuditLogs(demoPhotographerId || undefined);
              fetchHealth();
            }}
          >
            <span>🧪</span> Demo & Edge-Case Lab
          </button>
        </nav>
      </header>

      {/* TAB 1: EVENT GALLERY & PHOTO CART (PRIMARY GUEST FLOW) */}
      {activeTab === 'gallery' && (
        <section>
          {/* Event Picker & Hero Banner */}
          <div className="event-hero-banner">
            <div className="event-picker-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.85rem', color: '#94A3B8', fontWeight: 600 }}>SWITCH EVENT:</span>
                <select
                  className="event-selector-select"
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  disabled={eventsLoading || events.length === 0}
                >
                  {events.map((evt) => (
                    <option key={evt.id} value={evt.id}>
                      {evt.title} ({evt.studio_name}) — {formatPaiseToInr(evt.photo_price_paise)}/photo
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ fontSize: '0.82rem', color: '#CBD5E1' }}>
                ⏱️ Strict 5-Min Payment Window ({formatCountdown(PAYMENT_WINDOW_MS)})
              </div>
            </div>

            {currentEventDetail ? (
              <div className="event-banner-details">
                <div>
                  <h2 className="event-banner-title">{currentEventDetail.event.title}</h2>
                  <div className="event-banner-meta">
                    <span className="badge-tag type">{currentEventDetail.event.event_type}</span>
                    <span>•</span>
                    <span>
                      by <strong>{currentEventDetail.event.photographer_name}</strong> ({currentEventDetail.event.studio_name})
                    </span>
                    <span>•</span>
                    <span className="badge-tag upi" title="Zero Gateway Fees - Settled directly to photographer">
                      ⚡ Direct UPI: {currentEventDetail.event.upi_id}
                    </span>
                  </div>
                </div>

                <div className="event-pricing-box">
                  <div className="event-pricing-label">Official Rate</div>
                  <div className="event-pricing-val">{formatPaiseToInr(currentEventDetail.event.photo_price_paise)}</div>
                  <div className="event-pricing-paise">({currentEventDetail.event.photo_price_paise} paise / photo)</div>
                </div>
              </div>
            ) : eventsLoading ? (
              <div style={{ padding: '2rem 0', color: '#94A3B8' }}>Loading event details...</div>
            ) : eventsError ? (
              <div style={{ color: '#F87171' }}>{eventsError}</div>
            ) : null}
          </div>

          {/* Gallery Toolbar: Search, Filter, Selection Controls */}
          <div className="gallery-toolbar">
            <div className="search-input-wrap">
              <span>🔍</span>
              <input
                type="text"
                className="search-input"
                placeholder="Search bib / tag (e.g. BIB-1042, CIRC-01) or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  style={{ background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
                  onClick={() => setSearchQuery('')}
                >
                  ✕
                </button>
              )}
            </div>

            <div className="filter-pills">
              <button
                className={`filter-pill ${filterStatus === 'all' ? 'active' : ''}`}
                onClick={() => setFilterStatus('all')}
              >
                All ({currentEventDetail?.photos.length ?? 0})
              </button>
              <button
                className={`filter-pill ${filterStatus === 'selected' ? 'active' : ''}`}
                onClick={() => setFilterStatus('selected')}
              >
                Selected ({selectedPhotoIds.size})
              </button>
              <button
                className={`filter-pill ${filterStatus === 'unselected' ? 'active' : ''}`}
                onClick={() => setFilterStatus('unselected')}
              >
                Unselected ({(currentEventDetail?.photos.length ?? 0) - selectedPhotoIds.size})
              </button>
            </div>

            <div className="selection-actions">
              <button className="btn-sm" onClick={selectAllFiltered}>
                ✓ Select All Visible ({filteredPhotos.length})
              </button>
              {selectedPhotoIds.size > 0 && (
                <button className="btn-sm" onClick={clearSelection} style={{ color: '#FCA5A5' }}>
                  ✕ Clear Selection
                </button>
              )}
            </div>
          </div>

          {/* Photos Grid */}
          <div className="photo-gallery-grid">
            {filteredPhotos.map((photo) => {
              const isSelected = selectedPhotoIds.has(photo.id);
              return (
                <div
                  key={photo.id}
                  className={`photo-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => togglePhotoSelection(photo.id)}
                >
                  <div className="photo-card-img-wrap">
                    <img src={photo.preview_url} alt={photo.title} className="photo-card-img" />
                    <div className="photo-card-lock-badge">🔒 PREVIEW ONLY</div>
                    <div className="photo-card-select-badge">{isSelected ? '✓' : ''}</div>
                    <button
                      className="photo-card-zoom-btn"
                      title="Inspect preview vs high-res simulation"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewModalPhoto(photo);
                        setPreviewModalMode('preview');
                      }}
                    >
                      👁
                    </button>
                  </div>

                  <div className="photo-card-body">
                    <div className="photo-card-title">{photo.title}</div>
                    <div className="photo-card-meta">
                      <span className="photo-bib-pill">{photo.tag_or_bib}</span>
                      <span className="photo-card-price">
                        {currentEventDetail ? formatPaiseToInr(currentEventDetail.event.photo_price_paise) : ''}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredPhotos.length === 0 && (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#94A3B8' }}>
              <p style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>No photos matched your search criteria.</p>
              <button className="btn-sm" onClick={() => { setSearchQuery(''); setFilterStatus('all'); }}>
                Reset Filters
              </button>
            </div>
          )}

          {/* Sticky Selection Cart Summary Bar */}
          {selectedPhotoIds.size > 0 && (
            <div className="sticky-cart-bar">
              <div className="cart-summary-left">
                <div className="cart-count-badge">
                  <span>📸</span>
                  <span>{selectedPhotoIds.size} {selectedPhotoIds.size === 1 ? 'Photo' : 'Photos'} Selected</span>
                </div>

                <div className="cart-quote-details">
                  <div className="cart-quote-total">
                    {cartLoading ? (
                      <span style={{ fontSize: '1rem', color: '#94A3B8' }}>Calculating quote...</span>
                    ) : cartQuote ? (
                      <>
                        <span>{cartQuote.formattedTotalAmount}</span>
                        <span className="cart-quote-paise">({cartQuote.totalAmountPaise} paise)</span>
                      </>
                    ) : (
                      <span>{formatPaiseToInr(selectedPhotoIds.size * (currentEventDetail?.event.photo_price_paise ?? 0))}</span>
                    )}
                  </div>
                  <div className="cart-settlement-note">
                    <span>⚡</span>
                    <span>100% direct settlement to {currentEventDetail?.event.upi_id} (0% gateway cut)</span>
                  </div>
                  {cartError && (
                    <div style={{ color: '#F87171', fontSize: '0.78rem', marginTop: '2px' }}>
                      ⚠ {cartError}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <button
                  className="btn-checkout"
                  onClick={handleInitiatePayment}
                  disabled={cartLoading || !cartQuote || paymentLoading}
                >
                  <span>{paymentLoading ? 'Generating UPI Intent...' : 'Proceed to 5-Min UPI Checkout'}</span>
                  <span>➔</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: PHOTOGRAPHER & EVENT STUDIO */}
      {activeTab === 'studio' && (
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Photographer & Event Studio</h2>
              <p style={{ color: '#94A3B8', fontSize: '0.85rem' }}>Manage verified photographers, UPI IDs, bank alert inboxes, and events</p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                className="btn-primary"
                onClick={() => {
                  setShowAddPhotographer(!showAddPhotographer);
                  setShowAddEvent(false);
                }}
              >
                {showAddPhotographer ? '✕ Cancel' : '+ Onboard Photographer'}
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  setShowAddEvent(!showAddEvent);
                  setShowAddPhotographer(false);
                }}
              >
                {showAddEvent ? '✕ Cancel' : '+ Create New Event'}
              </button>
            </div>
          </div>

          {/* Feedback Alerts */}
          {studioLoading && (
            <div style={{ color: '#94A3B8', fontSize: '0.85rem', marginBottom: '1rem' }}>
              Fetching studio photographers...
            </div>
          )}
          {formSuccessMessage && (
            <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10B981', color: '#A7F3D0', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem' }}>
              ✓ {formSuccessMessage}
            </div>
          )}
          {formErrorMessage && (
            <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #EF4444', color: '#FCA5A5', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem' }}>
              ⚠ {formErrorMessage}
            </div>
          )}

          {/* Onboard Photographer Form */}
          {showAddPhotographer && (
            <div className="form-card">
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem' }}>Onboard New Photographer</h3>
              <form onSubmit={handleOnboardPhotographer}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Tanvi Sharma"
                      value={newPhotoName}
                      onChange={(e) => {
                        setNewPhotoName(e.target.value);
                        if (!newForwardEmail && e.target.value) {
                          setNewForwardEmail(`p-${e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '')}@pay.kwikframe.example`);
                        }
                      }}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Studio / Brand Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Tanvi Wedding Stories"
                      value={newStudioName}
                      onChange={(e) => setNewStudioName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Direct Bank UPI ID *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. tanvi.stories@oksbi"
                      value={newUpiId}
                      onChange={(e) => setNewUpiId(e.target.value)}
                      required
                    />
                    <span className="form-helper">Must be a valid handle@bank UPI address</span>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Cloudflare Forwarding Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      placeholder="e.g. p-tanvi@pay.kwikframe.example"
                      value={newForwardEmail}
                      onChange={(e) => setNewForwardEmail(e.target.value)}
                      required
                    />
                    <span className="form-helper">Inbound bank credit alerts are forwarded here</span>
                  </div>

                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Allowed Bank Senders (comma-separated)</label>
                    <input
                      type="text"
                      className="form-input"
                      value={newAllowedSenders}
                      onChange={(e) => setNewAllowedSenders(e.target.value)}
                    />
                    <span className="form-helper">DKIM/SPF alerts from these addresses will be verified</span>
                  </div>
                </div>

                <button type="submit" className="btn-primary">
                  Save & Register Photographer
                </button>
              </form>
            </div>
          )}

          {/* Create Event Form */}
          {showAddEvent && (
            <div className="form-card">
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem' }}>Create New Event</h3>
              <form onSubmit={handleCreateEvent}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Host Photographer *</label>
                    <select
                      className="form-input"
                      value={newEventPhotographerId}
                      onChange={(e) => setNewEventPhotographerId(e.target.value)}
                      required
                    >
                      {photographers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.studio_name}) — {p.upi_id}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Event Title *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Royal Jaipur Palace Wedding"
                      value={newEventTitle}
                      onChange={(e) => setNewEventTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Event Type *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Wedding & Sangeet"
                      value={newEventType}
                      onChange={(e) => setNewEventType(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Price per Photo (INR ₹) *</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      className="form-input"
                      value={newEventPriceInr}
                      onChange={(e) => setNewEventPriceInr(e.target.value)}
                      required
                    />
                    <span className="form-helper">
                      Saved as integer paise: {inrToPaise(parseFloat(newEventPriceInr) || 0)} paise
                    </span>
                  </div>
                </div>

                <button type="submit" className="btn-primary">
                  Create Event & Mount Sample Photos
                </button>
              </form>
            </div>
          )}

          {/* Photographers Cards Grid */}
          <div className="studio-grid">
            {photographers.map((p) => (
              <div key={p.id} className="studio-card">
                <div className="studio-card-header">
                  <div>
                    <h4 className="studio-card-title">{p.studio_name}</h4>
                    <p className="studio-card-name">{p.name}</p>
                  </div>
                  <span className="badge-tag type">{p.events_count} {p.events_count === 1 ? 'Event' : 'Events'}</span>
                </div>

                <div className="studio-kv-list">
                  <div className="studio-kv-item">
                    <span className="studio-kv-k">Photographer ID:</span>
                    <span className="studio-kv-v" style={{ fontSize: '0.75rem' }}>{p.id}</span>
                  </div>
                  <div className="studio-kv-item">
                    <span className="studio-kv-k">Direct UPI ID:</span>
                    <span className="studio-kv-v" style={{ color: '#34D399' }}>{p.upi_id}</span>
                  </div>
                  <div className="studio-kv-item">
                    <span className="studio-kv-k">CF Forward Email:</span>
                    <span className="studio-kv-v">{p.forward_email}</span>
                  </div>
                  <div className="studio-kv-item">
                    <span className="studio-kv-k">Registered:</span>
                    <span className="studio-kv-v">{formatEpochMs(p.created_at)}</span>
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '0.75rem', color: '#94A3B8', fontWeight: 600 }}>TRUSTED BANK SENDERS:</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                    {p.allowed_senders.map((s, idx) => (
                      <span key={idx} className="badge-tag upi" style={{ fontSize: '0.7rem' }}>
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: SYSTEM HEALTH & D1 SCHEMA OVERVIEW */}
      {activeTab === 'health' && (
        <section>
          {/* Health Status Bar */}
          <div className="status-bar">
            <div className="status-indicator">
              <div className={`status-dot ${healthError ? 'error' : ''}`} />
              <div>
                <div className="status-label">
                  {healthLoading ? 'Querying Cloudflare D1...' : healthError ? 'Database Connection Error' : 'D1 Database Online & Synced'}
                </div>
                <div className="status-sub">
                  {healthData ? (
                    <>
                      Service: <strong>{healthData.service}</strong> • Ping: <strong>{latencyMs}ms</strong> • Checked: {formatEpochMs(healthData.timestamp)}
                    </>
                  ) : healthError ? (
                    <span style={{ color: '#F87171' }}>{healthError}</span>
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
              <button className="btn-primary" onClick={fetchHealth} disabled={healthLoading}>
                {healthLoading ? 'Refreshing...' : '↻ Refresh Status'}
              </button>
            </div>
          </div>

          {/* Counts Metric Grid */}
          <div className="section-title-wrap">
            <h3 className="section-title">
              <span>📊</span> Live D1 Entity Counts
            </h3>
            <span style={{ fontSize: '0.85rem', color: '#94A3B8' }}>Queried live from SQLite / Cloudflare D1</span>
          </div>

          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-title">Photographers</span>
                <div className="metric-icon">📸</div>
              </div>
              <div className="metric-count">{healthData ? healthData.counts.photographers : '—'}</div>
              <span style={{ fontSize: '0.75rem', color: '#10B981' }}>Active in Ledger</span>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-title">Events</span>
                <div className="metric-icon">🎉</div>
              </div>
              <div className="metric-count">{healthData ? healthData.counts.events : '—'}</div>
              <span style={{ fontSize: '0.75rem', color: '#10B981' }}>Events Hosted</span>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-title">Photos</span>
                <div className="metric-icon">🖼️</div>
              </div>
              <div className="metric-count">{healthData ? healthData.counts.photos : '—'}</div>
              <span style={{ fontSize: '0.75rem', color: '#10B981' }}>Mounted Assets</span>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-title">Payment Requests</span>
                <div className="metric-icon">🧾</div>
              </div>
              <div className="metric-count">{healthData ? healthData.counts.paymentRequests : '—'}</div>
              <span style={{ fontSize: '0.75rem', color: '#10B981' }}>Live 5-Min Requests</span>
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

          {/* Standards Reference */}
          <div className="standards-grid">
            <div className="standard-card">
              <h4 className="standard-card-title">
                <span>⏱️</span> Uniform Time Standard: Epoch Milliseconds
              </h4>
              <p style={{ color: '#94A3B8', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                Every timestamp column (<code>created_at</code>, <code>expires_at</code>, <code>confirmed_at</code>, <code>txn_timestamp</code>, <code>received_at</code>) is strictly typed as an <strong>INTEGER</strong> storing Unix epoch milliseconds.
              </p>
              <table className="standard-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Type</th>
                    <th>Example</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>DB Column</td>
                    <td><code>INTEGER</code></td>
                    <td>1732438800000</td>
                  </tr>
                  <tr>
                    <td>Runtime</td>
                    <td><code>number (EpochMs)</code></td>
                    <td>Date.now()</td>
                  </tr>
                  <tr>
                    <td>Localized</td>
                    <td><code>IST (Asia/Kolkata)</code></td>
                    <td>{formatEpochMs(Date.now())}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="standard-card">
              <h4 className="standard-card-title">
                <span>🪙</span> Uniform Currency Standard: Integer Paise
              </h4>
              <p style={{ color: '#94A3B8', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                To eliminate binary floating-point rounding errors during UPI transactions, all prices are stored in integer <strong>paise</strong> (1 INR = 100 paise).
              </p>
              <table className="standard-table">
                <thead>
                  <tr>
                    <th>Photo Package</th>
                    <th>Paise (DB Integer)</th>
                    <th>Formatted INR</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Single Photo</td>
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

          {/* Phase 4: Cloudflare Inbound Email Routing & Anti-Spoofing Audit Logs */}
          <div className="audit-logs-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h3 className="section-title" style={{ marginBottom: '0.25rem' }}>
                  <span>📬</span> Inbound Email Routing & Anti-Spoofing Audit Logs
                </h3>
                <p style={{ color: '#94A3B8', fontSize: '0.85rem' }}>
                  Cloudflare Email Routing verification: SPF/DKIM/DMARC authenticity + photographer allowlist matching.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <select
                  className="filter-select"
                  value={auditLogFilter}
                  onChange={(e) => {
                    setAuditLogFilter(e.target.value);
                    fetchAuditLogs(e.target.value || undefined);
                  }}
                  style={{ background: '#0B0F19', color: '#F8FAFC', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px', padding: '0.45rem 0.75rem', fontSize: '0.82rem' }}
                >
                  <option value="">All Photographers</option>
                  {photographers.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.studio_name})</option>
                  ))}
                </select>

                <button
                  className="btn-secondary"
                  onClick={() => fetchAuditLogs(auditLogFilter || undefined)}
                  disabled={auditLogsLoading}
                  style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
                >
                  {auditLogsLoading ? 'Refreshing...' : '↻ Refresh Logs'}
                </button>
              </div>
            </div>

            {/* Test Simulation Controls */}
            <div className="audit-simulation-bar">
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#38BDF8', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span>🧪</span> Interactive Bank Alert Simulator:
              </span>
              <button
                className="btn-sim btn-sim-valid"
                onClick={() => simulateEmailPreset('valid')}
                disabled={simulatingEmail}
              >
                {simulatingEmail ? 'Processing...' : '✓ Simulate Valid HDFC Bank Alert (₹150 to Rohan)'}
              </button>
              <button
                className="btn-sim btn-sim-spoofed"
                onClick={() => simulateEmailPreset('spoofed')}
                disabled={simulatingEmail}
              >
                {simulatingEmail ? 'Processing...' : '✕ Simulate Spoofed Alert (attacker@evil-spoof.com)'}
              </button>
              <button
                className="btn-sim btn-sim-unknown"
                onClick={() => simulateEmailPreset('unknown')}
                disabled={simulatingEmail}
              >
                {simulatingEmail ? 'Processing...' : '⚠ Simulate Unknown Recipient'}
              </button>
            </div>

            {simulationResult && (
              <div style={{ marginBottom: '1.25rem', padding: '0.75rem 1rem', borderRadius: '10px', background: simulationResult.ok ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', border: `1px solid ${simulationResult.ok ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`, fontSize: '0.82rem' }}>
                <strong>Simulation Decision:</strong> <code style={{ color: simulationResult.ok ? '#34D399' : '#F87171' }}>{simulationResult.decision}</code> • {simulationResult.decisionReason}
                {simulationResult.parsedTxnId && (
                  <span style={{ marginLeft: '0.75rem', color: '#94A3B8' }}>
                    (Parsed UTR: {simulationResult.parsedTxnId} • Amount: {formatPaiseToInr(simulationResult.parsedAmountPaise || 0)})
                  </span>
                )}
              </div>
            )}

            {/* Audit Logs Table */}
            <div className="audit-logs-table-wrap">
              {auditLogs.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8', fontSize: '0.88rem' }}>
                  No email audit logs recorded yet. Use the simulation buttons above to test inbound bank email verification!
                </div>
              ) : (
                <table className="audit-logs-table">
                  <thead>
                    <tr>
                      <th>Received (IST)</th>
                      <th>Recipient Forward Email</th>
                      <th>Sender Address</th>
                      <th>Auth Gate</th>
                      <th>Decision</th>
                      <th>Parsed Txn / UTR</th>
                      <th>Reason / Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => {
                      const isTrusted = log.decision === 'TRUSTED_PENDING_MATCHING';
                      const isUntrusted = log.decision === 'REJECTED_UNTRUSTED';
                      const badgeClass = isTrusted ? 'trusted' : isUntrusted ? 'untrusted' : 'unknown';

                      return (
                        <tr key={log.id}>
                          <td style={{ whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: '#94A3B8' }}>
                            {formatEpochMs(log.received_at)}
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)' }}>{log.recipient_address}</td>
                          <td style={{ fontFamily: 'var(--font-mono)' }}>{log.sender_address}</td>
                          <td>
                            <span style={{ color: log.auth_check_passed ? '#34D399' : '#F87171', fontWeight: 700 }}>
                              {log.auth_check_passed ? '✓ PASS' : '✕ FAIL'}
                            </span>
                          </td>
                          <td>
                            <span className={`badge-decision ${badgeClass}`}>
                              {log.decision}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                            {log.parsed_txn_id ? (
                              <span>
                                {log.parsed_txn_id}
                                {log.parsed_amount_paise ? ` (${formatPaiseToInr(log.parsed_amount_paise)})` : ''}
                              </span>
                            ) : (
                              <span style={{ color: '#64748B' }}>—</span>
                            )}
                          </td>
                          <td style={{ fontSize: '0.78rem', color: '#94A3B8', maxWidth: '320px' }}>
                            {log.decision_reason}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: PHASE 6 DEMO & EDGE-CASE OBSERVABILITY LAB */}
      {activeTab === 'demolab' && (
        <section className="demo-lab-container">
          {/* Hero Banner with Photographer Selection & Refresh */}
          <div className="demo-hero-banner">
            <div>
              <h2 className="demo-hero-title">
                <span>🧪</span> Demo & Edge-Case Observability Lab
              </h2>
              <p className="demo-hero-desc">
                Interactive verification suite for zero-gateway direct UPI photo unlocking. Trigger all core lifecycle scenarios across photographers and observe real-time D1 state changes, idempotency guards, and selective high-res photo unlocking.
              </p>
            </div>

            <div className="demo-control-bar">
              <label style={{ fontSize: '0.8rem', color: '#94A3B8', fontWeight: 600 }}>
                TARGET PHOTOGRAPHER:
              </label>
              <select
                className="demo-photographer-select"
                value={demoPhotographerId}
                onChange={(e) => {
                  const val = e.target.value;
                  setDemoPhotographerId(val);
                  fetchPaymentRequests(val);
                  fetchTransactions(val);
                  fetchAuditLogs(val || undefined);
                }}
              >
                <option value="">All Photographers</option>
                {photographers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.studio_name}) — {p.upi_id}
                  </option>
                ))}
              </select>

              <button
                className="btn-sm"
                onClick={() => {
                  fetchPaymentRequests();
                  fetchTransactions();
                  fetchAuditLogs(demoPhotographerId || undefined);
                  fetchHealth();
                }}
                title="Refresh all inspection tables"
              >
                🔄 Refresh Data
              </button>
            </div>
          </div>

          {/* 4 Scenario Cards Grid */}
          <div className="demo-cards-grid">
            {/* Card 1: Valid 5-Minute Payment */}
            <div className="demo-scenario-card">
              <div className="demo-card-header">
                <span className="demo-card-icon">⚡</span>
                <span className="demo-card-badge happy">Happy Path</span>
              </div>
              <h3 className="demo-card-title">1. Valid 5-Min Payment</h3>
              <p className="demo-card-desc">
                Simulates customer photo purchase, immediate bank credit within 5 mins. D1 matches UTR, transitions request to SUCCESS, and unlocks only selected high-res photos.
              </p>
              <button
                className="demo-card-btn primary"
                disabled={demoRunningScenario !== null}
                onClick={() => runDemoScenario('valid_payment')}
              >
                {demoRunningScenario === 'valid_payment' ? 'Running Simulation...' : '▶ Run Valid Payment'}
              </button>
            </div>

            {/* Card 2: Untrusted / Spoofed Email */}
            <div className="demo-scenario-card">
              <div className="demo-card-header">
                <span className="demo-card-icon">🛡️</span>
                <span className="demo-card-badge spoof">Anti-Spoofing</span>
              </div>
              <h3 className="demo-card-title">2. Spoofed Email Block</h3>
              <p className="demo-card-desc">
                Simulates phishing email from untrusted sender or failing SPF/DKIM authentication. Strict trust gate rejects it, logs audit entry; all photos remain securely locked.
              </p>
              <button
                className="demo-card-btn primary"
                disabled={demoRunningScenario !== null}
                onClick={() => runDemoScenario('spoofed_email')}
              >
                {demoRunningScenario === 'spoofed_email' ? 'Running Simulation...' : '▶ Run Spoofed Email'}
              </button>
            </div>

            {/* Card 3: Duplicate UTR Replay */}
            <div className="demo-scenario-card">
              <div className="demo-card-header">
                <span className="demo-card-icon">🔁</span>
                <span className="demo-card-badge duplicate">Idempotency</span>
              </div>
              <h3 className="demo-card-title">3. Duplicate UTR Replay</h3>
              <p className="demo-card-desc">
                Replays an already-processed bank UTR against another request. SQLite PRIMARY KEY & idempotency engine detect duplicate, logging DUPLICATE_IGNORED and preventing double-unlock.
              </p>
              <button
                className="demo-card-btn primary"
                disabled={demoRunningScenario !== null}
                onClick={() => runDemoScenario('duplicate_replay')}
              >
                {demoRunningScenario === 'duplicate_replay' ? 'Running Simulation...' : '▶ Run Duplicate Replay'}
              </button>
            </div>

            {/* Card 4: Late Payment Isolation */}
            <div className="demo-scenario-card">
              <div className="demo-card-header">
                <span className="demo-card-icon">⏱️</span>
                <span className="demo-card-badge late">Late Payment</span>
              </div>
              <h3 className="demo-card-title">4. Late Payment (&gt; 5 Mins)</h3>
              <p className="demo-card-desc">
                Bank credit arrives after 5-minute request window expires. Engine flags request as LATE_PAYMENT_FLAGGED with outcome LATE_NO_UNLOCK. Photos remain strictly locked!
              </p>
              <button
                className="demo-card-btn primary"
                disabled={demoRunningScenario !== null}
                onClick={() => runDemoScenario('late_payment')}
              >
                {demoRunningScenario === 'late_payment' ? 'Running Simulation...' : '▶ Run Late Payment'}
              </button>
            </div>
          </div>

          {/* Scenario Execution Result Banner */}
          {demoError && (
            <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #EF4444', color: '#FCA5A5', padding: '1rem', borderRadius: '12px', fontSize: '0.9rem' }}>
              ⚠ Scenario Execution Error: {demoError}
            </div>
          )}

          {demoResult && (
            <div className="demo-result-banner">
              <div className="demo-result-header">
                <div className="demo-result-title">
                  <span>📊</span> Scenario Result: <strong>{demoResult.scenario}</strong>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {demoResult.status && (
                    <span className={`badge-status ${demoResult.status.toLowerCase()}`}>
                      Status: {demoResult.status}
                    </span>
                  )}
                  {demoResult.outcome && (
                    <span className={`badge-outcome ${demoResult.outcome.toLowerCase()}`}>
                      Outcome: {demoResult.outcome}
                    </span>
                  )}
                  <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                    {formatEpochMs(demoResult.timestamp)}
                  </span>
                </div>
              </div>

              <div className="demo-result-chips">
                <div className="demo-result-chip">
                  <strong>Photographer:</strong> {demoResult.photographerName} ({demoResult.photographerId})
                </div>
                {demoResult.requestId && (
                  <div className="demo-result-chip">
                    <strong>Request ID:</strong> {demoResult.requestId}
                  </div>
                )}
                {demoResult.shortRef && (
                  <div className="demo-result-chip">
                    <strong>Short Ref:</strong> {demoResult.shortRef}
                  </div>
                )}
                {demoResult.bankTxnId && (
                  <div className="demo-result-chip">
                    <strong>Bank UTR:</strong> {demoResult.bankTxnId}
                  </div>
                )}
                {demoResult.formattedAmount && (
                  <div className="demo-result-chip">
                    <strong>Amount:</strong> {demoResult.formattedAmount} ({demoResult.amountPaise} paise)
                  </div>
                )}
                {demoResult.auditDecision && (
                  <div className="demo-result-chip">
                    <strong>Audit Gate Decision:</strong> {demoResult.auditDecision}
                  </div>
                )}
                <div className="demo-result-chip" style={{ borderColor: demoResult.photosLocked ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.4)' }}>
                  <strong>Photos Security:</strong>{' '}
                  <span style={{ color: demoResult.photosLocked ? '#F87171' : '#34D399', fontWeight: 700 }}>
                    {demoResult.photosLocked ? '🔒 LOCKED (Protected)' : '✓ UNLOCKED (High-Res Available)'}
                  </span>
                </div>
              </div>

              <div className="demo-result-msg">{demoResult.message}</div>

              {/* Unlocked Photos Preview Section */}
              {demoResult.unlockedPhotos && demoResult.unlockedPhotos.length > 0 && (
                <div className="demo-unlocked-section">
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#34D399', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>🎉</span> Unlocked High-Resolution Photo Downloads ({demoResult.unlockedPhotos.length})
                  </h4>
                  <div className="demo-unlocked-grid">
                    {demoResult.unlockedPhotos.map((photo) => (
                      <div key={photo.id} className="demo-unlocked-card">
                        <img src={photo.preview_url} alt={photo.title} />
                        <div className="demo-unlocked-info">
                          <strong style={{ fontSize: '0.85rem' }}>{photo.title}</strong>
                          <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{photo.tag_or_bib}</span>
                          <a
                            href={photo.highres_url}
                            download={`${photo.id}_highres.svg`}
                            className="btn-download-highres"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ marginTop: '0.35rem', textAlign: 'center', textDecoration: 'none' }}
                          >
                            ⬇ Download High-Res
                          </a>
                          <button
                            className="btn-sm"
                            style={{ marginTop: '0.25rem' }}
                            onClick={() => {
                              setPreviewModalPhoto(photo);
                              setPreviewModalMode('highres');
                            }}
                          >
                            🔍 Zoom Photo
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Observability Hub: Multi-Table Inspector */}
          <div className="demo-observability-hub">
            <div className="demo-hub-header">
              <div className="demo-hub-title">
                <span>🔎</span> Live D1 State Inspector
              </div>

              <div className="demo-inspection-tabs">
                <button
                  className={`demo-tab-btn ${demoInspectionTab === 'requests' ? 'active' : ''}`}
                  onClick={() => setDemoInspectionTab('requests')}
                >
                  💳 Payment Requests ({paymentRequests.length})
                </button>
                <button
                  className={`demo-tab-btn ${demoInspectionTab === 'transactions' ? 'active' : ''}`}
                  onClick={() => setDemoInspectionTab('transactions')}
                >
                  🏦 Processed Transactions ({transactions.length})
                </button>
                <button
                  className={`demo-tab-btn ${demoInspectionTab === 'audit' ? 'active' : ''}`}
                  onClick={() => setDemoInspectionTab('audit')}
                >
                  📜 Email Audit Logs ({auditLogs.length})
                </button>
              </div>
            </div>

            {/* Sub-Tab 1: Payment Requests Table */}
            {demoInspectionTab === 'requests' && (
              <div className="demo-table-wrapper">
                {paymentRequestsLoading ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                    Loading payment requests from D1...
                  </div>
                ) : paymentRequests.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                    No payment requests found for selected photographer.
                  </div>
                ) : (
                  <table className="demo-table">
                    <thead>
                      <tr>
                        <th>Short Ref / ID</th>
                        <th>Event &amp; Studio</th>
                        <th>Photos</th>
                        <th>Expected Amount</th>
                        <th>Status</th>
                        <th>Created / Expired</th>
                        <th>Matched UTR</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentRequests.map((req) => (
                        <tr key={req.id}>
                          <td>
                            <strong style={{ color: '#38BDF8', fontFamily: 'var(--font-mono)' }}>
                              {req.short_ref}
                            </strong>
                            <div style={{ fontSize: '0.7rem', color: '#64748B', fontFamily: 'var(--font-mono)' }}>
                              {req.id}
                            </div>
                          </td>
                          <td>
                            <div>{req.event_title || req.event_id}</div>
                            <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                              {req.studio_name || req.photographer_name || req.photographer_id}
                            </div>
                          </td>
                          <td>
                            <span style={{ fontWeight: 600 }}>{req.photo_count || 1} photo(s)</span>
                          </td>
                          <td>
                            <strong style={{ color: '#34D399', fontFamily: 'var(--font-mono)' }}>
                              {formatPaiseToInr(req.expected_amount_paise)}
                            </strong>
                          </td>
                          <td>
                            <span className={`badge-status ${req.status.toLowerCase()}`}>
                              {req.status}
                            </span>
                          </td>
                          <td style={{ fontSize: '0.75rem', color: '#94A3B8', whiteSpace: 'nowrap' }}>
                            <div>Created: {formatEpochMs(req.created_at)}</div>
                            <div>Expires: {formatEpochMs(req.expires_at)}</div>
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                            {req.matched_txn_id ? (
                              <span style={{ color: '#34D399' }}>{req.matched_txn_id}</span>
                            ) : (
                              <span style={{ color: '#64748B' }}>—</span>
                            )}
                          </td>
                          <td>
                            <button
                              className="btn-sm"
                              onClick={() => fetchPaymentRequest(req.id)}
                              title="Open live status modal"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Sub-Tab 2: Processed Transactions Table */}
            {demoInspectionTab === 'transactions' && (
              <div className="demo-table-wrapper">
                {transactionsLoading ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                    Loading transactions from D1...
                  </div>
                ) : transactions.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                    No processed transactions recorded yet.
                  </div>
                ) : (
                  <table className="demo-table">
                    <thead>
                      <tr>
                        <th>Bank Txn ID (UTR)</th>
                        <th>Photographer</th>
                        <th>Amount (INR)</th>
                        <th>Outcome</th>
                        <th>Matched Request</th>
                        <th>Sender Address</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tx) => (
                        <tr key={tx.bank_txn_id}>
                          <td>
                            <strong style={{ color: '#F1F5F9', fontFamily: 'var(--font-mono)' }}>
                              {tx.bank_txn_id}
                            </strong>
                          </td>
                          <td>
                            <div>{tx.studio_name || tx.photographer_name || tx.photographer_id}</div>
                          </td>
                          <td>
                            <strong style={{ color: '#34D399', fontFamily: 'var(--font-mono)' }}>
                              {formatPaiseToInr(tx.amount_paise)}
                            </strong>
                          </td>
                          <td>
                            <span className={`badge-outcome ${tx.outcome.toLowerCase()}`}>
                              {tx.outcome}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                            {tx.matched_short_ref ? (
                              <span style={{ color: '#38BDF8' }}>{tx.matched_short_ref}</span>
                            ) : tx.matched_request_id ? (
                              <span>{tx.matched_request_id}</span>
                            ) : (
                              <span style={{ color: '#64748B' }}>—</span>
                            )}
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: '#94A3B8' }}>
                            {tx.sender_address || '—'}
                          </td>
                          <td style={{ fontSize: '0.75rem', color: '#94A3B8', whiteSpace: 'nowrap' }}>
                            {formatEpochMs(tx.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Sub-Tab 3: Email Audit Logs Table */}
            {demoInspectionTab === 'audit' && (
              <div className="demo-table-wrapper">
                {auditLogsLoading ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                    Loading email audit logs...
                  </div>
                ) : auditLogs.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                    No email audit logs recorded.
                  </div>
                ) : (
                  <table className="demo-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Recipient (Photographer)</th>
                        <th>Sender Address</th>
                        <th>Auth Check</th>
                        <th>Decision</th>
                        <th>Parsed UTR &amp; Amount</th>
                        <th>Decision Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td style={{ whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: '#94A3B8' }}>
                            {formatEpochMs(log.received_at)}
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)' }}>{log.recipient_address}</td>
                          <td style={{ fontFamily: 'var(--font-mono)' }}>{log.sender_address}</td>
                          <td>
                            <span style={{ color: log.auth_check_passed ? '#34D399' : '#F87171', fontWeight: 700 }}>
                              {log.auth_check_passed ? '✓ PASS' : '✕ FAIL'}
                            </span>
                          </td>
                          <td>
                            <span className="badge-status" style={{ background: 'rgba(255,255,255,0.06)' }}>
                              {log.decision}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                            {log.parsed_txn_id ? (
                              <span>
                                {log.parsed_txn_id}
                                {log.parsed_amount_paise ? ` (${formatPaiseToInr(log.parsed_amount_paise)})` : ''}
                              </span>
                            ) : (
                              <span style={{ color: '#64748B' }}>—</span>
                            )}
                          </td>
                          <td style={{ fontSize: '0.75rem', color: '#94A3B8', maxWidth: '320px' }}>
                            {log.decision_reason}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* PHASE 3: DEDICATED DIRECT UPI CHECKOUT & LIVE 5-MINUTE STATUS MODAL */}
      {activePayment && (
        <div className="modal-overlay" onClick={handleClosePaymentModal}>
          <div className="payment-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800 }}>⚡ Direct UPI Checkout</h3>
                <span className={`payment-status-pill ${activePayment.request.status.toLowerCase()}`}>
                  {activePayment.request.status === 'PENDING' && '● 5-Min Window Active'}
                  {activePayment.request.status === 'SUCCESS' && '✓ Payment Verified & Unlocked'}
                  {activePayment.request.status === 'EXPIRED' && '✕ Window Expired'}
                  {activePayment.request.status === 'LATE_PAYMENT_FLAGGED' && '⚠ Late Payment Flagged'}
                </span>
              </div>
              <button className="modal-close" onClick={handleClosePaymentModal}>✕</button>
            </div>

            {/* Zero Payment Gateway Settlement Banner */}
            <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.35)', borderRadius: '12px', padding: '0.85rem 1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span style={{ fontSize: '1.2rem' }}>🛡️</span>
              <p style={{ color: '#D1FAE5', fontSize: '0.82rem', margin: 0 }}>
                <strong>Zero Payment Gateway Intermediary:</strong> 100% of your payment is transferred directly into <strong>{activePayment.upi.payeeName}</strong>&apos;s bank account (<code>{activePayment.upi.payeeVpa}</code>).
              </p>
            </div>

            {paymentError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #EF4444', color: '#FCA5A5', padding: '0.85rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem' }}>
                ⚠ {paymentError}
              </div>
            )}

            {/* Main Checkout Layout Grid */}
            <div className="payment-layout-grid">
              {/* Left Column: QR Code & Mobile Intent */}
              <div className="qr-card-container">
                {activePayment.request.status === 'PENDING' && (
                  <div className={`countdown-timer-badge ${liveRemainingMs < 60000 ? 'expired' : 'active'}`}>
                    <span>⏱️</span>
                    <span>{formatCountdown(liveRemainingMs)}</span>
                  </div>
                )}

                <div className="qr-canvas-wrap">
                  <canvas ref={qrCanvasRef} />
                </div>

                <div style={{ fontSize: '0.78rem', color: '#94A3B8', marginBottom: '0.5rem' }}>
                  Scan with GPay, PhonePe, Paytm, BHIM, or any UPI App
                </div>

                {activePayment.request.status === 'PENDING' && (
                  <>
                    <a href={activePayment.upi.uri} className="btn-upi-intent">
                      <span>📱 Pay via Mobile UPI App</span>
                    </a>

                    <button
                      className="btn-sm"
                      style={{ marginTop: '0.75rem', width: '100%', borderColor: 'rgba(239, 68, 68, 0.4)', color: '#F87171' }}
                      onClick={handleSimulateExpiry}
                      title="Test Helper: Immediately expires this request without waiting 5 minutes"
                    >
                      ⚡ Simulate 5-Min Expiry (Test)
                    </button>
                  </>
                )}
              </div>

              {/* Right Column: Transaction Details, Copy Actions & Live Status */}
              <div>
                <div className="copy-field-row">
                  <div>
                    <div className="copy-field-label">Reference Code (Crucial for Bank Match):</div>
                    <div className="copy-field-val" style={{ color: '#38BDF8', fontSize: '1.05rem' }}>
                      {activePayment.upi.shortRef}
                    </div>
                  </div>
                  <button
                    className="copy-btn"
                    onClick={() => copyToClipboard(activePayment.upi.shortRef, 'ref')}
                  >
                    {copySuccessField === 'ref' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>

                <div className="copy-field-row">
                  <div>
                    <div className="copy-field-label">Photographer UPI ID:</div>
                    <div className="copy-field-val" style={{ color: '#34D399' }}>
                      {activePayment.upi.payeeVpa}
                    </div>
                  </div>
                  <button
                    className="copy-btn"
                    onClick={() => copyToClipboard(activePayment.upi.payeeVpa, 'vpa')}
                  >
                    {copySuccessField === 'vpa' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>

                <div className="copy-field-row">
                  <div>
                    <div className="copy-field-label">Exact Amount:</div>
                    <div className="copy-field-val" style={{ color: '#F59E0B', fontSize: '1.1rem' }}>
                      {activePayment.upi.formattedAmount}{' '}
                      <span style={{ fontSize: '0.75rem', color: '#94A3B8', fontWeight: 500 }}>
                        ({activePayment.upi.amountPaise} paise)
                      </span>
                    </div>
                  </div>
                  <button
                    className="copy-btn"
                    onClick={() => copyToClipboard((activePayment.upi.amountPaise / 100).toFixed(2), 'amount')}
                  >
                    {copySuccessField === 'amount' ? '✓ Copied' : 'Copy'}
                  </button>
                </div>

                {/* Status-specific State Banners */}
                {activePayment.request.status === 'PENDING' && (
                  <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '14px', padding: '1rem', marginTop: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
                      <div className="status-dot" />
                      <h4 style={{ color: '#93C5FD', fontSize: '0.88rem', fontWeight: 700 }}>
                        Awaiting Inbound Bank Credit Notification
                      </h4>
                    </div>
                    <p style={{ color: '#CBD5E1', fontSize: '0.78rem', lineHeight: 1.5 }}>
                      When you send the UPI payment, your bank alerts the photographer&apos;s verified inbox.
                      Cloudflare Email Routing validates SPF/DKIM and matches your reference code (<code>{activePayment.upi.shortRef}</code>).
                      This page auto-refreshes every 2.5 seconds.
                    </p>
                    <button
                      className="btn-simulate-order-payment"
                      onClick={async () => {
                        const u = Date.now().toString().slice(-10);
                        const amtStr = (activePayment.request.expected_amount_paise / 100).toFixed(2);
                        const photog = photographers.find((p) => p.id === activePayment.request.photographer_id);
                        const forwardEmail = photog?.forward_email || 'p1-rohan@pay.kwikframe.example';
                        const rawEmail = [
                          'From: HDFC Bank <alerts@hdfcbank.com>',
                          `To: ${forwardEmail}`,
                          `Subject: Bank Alert: UPI Credit of Rs ${amtStr}`,
                          'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass; dmarc=pass',
                          '',
                          `Dear Customer, Rs ${amtStr} credited via UPI. Ref No: KF${u}. Remarks: ${activePayment.upi.shortRef}.`,
                        ].join('\r\n');

                        await fetch('/api/email/simulate', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ rawEmail }),
                        });
                        fetchPaymentRequest(activePayment.request.id, true);
                        fetchHealth();
                      }}
                    >
                      ⚡ Instant Simulate Bank Payment for this Order (Test)
                    </button>
                  </div>
                )}

                {activePayment.request.status === 'EXPIRED' && (
                  <div className="expired-banner">
                    <h4 style={{ color: '#FCA5A5', fontSize: '0.95rem', fontWeight: 800, marginBottom: '0.4rem' }}>
                      ✕ 5-Minute Payment Window Elapsed
                    </h4>
                    <p style={{ color: '#E2E8F0', fontSize: '0.8rem', lineHeight: 1.5, marginBottom: '1rem' }}>
                      Each direct UPI checkout expires strictly after 5 minutes (300,000 ms) to guarantee zero bank reconciliation ambiguity. Late payments made after window expiration will not automatically unlock this request.
                    </p>
                    <button
                      className="btn-checkout"
                      style={{ background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', fontSize: '0.88rem', padding: '0.65rem 1.25rem' }}
                      onClick={handleInitiatePayment}
                    >
                      ↻ Generate Fresh 5-Min Payment Request
                    </button>
                  </div>
                )}

                {activePayment.request.status === 'LATE_PAYMENT_FLAGGED' && (
                  <div className="expired-banner" style={{ borderColor: 'rgba(245, 158, 11, 0.4)', background: 'rgba(245, 158, 11, 0.1)' }}>
                    <h4 style={{ color: '#FBBF24', fontSize: '0.95rem', fontWeight: 800, marginBottom: '0.4rem' }}>
                      ⚠ Late Payment Flagged (&gt; 5 Minutes)
                    </h4>
                    <p style={{ color: '#FEF3C7', fontSize: '0.8rem', lineHeight: 1.5, marginBottom: '0.75rem' }}>
                      A bank notification arrived after the 5-minute checkout window elapsed. Under Celebrare&apos;s strict anti-reconciliation policy, photos remain locked and the transaction was recorded with outcome <code>LATE_NO_UNLOCK</code>.
                    </p>
                  </div>
                )}

                {activePayment.request.status === 'SUCCESS' && (
                  <div className="success-banner">
                    <h4 style={{ color: '#34D399', fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.4rem' }}>
                      ✓ Payment Confirmed via Bank Alert!
                    </h4>
                    <p style={{ color: '#D1FAE5', fontSize: '0.82rem', lineHeight: 1.5 }}>
                      Bank UTR transaction has been verified against Cloudflare D1. All {activePayment.unlockedPhotos.length} high-resolution photos have been permanently unlocked!
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Photos in this Request: Unlocked High-Res vs Locked Previews */}
            <div style={{ marginTop: '2rem', borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>
                  Photos in this Request ({activePayment.selectedPhotos.length})
                </h4>
                <span style={{ fontSize: '0.78rem', color: activePayment.request.status === 'SUCCESS' ? '#34D399' : '#94A3B8' }}>
                  {activePayment.request.status === 'SUCCESS' ? '✓ High-Res Downloads Ready' : '🔒 High-Res Locked Until Payment'}
                </span>
              </div>

              {activePayment.request.status === 'SUCCESS' ? (
                <div className="unlocked-photos-grid">
                  {activePayment.unlockedPhotos.map((photo) => (
                    <div key={photo.id} className="unlocked-photo-card">
                      <img src={photo.preview_url} alt={photo.title} />
                      <div className="unlocked-photo-info">
                        <strong style={{ fontSize: '0.82rem' }}>{photo.title}</strong>
                        <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{photo.tag_or_bib}</span>
                        <a
                          href={photo.highres_url}
                          download={`${photo.id}_highres.svg`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-download-highres"
                        >
                          ⬇ Download Full High-Res
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '0.75rem' }}>
                  {activePayment.selectedPhotos.map((photo) => (
                    <div key={photo.id} style={{ background: '#0B0F19', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <img src={photo.preview_url} alt={photo.title} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block' }} />
                      <div style={{ padding: '6px', fontSize: '0.72rem' }}>
                        <div style={{ fontWeight: 600, color: '#F1F5F9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{photo.title}</div>
                        <div style={{ color: '#38BDF8', fontFamily: 'var(--font-mono)' }}>{photo.tag_or_bib}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Photo Zoom Preview */}
      {previewModalPhoto && (
        <div className="modal-overlay" onClick={() => setPreviewModalPhoto(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{previewModalPhoto.title}</h3>
                <p style={{ color: '#94A3B8', fontSize: '0.85rem' }}>Bib/Tag: {previewModalPhoto.tag_or_bib}</p>
              </div>
              <button className="modal-close" onClick={() => setPreviewModalPhoto(null)}>✕</button>
            </div>

            <div className="toggle-group">
              <button
                className={`toggle-btn ${previewModalMode === 'preview' ? 'active' : ''}`}
                onClick={() => setPreviewModalMode('preview')}
              >
                🔒 Watermarked Preview
              </button>
              <button
                className={`toggle-btn ${previewModalMode === 'highres' ? 'active' : ''}`}
                onClick={() => setPreviewModalMode('highres')}
              >
                ✓ Unlocked High-Res Original
              </button>
            </div>

            <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
              <img
                src={previewModalMode === 'preview' ? previewModalPhoto.preview_url : previewModalPhoto.highres_url}
                alt={previewModalPhoto.title}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Raw Health JSON Viewer */}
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
