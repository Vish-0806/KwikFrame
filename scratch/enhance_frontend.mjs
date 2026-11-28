import fs from 'fs';
import path from 'path';

const appPath = path.resolve('src/client/App.tsx');
let appContent = fs.readFileSync(appPath, 'utf8');

// 1. Update lucide-react imports if needed
if (!appContent.includes('BookOpen,')) {
  appContent = appContent.replace(
    "  CheckCheck,\n} from 'lucide-react';",
    "  CheckCheck,\n  BookOpen,\n  Send,\n  Mail,\n} from 'lucide-react';"
  );
}

// 2. Add verification state if not already present
if (!appContent.includes('const [manualUtr, setManualUtr] = useState')) {
  const stateTarget = "  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);";
  const stateReplacement = `  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Active Payment Verification & Download Hub State
  const [manualUtr, setManualUtr] = useState('');
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(null);
  const [guestReceiptEmail, setGuestReceiptEmail] = useState('');
  const [receiptEmailSent, setReceiptEmailSent] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [showArchitectureModal, setShowArchitectureModal] = useState(false);`;
  
  appContent = appContent.replace(stateTarget, stateReplacement);
}

// 3. Update default allowed senders in onboarding
appContent = appContent.replace(
  "useState('alerts@hdfcbank.com, instalerts@hdfcbank.net')",
  "useState('alerts@hdfcbank.com, instalerts@hdfcbank.net, alerts@icicibank.com, donotreply@sbi.co.in, alert@axisbank.com')"
);

// 4. Update handleClosePaymentModal
const closeTarget = `  const handleClosePaymentModal = () => {
    setActivePayment(null);
    setPaymentError(null);
    const cleanUrl = window.location.pathname;
    window.history.pushState(null, '', cleanUrl);
  };`;

const closeReplacement = `  const handleClosePaymentModal = () => {
    setActivePayment(null);
    setPaymentError(null);
    setManualUtr('');
    setVerificationNotice(null);
    setGuestReceiptEmail('');
    setReceiptEmailSent(false);
    setDownloadNotice(null);
    const cleanUrl = window.location.pathname;
    window.history.pushState(null, '', cleanUrl);
  };

  // Verify payment via simulated bank alert email (1-Click or Manual Real UTR)
  const handleVerifyPayment = async (customUtr?: string) => {
    if (!activePayment) return;
    setIsVerifyingPayment(true);
    setVerificationNotice(null);

    try {
      const photog = photographers.find((p) => p.id === activePayment.request.photographer_id);
      const forwardEmail = photog?.forward_email || 'p1-rohan@pay.kwikframe.example';
      
      let senderEmail = 'alerts@hdfcbank.com';
      if (photog?.allowed_senders && photog.allowed_senders.length > 0) {
        senderEmail = photog.allowed_senders[0];
      } else if (photog?.allowed_senders_json) {
        try {
          const parsed = JSON.parse(photog.allowed_senders_json);
          if (Array.isArray(parsed) && parsed.length > 0) senderEmail = parsed[0];
        } catch {
          // fallback
        }
      }

      const inputUtr = (typeof customUtr === 'string' ? customUtr : manualUtr).trim();
      const finalUtr = inputUtr || \`433\${Date.now().toString().slice(-9)}\`;
      const amtStr = (activePayment.request.expected_amount_paise / 100).toFixed(2);

      const rawEmail = [
        \`From: Bank Alerts <\${senderEmail}>\`,
        \`To: \${forwardEmail}\`,
        \`Subject: Bank Alert: UPI Credit of Rs \${amtStr}\`,
        'Authentication-Results: mx.cloudflare.net; spf=pass; dkim=pass; dmarc=pass',
        '',
        \`Dear Customer, Rs \${amtStr} credited to your account via UPI. Ref No: \${finalUtr}. Remarks: \${activePayment.upi.shortRef}. Date: \${new Date().toISOString().slice(0, 10)}.\`,
      ].join('\\r\\n');

      const res = await fetch('/api/email/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawEmail }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || 'Verification failed');
      }

      await fetchPaymentRequest(activePayment.request.id, true);
      await fetchHealth();
      await fetchTransactions();
      await fetchAuditLogs();

      setVerificationNotice(\`Payment verified successfully with UTR \${finalUtr}! Photos are unlocked.\`);
    } catch (err: unknown) {
      setVerificationNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setIsVerifyingPayment(false);
    }
  };

  // Download all unlocked high-res photos
  const handleDownloadAll = () => {
    if (!activePayment?.unlockedPhotos || activePayment.unlockedPhotos.length === 0) return;
    setDownloadNotice(\`Downloading all \${activePayment.unlockedPhotos.length} high-resolution photos...\`);
    activePayment.unlockedPhotos.forEach((photo, idx) => {
      setTimeout(() => {
        const link = document.createElement('a');
        link.href = photo.highres_url;
        link.download = \`\${photo.id}_highres.svg\`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }, idx * 250);
    });
    setTimeout(() => {
      setDownloadNotice(\`All \${activePayment.unlockedPhotos.length} high-resolution photos downloaded!\`);
    }, activePayment.unlockedPhotos.length * 250 + 600);
  };

  // Send unlocked photos & receipt to guest email
  const handleSendReceiptEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestReceiptEmail.trim()) return;
    setReceiptEmailSent(true);
  };`;

