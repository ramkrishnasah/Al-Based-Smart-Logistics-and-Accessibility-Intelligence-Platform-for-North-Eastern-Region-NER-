import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  CreditCard,
  Globe,
  History,
  Hospital,
  LocateFixed,
  MapPin,
  MessageSquareWarning,
  Navigation,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import NerMap from '../components/NerMap';

const STATES = [
  'Assam',
  'Arunachal Pradesh',
  'Meghalaya',
  'Nagaland',
  'Manipur',
  'Mizoram',
  'Tripura',
  'Sikkim',
];

const LANG_COPY = {
  en: {
    name: 'English',
    title: 'Citizen & Customer Portal',
    subtitle: 'Book parcels, track deliveries, check road status & raise alerts across 8 NER states',
    bookBtn: 'Book Delivery',
    emergencyBtn: 'Report Emergency',
  },
  hi: {
    name: 'हिन्दी (Hindi)',
    title: 'नागरिक एवं ग्राहक पोर्टल',
    subtitle: 'पार्सल बुक करें, लाइव ट्रैकिंग देखें, सड़क स्थिति जांचें और आपातकालीन सूचना दें',
    bookBtn: 'डिलीवरी बुक करें',
    emergencyBtn: 'आपातकालीन सूचना',
  },
  ne: {
    name: 'नेपाली (Nepali)',
    title: 'नागरिक तथा ग्राहक पोर्टल',
    subtitle: 'पार्सल बुक गर्नुहोस्, लाइभ ट्र्याकिङ हेर्नुहोस्, सडक अवस्था जाँच्नुहोस् र आपतकालीन सूचना दिनुहोस्',
    bookBtn: 'डेलिभरी बुक गर्नुहोस्',
    emergencyBtn: 'आपतकालीन सूचना',
  },
  bn: {
    name: 'বাংলা (Bengali)',
    title: 'নাগরিক ও গ্রাহক পোর্টাল',
    subtitle: 'পার্সেল বুক করুন, লাইভ ট্র্যাক করুন, রাস্তার অবস্থা দেখুন ও জরুরি রিপোর্ট দিন',
    bookBtn: 'ডেলিভারি বুক করুন',
    emergencyBtn: 'জরুরি রিপোর্ট',
  },
  bho: {
    name: 'भोजपुरी (Bhojpuri)',
    title: 'नागरिक आ ग्राहक पोर्टल',
    subtitle: 'पार्सल बुक करीं, लाइव ट्रैकिंग देखीं, सड़क के हाल जानीं आ इमरजेंसी सूचना दीं',
    bookBtn: 'डिलीवरी बुक करीं',
    emergencyBtn: 'इमरजेंसी सूचना',
  },
};

const USE_CASES = [
  { id: 'CUS-01', name: 'User Registration', desc: 'Register using mobile, email or OTP', tab: 'profile' },
  { id: 'CUS-02', name: 'Login / Authentication', desc: 'Secure login to dashboard', tab: 'profile' },
  { id: 'CUS-03', name: 'Profile Management', desc: 'Name, address & contact details', tab: 'profile' },
  { id: 'CUS-04', name: 'Create Delivery Request', desc: 'Book parcel or goods transport', tab: 'book' },
  { id: 'CUS-05', name: 'Pickup Location', desc: 'GPS or hub map selection', tab: 'book' },
  { id: 'CUS-06', name: 'Delivery Location', desc: 'Destination hub & address', tab: 'book' },
  { id: 'CUS-07', name: 'Live Tracking', desc: 'Track vehicle & delivery status', tab: 'overview' },
  { id: 'CUS-08', name: 'Estimated Delivery Time', desc: 'View live ETA readout', tab: 'overview' },
  { id: 'CUS-09', name: 'Delivery Notifications', desc: 'Pickup, delay & delivery alerts', tab: 'overview' },
  { id: 'CUS-10', name: 'Delivery History', desc: 'View previous deliveries', tab: 'history' },
  { id: 'CUS-11', name: 'Payment Management', desc: 'View charges & payment status', tab: 'history' },
  { id: 'CUS-12', name: 'Complaint Registration', desc: 'Damaged, missing or delayed goods', tab: 'complaints' },
  { id: 'CUS-13', name: 'Feedback & Rating', desc: 'Rate driver & service', tab: 'complaints' },
  { id: 'CUS-14', name: 'Emergency Reporting', desc: 'Road blockage or accident alert', action: 'emergency' },
  { id: 'CUS-15', name: 'Accessibility Request', desc: 'Accessible pickup/drop support', tab: 'book' },
  { id: 'CUS-16', name: 'Language Selection', desc: 'Regional language switcher', tab: 'overview' },
  { id: 'CUS-17', name: 'Service Availability', desc: 'Check delivery coverage in area', tab: 'overview' },
];

export default function CitizenPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview'); // overview | book | history | complaints | profile
  const [lang, setLang] = useState(user?.preferredLanguage || 'en');
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState('');

  // Live data
  const [summary, setSummary] = useState({ shipments: [], complaints: [], feedback: [], notifications: [], emergenciesCount: 0 });
  const [network, setNetwork] = useState(null);
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [scores, setScores] = useState([]);

  // Track widget (CUS-07, CUS-08)
  const [code, setCode] = useState('SHP-101');
  const [tracked, setTracked] = useState(null);
  const [trackErr, setTrackErr] = useState('');

  // Filters
  const [facFilter, setFacFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('All');
  const [serviceNode, setServiceNode] = useState('GHY');

  // Book delivery form (CUS-04, CUS-05, CUS-06, CUS-11, CUS-15)
  const [bookForm, setBookForm] = useState({
    title: '',
    origin: 'GHY',
    destination: 'SIL',
    deliveryAddress: '',
    weightKg: 25,
    category: 'parcel',
    phone: user?.phone || '',
    paymentMethod: 'upi',
    accessibilitySupport: false,
    accessibilityNotes: '',
  });
  const [pickupCoords, setPickupCoords] = useState(null);
  const [bookingBusy, setBookingBusy] = useState(false);

  // Complaint form (CUS-12)
  const [compForm, setCompForm] = useState({
    shipmentId: 'SHP-101',
    category: 'delayed',
    description: '',
    contact: user?.email || '',
  });

  // Feedback form (CUS-13)
  const [fbForm, setFbForm] = useState({
    shipmentId: 'SHP-101',
    driverName: '',
    rating: 5,
    comment: '',
  });

  // Emergency modal (CUS-14)
  const [emModalOpen, setEmModalOpen] = useState(false);
  const [emForm, setEmForm] = useState({
    title: '',
    state: user?.state || 'Assam',
    type: 'road_blockage',
    location: '',
    details: '',
  });

  // Profile form (CUS-03)
  const [profForm, setProfForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    state: user?.state || 'Assam',
    preferredLanguage: lang,
  });

  useEffect(() => {
    setProfForm({
      name: user?.name || '',
      phone: user?.phone || '',
      address: user?.address || '',
      state: user?.state || 'Assam',
      preferredLanguage: user?.preferredLanguage || lang,
    });
  }, [user]);

  const showToast = (msg) => {
    setToast(msg);
    setErrorMsg('');
    setTimeout(() => setToast((t) => (t === msg ? '' : t)), 4000);
  };

  const loadAll = useCallback(async ({ manual = false, trackCodeOverride } = {}) => {
    setRefreshing(true);
    try {
      const [sum, acc, gis] = await Promise.all([
        api.getCitizenSummary(),
        api.getAccessibility('All'),
        api.getGisNetwork(1),
      ]);
      setSummary(sum);
      setFacilities(acc.facilities || []);
      setScores(acc.locations || acc.scores || []);
      setNetwork(gis);
      setEdges(gis.edges || []);
      setNodes(gis.nodes || []);
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastSynced(stamp);
      if (trackCodeOverride) {
        try {
          const tr = await api.trackShipment(trackCodeOverride);
          setTracked(tr.shipment);
          setTrackErr('');
        } catch (trErr) {
          setTracked(null);
          setTrackErr(trErr.message);
        }
      }
      if (manual) {
        setToast(`Live data refreshed at ${stamp}`);
        setErrorMsg('');
        setTimeout(() => setToast((t) => (t === `Live data refreshed at ${stamp}` ? '' : t)), 3500);
      }
    } catch (err) {
      console.error(err);
      if (manual) setErrorMsg(err.message || 'Failed to refresh live data.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleTrack = useCallback(
    async (override) => {
      const query = (override ?? code).trim();
      if (!query) return;
      setTrackErr('');
      try {
        const res = await api.trackShipment(query);
        setTracked(res.shipment);
      } catch (err) {
        setTracked(null);
        setTrackErr(err.message);
      }
    },
    [code]
  );

  // Initial load once on mount (fixes reset bug while typing in Track Parcel)
  useEffect(() => {
    loadAll({ trackCodeOverride: 'SHP-101' });
  }, [loadAll]);

  // Live auto-refresh every 20s
  useEffect(() => {
    const timer = setInterval(() => {
      loadAll();
    }, 20000);
    return () => clearInterval(timer);
  }, [loadAll]);

  const t = LANG_COPY[lang] || LANG_COPY.en;
  const nodeName = (id) => nodes.find((n) => n.id === id)?.name || id;

  // Derived widget metrics
  const shipments = summary.shipments || [];
  const activeShipments = useMemo(
    () => shipments.filter((s) => s.status === 'in_transit' || s.status === 'pending' || s.status === 'delayed'),
    [shipments]
  );
  const pendingPayments = useMemo(
    () => shipments.filter((s) => s.paymentStatus !== 'paid'),
    [shipments]
  );
  const pendingAmount = pendingPayments.reduce((acc, s) => acc + (Number(s.paymentAmount) || 0), 0);
  const openComplaints = (summary.complaints || []).filter((c) => c.status !== 'resolved').length;

  const etaLabel = useMemo(() => {
    if (!tracked?.eta) return '—';
    const diffMs = new Date(tracked.eta).getTime() - Date.now();
    if (tracked.status === 'delivered') return 'Delivered';
    if (Number.isNaN(diffMs) || diffMs <= 0) return 'Arriving soon';
    const hrs = Math.floor(diffMs / 3600000);
    const mins = Math.round((diffMs % 3600000) / 60000);
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }, [tracked]);

  // Estimate delivery charge on Booking tab
  const estimatedCharge = useMemo(() => {
    const base = 120;
    const estKm = bookForm.origin === bookForm.destination ? 0 : 240;
    const wFee = Math.round(Math.max(1, Number(bookForm.weightKg) || 10) * 2.2);
    return base + Math.round(estKm * 4.5) + wFee;
  }, [bookForm.origin, bookForm.destination, bookForm.weightKg]);

  // Service availability check (CUS-17)
  const selectedServiceInfo = useMemo(() => {
    const node = nodes.find((n) => n.id === serviceNode);
    const connectedEdges = edges.filter((e) => e.from === serviceNode || e.to === serviceNode);
    const blockedCount = connectedEdges.filter((e) => e.status === 'blocked').length;
    const openCount = connectedEdges.length - blockedCount;
    const scoreObj = scores.find((s) => s.nodeId === serviceNode);
    const available = connectedEdges.length === 0 ? true : openCount > 0;
    return {
      node,
      openCount,
      totalCount: connectedEdges.length,
      blockedCount,
      score: scoreObj?.overallScore ?? null,
      available,
    };
  }, [nodes, edges, scores, serviceNode]);

  const filteredFac = facilities.filter((f) => {
    if (facFilter !== 'all' && f.type !== facFilter) return false;
    if (stateFilter !== 'All' && f.state !== stateFilter) return false;
    return true;
  });

  // GPS pickup button (CUS-05)
  function capturePickupGps() {
    if (!navigator.geolocation) {
      setErrorMsg('Browser GPS is not available on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: +pos.coords.latitude.toFixed(5),
          lng: +pos.coords.longitude.toFixed(5),
        };
        setPickupCoords(coords);
        showToast(`Pickup GPS pinned at ${coords.lat}, ${coords.lng}.`);
      },
      () => {
        setErrorMsg('Location permission denied. You can still select a pickup hub below.');
      },
      { timeout: 6000 }
    );
  }

  async function handleBookSubmit(e) {
    e.preventDefault();
    setBookingBusy(true);
    setErrorMsg('');
    try {
      const res = await api.createDeliveryRequest({
        ...bookForm,
        pickupCoords,
      });
      const created = res.shipment;
      showToast(`Delivery booked: ${created.id} (${created.trackingCode}) — ₹${created.paymentAmount}.`);
      setCode(created.id);
      setBookForm((f) => ({ ...f, title: '', deliveryAddress: '', accessibilityNotes: '' }));
      await loadAll();
      await handleTrack(created.id);
      setTab('history');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setBookingBusy(false);
    }
  }

  async function handlePayNow(id) {
    try {
      await api.payShipment(id, 'upi');
      showToast(`Payment completed for ${id}.`);
      await loadAll();
      if (tracked?.id === id) await handleTrack(id);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleComplaintSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    try {
      const res = await api.createComplaint(compForm);
      showToast(`Complaint ${res.complaint.id} registered and sent to support.`);
      setCompForm((f) => ({ ...f, description: '' }));
      await loadAll();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleFeedbackSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    try {
      await api.submitFeedback(fbForm);
      showToast(`Thanks! Rated ${fbForm.rating}/5 stars.`);
      setFbForm((f) => ({ ...f, comment: '' }));
      await loadAll();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleEmergencySubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    try {
      const res = await api.reportCitizenEmergency(emForm);
      showToast(`Emergency ${res.emergency.id} reported to response teams.`);
      setEmModalOpen(false);
      setEmForm({ title: '', state: user?.state || 'Assam', type: 'road_blockage', location: '', details: '' });
      await loadAll();
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Please sign in from the Home Page to update your saved profile.');
      return;
    }
    try {
      await api.updateCitizenProfile(profForm);
      setLang(profForm.preferredLanguage || 'en');
      showToast('Profile and language preferences saved.');
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Clean Header + Language Switcher (CUS-16) + Emergency Button (CUS-14) */}
      <div className="flex justify-between items-start flex-wrap gap-3">
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#18212f', letterSpacing: '-0.02em' }}>
            {t.title}
          </h2>
          <p className="muted text-sm" style={{ marginTop: 3 }}>
            {user ? `Welcome, ${user.name} · ` : ''}{t.subtitle}
            {lastSynced && (
              <span className="mono" style={{ marginLeft: 8, fontSize: 11.5, color: '#0f766e', fontWeight: 600 }}>
                ● Live · Synced {lastSynced}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1" style={{ background: '#ffffff', border: '1px solid #d0d5dd', borderRadius: 8, padding: '4px 8px' }}>
            <Globe size={14} color="#0f766e" />
            <select
              aria-label="Select regional language"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 12.5, fontWeight: 600, color: '#18212f', cursor: 'pointer' }}
            >
              {Object.entries(LANG_COPY).map(([k, v]) => (
                <option key={k} value={k}>{v.name}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => loadAll({ manual: true, trackCodeOverride: code.trim() || undefined })}
            disabled={refreshing}
          >
            <RefreshCw size={13} className={refreshing ? 'gov-spin-slow' : ''} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setTab('book')}>
            <Plus size={13} /> {t.bookBtn}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#be123c', color: '#ffffff', border: 'none' }}
            onClick={() => setEmModalOpen(true)}
          >
            <AlertTriangle size={13} /> {t.emergencyBtn}
          </button>
        </div>
      </div>

      {toast && <div className="ops-toast"><span>{toast}</span><button type="button" onClick={() => setToast('')} style={{ border: 'none', background: 'transparent', color: '#0f766e', cursor: 'pointer', fontWeight: 700 }}>Dismiss</button></div>}
      {errorMsg && <div className="alert-banner">{errorMsg}</div>}

      {/* 6 Main Dashboard Widgets */}
      <div className="ops-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <button type="button" onClick={() => setTab('history')} className="ops-kpi" style={{ '--kpi-accent': '#1d4ed8', '--kpi-soft': '#eff6ff', textAlign: 'left', cursor: 'pointer' }}>
          <div className="ops-kpi-top">
            <div><span className="ops-kpi-label">Active Deliveries</span><span className="ops-kpi-role">CUS-07 · Live</span></div>
            <span className="ops-kpi-icon"><Package size={17} /></span>
          </div>
          <div className="ops-kpi-value">{activeShipments.length}</div>
          <div className="ops-kpi-foot"><span>{shipments.length} total shipments</span></div>
        </button>

        <button type="button" onClick={() => setTab('overview')} className="ops-kpi" style={{ '--kpi-accent': '#0f766e', '--kpi-soft': '#f0fdfa', textAlign: 'left', cursor: 'pointer' }}>
          <div className="ops-kpi-top">
            <div><span className="ops-kpi-label">Tracking Map</span><span className="ops-kpi-role">CUS-05 · Route</span></div>
            <span className="ops-kpi-icon"><Navigation size={17} /></span>
          </div>
          <div className="ops-kpi-value">{tracked ? `${tracked.progressPct || 0}%` : '—'}</div>
          <div className="ops-kpi-foot"><span>{tracked ? tracked.id : 'Select parcel'}</span></div>
        </button>

        <button type="button" onClick={() => setTab('overview')} className="ops-kpi" style={{ '--kpi-accent': '#0284c7', '--kpi-soft': '#f0f9ff', textAlign: 'left', cursor: 'pointer' }}>
          <div className="ops-kpi-top">
            <div><span className="ops-kpi-label">Estimated ETA</span><span className="ops-kpi-role">CUS-08 · Arrival</span></div>
            <span className="ops-kpi-icon"><Clock size={17} /></span>
          </div>
          <div className="ops-kpi-value" style={{ fontSize: 22 }}>{etaLabel}</div>
          <div className="ops-kpi-foot"><span>{tracked?.destinationName || 'Live forecast'}</span></div>
        </button>

        <button type="button" onClick={() => setTab('history')} className="ops-kpi" style={{ '--kpi-accent': '#b45309', '--kpi-soft': '#fffbeb', textAlign: 'left', cursor: 'pointer' }}>
          <div className="ops-kpi-top">
            <div><span className="ops-kpi-label">Payment Status</span><span className="ops-kpi-role">CUS-11 · Billing</span></div>
            <span className="ops-kpi-icon"><CreditCard size={17} /></span>
          </div>
          <div className="ops-kpi-value" style={{ fontSize: 22 }}>₹{pendingAmount.toLocaleString('en-IN')}</div>
          <div className="ops-kpi-foot"><span>{pendingPayments.length} pending due</span></div>
        </button>

        <button type="button" onClick={() => setTab('complaints')} className="ops-kpi" style={{ '--kpi-accent': '#6d28d9', '--kpi-soft': '#f5f3ff', textAlign: 'left', cursor: 'pointer' }}>
          <div className="ops-kpi-top">
            <div><span className="ops-kpi-label">Complaint Status</span><span className="ops-kpi-role">CUS-12 · Support</span></div>
            <span className="ops-kpi-icon"><MessageSquareWarning size={17} /></span>
          </div>
          <div className="ops-kpi-value">{openComplaints}<span> / {(summary.complaints || []).length}</span></div>
          <div className="ops-kpi-foot"><span>Open tickets</span></div>
        </button>

        <button type="button" onClick={() => setEmModalOpen(true)} className="ops-kpi" style={{ '--kpi-accent': '#be123c', '--kpi-soft': '#fff1f2', textAlign: 'left', cursor: 'pointer' }}>
          <div className="ops-kpi-top">
            <div><span className="ops-kpi-label">Emergency Report</span><span className="ops-kpi-role">CUS-14 · SOS</span></div>
            <span className="ops-kpi-icon"><ShieldAlert size={17} /></span>
          </div>
          <div className="ops-kpi-value" style={{ fontSize: 20, color: '#be123c' }}>Report Now</div>
          <div className="ops-kpi-foot"><span>{summary.emergenciesCount} active alerts</span></div>
        </button>
      </div>

      {/* Section Tabs */}
      <div className="tabs" role="tablist" style={{ alignSelf: 'flex-start', flexWrap: 'wrap' }}>
        {[
          ['overview', 'Overview & Track'],
          ['book', 'Book Delivery'],
          ['history', `History & Payments (${shipments.length})`],
          ['complaints', 'Complaints & Ratings'],
          ['profile', 'Profile & All 17 Use Cases'],
        ].map(([k, lbl]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab-btn ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
            {lbl}
          </button>
        ))}
      </div>

      {/* TAB 1: Overview, Tracking Map, ETA, Notifications, Service Availability & Directory */}
      {tab === 'overview' && (
        <>
          <div className="grid grid-main-side">
            <div className="card" style={{ overflow: 'hidden', borderColor: '#99f6e4' }}>
              <div
                className="card-header"
                style={{
                  background: 'linear-gradient(125deg, #134e4a 0%, #0f766e 58%, #06b6d4 100%)',
                  borderBottom: 'none',
                  color: '#ffffff',
                  padding: '14px 18px',
                }}
              >
                <div className="flex items-center gap-3">
                  <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Navigation size={18} color="#ffffff" />
                  </span>
                  <div>
                    <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Delivery Tracking Map</div>
                    <div className="card-sub" style={{ color: '#ccfbf1' }}>
                      {tracked ? `${tracked.originName} → ${tracked.destinationName} · ETA ${etaLabel}` : 'Track any shipment to highlight its route'}
                    </div>
                  </div>
                </div>
                <span className="mono" style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.32)', color: '#ffffff', whiteSpace: 'nowrap' }}>
                  CUS-05 · CUS-07
                </span>
              </div>
              <NerMap
                network={network}
                selectedOrigin={tracked?.origin || null}
                selectedDestination={tracked?.destination || null}
                highlightedRoute={tracked?.routePath ? { path: tracked.routePath } : null}
                height={380}
                compact
              />
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', borderColor: '#bfdbfe' }}>
              <div
                className="card-header"
                style={{
                  background: 'linear-gradient(125deg, #1e3a8a 0%, #2563eb 58%, #4f46e5 100%)',
                  borderBottom: 'none',
                  color: '#ffffff',
                  padding: '14px 18px',
                }}
              >
                <div className="flex items-center gap-3">
                  <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Package size={18} color="#ffffff" />
                  </span>
                  <div>
                    <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Track Parcel</div>
                    <div className="card-sub" style={{ color: '#dbeafe' }}>Quick check: SHP-101, SHP-102, SHP-106</div>
                  </div>
                </div>
                <span className="mono" style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.32)', color: '#ffffff', whiteSpace: 'nowrap' }}>
                  CUS-07 · CUS-08
                </span>
              </div>
              <div className="card-pad grid" style={{ gap: 12 }}>
                <div className="flex gap-2">
                  <input className="input mono" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter Tracking ID…" onKeyDown={(e) => e.key === 'Enter' && handleTrack()} />
                  <button type="button" className="btn btn-primary" onClick={() => handleTrack()}>
                    <Search size={14} /> Track
                  </button>
                </div>
                <div className="flex gap-1 flex-wrap">
                  {shipments.slice(0, 4).map((s) => (
                    <button key={s.id} type="button" className="ops-pill" style={{ fontSize: 11 }} onClick={() => { setCode(s.id); handleTrack(s.id); }}>
                      {s.id}
                    </button>
                  ))}
                </div>
                {trackErr && <div className="alert-banner">{trackErr}</div>}
                {tracked && (
                  <div style={{ padding: 13, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div className="flex justify-between items-center gap-2">
                      <div>
                        <div className="mono text-xs muted">{tracked.id} · {tracked.trackingCode}</div>
                        <strong style={{ fontSize: 14.5 }}>{tracked.title}</strong>
                      </div>
                      <span className={`badge ${tracked.status === 'delivered' ? 'badge-green' : tracked.status === 'delayed' ? 'badge-amber' : 'badge-blue'}`}>
                        {(tracked.status || 'pending').replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-sm" style={{ marginTop: 8 }}>
                      Route: <strong>{(tracked.routePathNames || []).join(' → ')}</strong>
                    </div>
                    <div className="text-xs muted" style={{ marginTop: 4 }}>
                      ETA: <strong>{etaLabel}</strong> · Driver: {tracked.driverName}
                    </div>
                    <div className="progress-track" style={{ marginTop: 10 }}>
                      <div className="progress-fill" style={{ width: `${tracked.progressPct || 0}%`, background: '#0f766e' }} />
                    </div>
                    <div className="text-xs muted" style={{ marginTop: 4 }}>{tracked.progressPct || 0}% completed</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-2">
            {/* Service Availability Check (CUS-17) */}
            <div className="card" style={{ overflow: 'hidden', borderColor: '#bbf7d0' }}>
              <div
                className="card-header"
                style={{
                  background: 'linear-gradient(125deg, #14532d 0%, #15803d 58%, #22c55e 100%)',
                  borderBottom: 'none',
                  color: '#ffffff',
                  padding: '14px 18px',
                }}
              >
                <div className="flex items-center gap-3">
                  <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <MapPin size={18} color="#ffffff" />
                  </span>
                  <div>
                    <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Service Availability Check</div>
                    <div className="card-sub" style={{ color: '#dcfce7' }}>Verify live pickup &amp; delivery coverage in your district</div>
                  </div>
                </div>
                <span className="mono" style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.32)', color: '#ffffff', whiteSpace: 'nowrap' }}>
                  CUS-17
                </span>
              </div>
              <div className="card-pad grid" style={{ gap: 12 }}>
                <div className="field">
                  <label>Select City / Hub</label>
                  <select className="select" value={serviceNode} onChange={(e) => setServiceNode(e.target.value)}>
                    {nodes.map((n) => (
                      <option key={n.id} value={n.id}>{n.name} ({n.state})</option>
                    ))}
                  </select>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: selectedServiceInfo.available ? '#f0fdfa' : '#fff1f2', border: `1px solid ${selectedServiceInfo.available ? '#99f6e4' : '#fecdd3'}` }}>
                  <div className="flex justify-between items-center gap-2">
                    <strong>{selectedServiceInfo.node?.name || serviceNode}</strong>
                    <span className={`badge ${selectedServiceInfo.available ? 'badge-green' : 'badge-red'}`}>
                      {selectedServiceInfo.available ? 'Service Available' : 'Temporarily Restricted'}
                    </span>
                  </div>
                  <div className="text-xs muted" style={{ marginTop: 6 }}>
                    Open corridors: <strong>{selectedServiceInfo.openCount}/{selectedServiceInfo.totalCount}</strong>
                    {selectedServiceInfo.blockedCount > 0 ? ` · ${selectedServiceInfo.blockedCount} blocked` : ''}
                    {selectedServiceInfo.score !== null ? ` · Accessibility score: ${selectedServiceInfo.score}/100` : ''}
                  </div>
                </div>
              </div>
            </div>

            {/* Delivery Notifications (CUS-09) */}
            <div className="card" style={{ overflow: 'hidden', borderColor: '#fed7aa' }}>
              <div
                className="card-header"
                style={{
                  background: 'linear-gradient(125deg, #7c2d12 0%, #c2410c 58%, #ea580c 100%)',
                  borderBottom: 'none',
                  color: '#ffffff',
                  padding: '14px 18px',
                }}
              >
                <div className="flex items-center gap-3">
                  <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Bell size={18} color="#ffffff" />
                  </span>
                  <div>
                    <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Delivery Notifications</div>
                    <div className="card-sub" style={{ color: '#ffedd5' }}>Latest pickup, delay, complaint &amp; road alerts</div>
                  </div>
                </div>
                <span className="mono" style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.32)', color: '#ffffff', whiteSpace: 'nowrap' }}>
                  CUS-09
                </span>
              </div>
              <div className="card-pad" style={{ display: 'grid', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
                {(summary.notifications || []).length === 0 ? (
                  <div className="text-sm muted">No notifications right now.</div>
                ) : (
                  (summary.notifications || []).slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className="ops-watch-row"
                      style={{
                        cursor: 'default',
                        borderLeft: `4px solid ${n.type === 'danger' ? '#be123c' : n.type === 'warning' ? '#d97706' : '#0284c7'}`,
                        background: n.type === 'danger' ? '#fff1f2' : n.type === 'warning' ? '#fffbeb' : '#f8fafc',
                        borderColor: n.type === 'danger' ? '#fecdd3' : n.type === 'warning' ? '#fde68a' : '#e2e8f0',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: 12.5 }}>{n.title}</strong>
                        <div className="text-xs muted">{n.message}</div>
                      </div>
                      <span className={`badge ${n.type === 'danger' ? 'badge-red' : n.type === 'warning' ? 'badge-amber' : 'badge-blue'}`}>
                        {n.type}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Nearby Essential Services */}
          <div className="card" style={{ overflow: 'hidden', borderColor: '#fecdd3' }}>
            <div
              className="card-header flex-wrap"
              style={{
                background: 'linear-gradient(125deg, #881337 0%, #be123c 58%, #e11d48 100%)',
                borderBottom: 'none',
                color: '#ffffff',
                padding: '14px 18px',
              }}
            >
              <div className="flex items-center gap-3">
                <span style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <Hospital size={18} color="#ffffff" />
                </span>
                <div>
                  <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Nearby Essential Services Directory</div>
                  <div className="card-sub" style={{ color: '#ffe4e6' }}>Hospitals, relief shelters &amp; schools near regional hubs</div>
                </div>
              </div>
              <div className="flex gap-2">
                <select className="select" style={{ width: 145, background: '#ffffff', color: '#18212f', borderColor: 'transparent' }} value={facFilter} onChange={(e) => setFacFilter(e.target.value)}>
                  <option value="all">All Types</option>
                  <option value="hospital">Hospitals</option>
                  <option value="shelter">Relief Shelters</option>
                  <option value="school">Schools / Hubs</option>
                </select>
                <select className="select" style={{ width: 165, background: '#ffffff', color: '#18212f', borderColor: 'transparent' }} value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                  <option value="All">All States</option>
                  {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="table-wrap" style={{ maxHeight: 280, overflowY: 'auto' }}>
              <table className="data-table">
                <thead><tr><th>Facility Name</th><th>Type</th><th>State</th><th>Nearest Hub</th><th>Capacity</th></tr></thead>
                <tbody>
                  {filteredFac.map((f) => (
                    <tr key={f.id}>
                      <td><strong>{f.name}</strong></td>
                      <td><span className={`badge ${f.type === 'hospital' ? 'badge-red' : f.type === 'shelter' ? 'badge-blue' : 'badge-green'}`}>{f.type}</span></td>
                      <td>{f.state}</td>
                      <td>{nodeName(f.nodeId)}</td>
                      <td className="muted">{f.capacity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: Create Delivery Request (CUS-04, CUS-05, CUS-06, CUS-11, CUS-15) */}
      {tab === 'book' && (
        <div className="card" style={{ overflow: 'hidden', borderColor: '#a7f3d0' }}>
          <div
            className="card-header"
            style={{
              background: 'linear-gradient(125deg, #064e3b 0%, #047857 58%, #10b981 100%)',
              borderBottom: 'none',
              color: '#ffffff',
              padding: '15px 18px',
            }}
          >
            <div className="flex items-center gap-3">
              <span style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Package size={19} color="#ffffff" />
              </span>
              <div>
                <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Book Parcel / Goods Delivery</div>
                <div className="card-sub" style={{ color: '#d1fae5' }}>Creates a real shipment order in MongoDB Atlas with route &amp; charge estimate</div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="mono" style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.32)', color: '#ffffff', whiteSpace: 'nowrap' }}>
                CUS-04 – CUS-06 · CUS-15
              </span>
              <strong style={{ fontSize: 14, color: '#064e3b', background: '#ecfdf5', padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                Est. ₹{estimatedCharge.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>
          <form onSubmit={handleBookSubmit} className="card-pad grid" style={{ gap: 14 }}>
            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label>Parcel / Goods Description *</label>
                <input className="input" required value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} placeholder="e.g. Medical Supplies Box / Agri Produce" />
              </div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label>Category</label>
                  <select className="select" value={bookForm.category} onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })}>
                    <option value="parcel">Parcel</option>
                    <option value="medical">Medical</option>
                    <option value="food">Food / Ration</option>
                    <option value="agri">Agricultural</option>
                  </select>
                </div>
                <div className="field">
                  <label>Weight (kg)</label>
                  <input className="input" type="number" min="1" max="20000" value={bookForm.weightKg} onChange={(e) => setBookForm({ ...bookForm, weightKg: e.target.value })} />
                </div>
              </div>
            </div>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label>Pickup Hub (CUS-05)</label>
                <div className="flex gap-2">
                  <select className="select" value={bookForm.origin} onChange={(e) => setBookForm({ ...bookForm, origin: e.target.value })}>
                    {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
                  </select>
                  <button type="button" className="btn btn-outline btn-sm" onClick={capturePickupGps} title="Pin current GPS coordinates" style={{ whiteSpace: 'nowrap' }}>
                    <LocateFixed size={14} /> GPS
                  </button>
                </div>
                {pickupCoords && (
                  <span className="text-xs" style={{ color: '#0f766e', marginTop: 4 }}>
                    GPS pinned: {pickupCoords.lat}, {pickupCoords.lng}
                  </span>
                )}
              </div>

              <div className="field">
                <label>Destination Hub (CUS-06)</label>
                <select className="select" value={bookForm.destination} onChange={(e) => setBookForm({ ...bookForm, destination: e.target.value })}>
                  {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label>Full Delivery Address (CUS-06)</label>
                <input className="input" required value={bookForm.deliveryAddress} onChange={(e) => setBookForm({ ...bookForm, deliveryAddress: e.target.value })} placeholder="House/Ward, Landmark, PIN code" />
              </div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label>Contact Phone</label>
                  <input className="input" value={bookForm.phone} onChange={(e) => setBookForm({ ...bookForm, phone: e.target.value })} placeholder="+91 98XXXXXXXX" />
                </div>
                <div className="field">
                  <label>Payment Method (CUS-11)</label>
                  <select className="select" value={bookForm.paymentMethod} onChange={(e) => setBookForm({ ...bookForm, paymentMethod: e.target.value })}>
                    <option value="upi">UPI</option>
                    <option value="card">Card / NetBanking</option>
                    <option value="cod">Cash on Delivery</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Accessibility Support Request (CUS-15) */}
            <div style={{ padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
              <label className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bookForm.accessibilitySupport}
                  onChange={(e) => setBookForm({ ...bookForm, accessibilitySupport: e.target.checked })}
                />
                Request Accessible Pickup / Delivery Support (CUS-15 · Free of charge)
              </label>
              {bookForm.accessibilitySupport && (
                <input
                  className="input"
                  style={{ marginTop: 8 }}
                  value={bookForm.accessibilityNotes}
                  onChange={(e) => setBookForm({ ...bookForm, accessibilityNotes: e.target.value })}
                  placeholder="e.g. Ground-floor handoff, senior citizen assistance, wheelchair-accessible drop"
                />
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button type="submit" className="btn btn-primary" disabled={bookingBusy}>
                <CheckCircle2 size={15} /> {bookingBusy ? 'Booking…' : `Confirm Booking (Est. ₹${estimatedCharge.toLocaleString('en-IN')})`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: Delivery History & Payment Management (CUS-10, CUS-11) */}
      {tab === 'history' && (
        <div className="card" style={{ overflow: 'hidden', borderColor: '#bfdbfe' }}>
          <div
            className="card-header"
            style={{
              background: 'linear-gradient(125deg, #1e3a8a 0%, #1d4ed8 58%, #0284c7 100%)',
              borderBottom: 'none',
              color: '#ffffff',
              padding: '15px 18px',
            }}
          >
            <div className="flex items-center gap-3">
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'rgba(255, 255, 255, 0.18)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <History size={19} color="#ffffff" />
              </span>
              <div>
                <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Delivery History &amp; Payments</div>
                <div className="card-sub" style={{ color: '#dbeafe' }}>All recorded bookings, charges (₹), and payment status</div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.18)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                }}
              >
                CUS-10 · CUS-11
              </span>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: 999,
                  background: '#fef3c7',
                  color: '#92400e',
                  whiteSpace: 'nowrap',
                }}
              >
                ₹{pendingAmount.toLocaleString('en-IN')} pending
              </span>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID / Code</th>
                  <th>Item</th>
                  <th>Route</th>
                  <th>Status</th>
                  <th>Charge</th>
                  <th>Payment</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {shipments.map((s) => (
                  <tr key={s.id}>
                    <td className="mono"><strong>{s.id}</strong><div className="text-xs muted">{s.trackingCode}</div></td>
                    <td>
                      <strong>{s.title}</strong>
                      {s.accessibilitySupport && <div className="text-xs" style={{ color: '#0f766e' }}>Accessible support</div>}
                    </td>
                    <td className="text-xs">{s.originName} → {s.destinationName}</td>
                    <td><span className={`badge ${s.status === 'delivered' ? 'badge-green' : s.status === 'delayed' ? 'badge-amber' : 'badge-blue'}`}>{(s.status || 'pending').replace('_', ' ')}</span></td>
                    <td><strong>₹{(s.paymentAmount || 0).toLocaleString('en-IN')}</strong></td>
                    <td>
                      <span className={`badge ${s.paymentStatus === 'paid' ? 'badge-green' : 'badge-amber'}`}>
                        {s.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1">
                        {s.paymentStatus !== 'paid' && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePayNow(s.id)}>
                            Pay Now
                          </button>
                        )}
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => { setCode(s.id); handleTrack(s.id); setTab('overview'); }}>
                          Track
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Complaint Registration & Feedback/Ratings (CUS-12, CUS-13) */}
      {tab === 'complaints' && (
        <div className="grid grid-2">
          <div className="card" style={{ overflow: 'hidden', borderColor: '#ddd6fe' }}>
            <div
              className="card-header"
              style={{
                background: 'linear-gradient(125deg, #4c1d95 0%, #6d28d9 58%, #8b5cf6 100%)',
                borderBottom: 'none',
                color: '#ffffff',
                padding: '15px 18px',
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'rgba(255, 255, 255, 0.18)',
                    border: '1px solid rgba(255, 255, 255, 0.28)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <MessageSquareWarning size={19} color="#ffffff" />
                </span>
                <div>
                  <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Complaint Registration</div>
                  <div className="card-sub" style={{ color: '#ede9fe' }}>Report damaged, missing, delayed, or access issues</div>
                </div>
              </div>
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.18)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                }}
              >
                CUS-12
              </span>
            </div>
            <form onSubmit={handleComplaintSubmit} className="card-pad grid" style={{ gap: 10 }}>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label>Shipment ID</label>
                  <select className="select" value={compForm.shipmentId} onChange={(e) => setCompForm({ ...compForm, shipmentId: e.target.value })}>
                    <option value="General">General Inquiry</option>
                    {shipments.map((s) => <option key={s.id} value={s.id}>{s.id} — {s.title}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Issue Type</label>
                  <select className="select" value={compForm.category} onChange={(e) => setCompForm({ ...compForm, category: e.target.value })}>
                    <option value="delayed">Delayed Delivery</option>
                    <option value="damaged">Damaged Goods</option>
                    <option value="missing">Missing Parcel</option>
                    <option value="accessibility">Accessibility Issue</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Description *</label>
                <textarea className="input" rows={3} required value={compForm.description} onChange={(e) => setCompForm({ ...compForm, description: e.target.value })} placeholder="Describe what happened so our desk can resolve it quickly…" />
              </div>
              <button
                type="submit"
                className="btn btn-sm"
                style={{
                  justifySelf: 'start',
                  background: 'linear-gradient(135deg, #5b21b6 0%, #7c3aed 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 16px',
                  fontWeight: 600,
                }}
              >
                Submit Complaint
              </button>

              {(summary.complaints || []).length > 0 && (
                <div style={{ marginTop: 8, borderTop: '1px solid #e2e8f0', paddingTop: 10, display: 'grid', gap: 6 }}>
                  <strong style={{ fontSize: 12 }}>Recent Complaints</strong>
                  {summary.complaints.slice(0, 4).map((c) => (
                    <div key={c.id} className="ops-watch-row" style={{ cursor: 'default' }}>
                      <div style={{ minWidth: 0 }}>
                        <strong className="mono" style={{ fontSize: 11.5 }}>{c.id} · {c.shipmentId}</strong>
                        <div className="text-xs muted">{c.category} — {c.description}</div>
                      </div>
                      <span className="badge badge-amber">{c.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>

          <div className="card" style={{ overflow: 'hidden', borderColor: '#fde68a' }}>
            <div
              className="card-header"
              style={{
                background: 'linear-gradient(125deg, #92400e 0%, #d97706 58%, #f59e0b 100%)',
                borderBottom: 'none',
                color: '#ffffff',
                padding: '15px 18px',
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'rgba(255, 255, 255, 0.2)',
                    border: '1px solid rgba(255, 255, 255, 0.32)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Star size={19} color="#ffffff" fill="rgba(255,255,255,0.28)" />
                </span>
                <div>
                  <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Feedback &amp; Driver Rating</div>
                  <div className="card-sub" style={{ color: '#fef3c7' }}>Rate delivery experience and driver support</div>
                </div>
              </div>
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: '1px solid rgba(255, 255, 255, 0.34)',
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                }}
              >
                CUS-13
              </span>
            </div>
            <form onSubmit={handleFeedbackSubmit} className="card-pad grid" style={{ gap: 10 }}>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label>Shipment ID</label>
                  <select className="select" value={fbForm.shipmentId} onChange={(e) => setFbForm({ ...fbForm, shipmentId: e.target.value })}>
                    {shipments.map((s) => <option key={s.id} value={s.id}>{s.id}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Driver / Service</label>
                  <input className="input" value={fbForm.driverName} onChange={(e) => setFbForm({ ...fbForm, driverName: e.target.value })} placeholder="e.g. Bikash Chetri" />
                </div>
              </div>
              <div className="field">
                <label>Rating</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFbForm({ ...fbForm, rating: st })}
                      aria-label={`Rate ${st} stars`}
                      style={{ border: '1px solid #e2e8f0', background: fbForm.rating >= st ? '#fffbeb' : '#fff', borderRadius: 7, padding: '6px 9px', cursor: 'pointer' }}
                    >
                      <Star size={16} fill={fbForm.rating >= st ? '#f59e0b' : 'none'} color={fbForm.rating >= st ? '#f59e0b' : '#94a3b8'} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>Comment</label>
                <textarea className="input" rows={3} value={fbForm.comment} onChange={(e) => setFbForm({ ...fbForm, comment: e.target.value })} placeholder="Share delivery feedback…" />
              </div>
              <button
                type="submit"
                className="btn btn-sm"
                style={{
                  justifySelf: 'start',
                  background: 'linear-gradient(135deg, #b45309 0%, #d97706 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 16px',
                  fontWeight: 600,
                }}
              >
                Submit Rating
              </button>

              {(summary.feedback || []).length > 0 && (
                <div style={{ marginTop: 8, borderTop: '1px solid #e2e8f0', paddingTop: 10, display: 'grid', gap: 6 }}>
                  <strong style={{ fontSize: 12 }}>Recent Ratings</strong>
                  {summary.feedback.slice(0, 4).map((f) => (
                    <div key={f.id} className="ops-watch-row" style={{ cursor: 'default' }}>
                      <div>
                        <strong style={{ fontSize: 12 }}>{f.driverName} · {f.shipmentId}</strong>
                        <div className="text-xs muted">{f.comment || 'No comment added'}</div>
                      </div>
                      <span className="badge badge-amber">{f.rating}/5 ★</span>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* TAB 5: Profile Management & All 17 Use Cases Map (CUS-01 to CUS-17) */}
      {tab === 'profile' && (
        <div className="grid" style={{ gap: 16 }}>
          <div className="card" style={{ overflow: 'hidden', borderColor: '#99f6e4' }}>
            <div
              className="card-header"
              style={{
                background: 'linear-gradient(125deg, #064e3b 0%, #0f766e 58%, #0d9488 100%)',
                borderBottom: 'none',
                color: '#ffffff',
                padding: '15px 18px',
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'rgba(255, 255, 255, 0.18)',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <UserCheck size={19} color="#ffffff" />
                </span>
                <div>
                  <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>Profile Management</div>
                  <div className="card-sub" style={{ color: '#ccfbf1' }}>
                    {user ? `Signed in as ${user.email}` : 'Viewing as Guest — register or login on the Home Page to save profile changes'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="mono"
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: 999,
                    background: 'rgba(255, 255, 255, 0.18)',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    color: '#ffffff',
                    whiteSpace: 'nowrap',
                  }}
                >
                  CUS-01 · CUS-02 · CUS-03
                </span>
                {!user && (
                  <Link
                    to="/"
                    className="btn btn-sm"
                    style={{ background: '#ffffff', color: '#0f766e', border: 'none', fontWeight: 700 }}
                  >
                    Login / Register on Home
                  </Link>
                )}
              </div>
            </div>
            <form onSubmit={handleProfileSave} className="card-pad grid" style={{ gap: 12 }}>
              <div className="grid grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label>Full Name</label>
                  <input className="input" value={profForm.name} onChange={(e) => setProfForm({ ...profForm, name: e.target.value })} placeholder="Your full name" />
                </div>
                <div className="field">
                  <label>Phone Number</label>
                  <input className="input" value={profForm.phone} onChange={(e) => setProfForm({ ...profForm, phone: e.target.value })} placeholder="+91 98XXXXXXXX" />
                </div>
              </div>
              <div className="grid grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label>Default Address</label>
                  <input className="input" value={profForm.address} onChange={(e) => setProfForm({ ...profForm, address: e.target.value })} placeholder="Ward / Street / District / PIN" />
                </div>
                <div className="grid grid-2" style={{ gap: 10 }}>
                  <div className="field">
                    <label>State</label>
                    <select className="select" value={profForm.state} onChange={(e) => setProfForm({ ...profForm, state: e.target.value })}>
                      {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>Language (CUS-16)</label>
                    <select className="select" value={profForm.preferredLanguage} onChange={(e) => setProfForm({ ...profForm, preferredLanguage: e.target.value })}>
                      {Object.entries(LANG_COPY).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" style={{ justifySelf: 'start' }} disabled={!user}>
                Save Profile Settings
              </button>
            </form>
          </div>

          <div className="card" style={{ overflow: 'hidden', borderColor: '#cbd5e1' }}>
            <div
              className="card-header"
              style={{
                background: 'linear-gradient(125deg, #0f172a 0%, #1e293b 58%, #334155 100%)',
                borderBottom: 'none',
                color: '#ffffff',
                padding: '15px 18px',
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'rgba(56, 189, 248, 0.2)',
                    border: '1px solid rgba(125, 211, 252, 0.35)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CheckCircle2 size={19} color="#7dd3fc" />
                </span>
                <div>
                  <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>All 17 Citizen / Customer Use Cases</div>
                  <div className="card-sub" style={{ color: '#cbd5e1' }}>Click any card to jump directly to its live feature</div>
                </div>
              </div>
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(56, 189, 248, 0.2)',
                  border: '1px solid rgba(125, 211, 252, 0.38)',
                  color: '#e0f2fe',
                  whiteSpace: 'nowrap',
                }}
              >
                CUS-01 – CUS-17
              </span>
            </div>
            <div className="card-pad" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
              {USE_CASES.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className="ops-watch-row"
                  style={{ textAlign: 'left', cursor: 'pointer', width: '100%' }}
                  onClick={() => (u.action === 'emergency' ? setEmModalOpen(true) : setTab(u.tab))}
                >
                  <div>
                    <div className="mono text-xs" style={{ color: '#0f766e', fontWeight: 700 }}>{u.id}</div>
                    <strong style={{ fontSize: 12.5 }}>{u.name}</strong>
                    <div className="text-xs muted">{u.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Emergency Reporting Modal (CUS-14) */}
      {emModalOpen && (
        <div className="modal-backdrop" onClick={() => setEmModalOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="card-header">
              <div className="card-title" style={{ color: '#be123c' }}>
                <AlertTriangle size={17} /> Report Logistics Emergency (CUS-14)
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEmModalOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleEmergencySubmit} className="card-pad grid" style={{ gap: 11 }}>
              <div className="field">
                <label>Emergency Title *</label>
                <input className="input" required value={emForm.title} onChange={(e) => setEmForm({ ...emForm, title: e.target.value })} placeholder="e.g. Landslide blocking NH-6 near Jowai" />
              </div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label>Type</label>
                  <select className="select" value={emForm.type} onChange={(e) => setEmForm({ ...emForm, type: e.target.value })}>
                    <option value="road_blockage">Road Blockage</option>
                    <option value="accident">Accident</option>
                    <option value="flood">Flood / Washout</option>
                    <option value="medical_supply">Urgent Medical Supply</option>
                  </select>
                </div>
                <div className="field">
                  <label>State</label>
                  <select className="select" value={emForm.state} onChange={(e) => setEmForm({ ...emForm, state: e.target.value })}>
                    {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Location / Highway</label>
                <input className="input" value={emForm.location} onChange={(e) => setEmForm({ ...emForm, location: e.target.value })} placeholder="Highway number, milestone or village" />
              </div>
              <div className="field">
                <label>Details</label>
                <textarea className="input" rows={3} value={emForm.details} onChange={(e) => setEmForm({ ...emForm, details: e.target.value })} placeholder="Share urgency, vehicles stuck, or access needs…" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setEmModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-sm" style={{ background: '#be123c', color: '#fff', border: 'none' }}>
                  Send Emergency Alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