if (appContent.includes(closeTarget)) {
  appContent = appContent.replace(closeTarget, closeReplacement);
}

// 5. Add Architecture Decisions button in header
const headerTelemetryTarget = `          <div className="header-telemetry">
            <div className="telemetry-pill" onClick={() => setShowJsonModal(true)} title="Click to view live D1 JSON health">`;

const headerTelemetryReplacement = `          <div className="header-telemetry">
            <button className="header-doc-btn" onClick={() => setShowArchitectureModal(true)} title="View Architecture & Engineering Decisions">
              <BookOpen size={14} />
              <span>Architecture Decisions</span>
            </button>
            <div className="telemetry-pill" onClick={() => setShowJsonModal(true)} title="Click to view live D1 JSON health">`;

if (appContent.includes(headerTelemetryTarget)) {
  appContent = appContent.replace(headerTelemetryTarget, headerTelemetryReplacement);
}

// 6. Add Architecture button in Hero section
const heroPillTarget = `              <div className="hero-trust-badges">
                <div className="hero-trust-badge">
                  <ShieldCheck size={14} />
                  <span>0% Payment Gateway Intermediary</span>
                </div>
                <div className="hero-trust-badge">
                  <Clock size={14} />
                  <span>5-Minute Single-Guest TTL</span>
                </div>
                <div className="hero-trust-badge">
                  <CheckCircle2 size={14} />
                  <span>Bank-Email DKIM/SPF Verified</span>
                </div>
              </div>`;

const heroPillReplacement = `              <div className="hero-trust-badges">
                <div className="hero-trust-badge">
                  <ShieldCheck size={14} />
                  <span>0% Payment Gateway Intermediary</span>
                </div>
                <div className="hero-trust-badge">
                  <Clock size={14} />
                  <span>5-Minute Single-Guest TTL</span>
                </div>
                <div className="hero-trust-badge">
                  <CheckCircle2 size={14} />
                  <span>Bank-Email DKIM/SPF Verified</span>
                </div>
                <button type="button" className="hero-trust-badge interactive" onClick={() => setShowArchitectureModal(true)}>
                  <BookOpen size={14} />
                  <span>Architecture Decisions &amp; Zero-Gateway Model &rarr;</span>
                </button>
              </div>`;

if (appContent.includes(heroPillTarget)) {
  appContent = appContent.replace(heroPillTarget, heroPillReplacement);
}

fs.writeFileSync(appPath, appContent, 'utf8');
console.log('App.tsx part 1 updated successfully!');
