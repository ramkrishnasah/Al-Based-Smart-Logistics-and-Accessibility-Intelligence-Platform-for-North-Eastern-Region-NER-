import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Home,
  Info,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Route,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Truck,
  User,
  UserPlus,
  Warehouse,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useLiveRefresh from '../hooks/useLiveRefresh';
import '../styles/PublicPages.css';

export const ROLE_DASHBOARD_ROUTES = {
  admin: '/super-admin/dashboard',
  gov_authority: '/central/dashboard',
  accessibility_officer: '/accessibility/dashboard',
  emergency_team: '/emergency/dashboard',
  logistics_manager: '/logistics/dashboard',
  warehouse_manager: '/warehouse/dashboard',
  driver: '/driver/dashboard',
  citizen: '/citizen/dashboard',
};

export const SERVICE_LINKS = [
  { to: '/dashboard', label: 'Command Center', Icon: TrendingUp },
  { to: '/map', label: 'AI Route Optimization', Icon: Route },
  { to: '/shipments', label: 'Fleet & Shipments', Icon: Truck },
  { to: '/risk-ai', label: 'Disaster Risk AI', Icon: ShieldAlert },
  { to: '/accessibility', label: 'Accessibility Intel', Icon: Compass },
  { to: '/warehouse', label: 'Warehouse & Stock', Icon: Warehouse },
  { to: '/emergencies', label: 'Emergency Ops', Icon: AlertTriangle },
  { to: '/rbac', label: 'Role Hierarchy & RBAC', Icon: User },
];

const SERVICE_COLORS = [
  { fg: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe', glow: 'rgba(29, 78, 216, 0.35)' },
  { fg: '#0f766e', bg: '#f0fdfa', border: '#99f6e4', glow: 'rgba(15, 118, 110, 0.35)' },
  { fg: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', glow: 'rgba(2, 132, 199, 0.35)' },
  { fg: '#e11d48', bg: '#fff1f2', border: '#fecdd3', glow: 'rgba(225, 29, 72, 0.35)' },
  { fg: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', glow: 'rgba(22, 163, 74, 0.35)' },
  { fg: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', glow: 'rgba(124, 58, 237, 0.35)' },
  { fg: '#ea580c', bg: '#fff7ed', border: '#fed7aa', glow: 'rgba(234, 88, 12, 0.35)' },
  { fg: '#c026d3', bg: '#fdf4ff', border: '#f5d0fe', glow: 'rgba(192, 38, 211, 0.35)' },
];

export default function PublicNavbar({ overview: overviewProp, notifications: notificationsProp, onNotificationsRead }) {
  const { user, roleMeta, logout, openAuthDrawer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeMenu, setActiveMenu] = useState(null);
  const [serviceTick, setServiceTick] = useState(0);
  const closeTimerRef = useRef(null);
  const navRef = useRef(null);

  const [localOverview, setLocalOverview] = useState(null);
  const [localNotifs, setLocalNotifs] = useState([]);
  const [liveRoles, setLiveRoles] = useState([]);
  const [liveOffices, setLiveOffices] = useState([]);
  const [contactPinned, setContactPinned] = useState(false);
  const [cForm, setCForm] = useState({ name: '', email: '', state: 'Assam', message: '' });
  const [cBusy, setCBusy] = useState(false);
  const [cErr, setCErr] = useState('');
  const [cReceipt, setCReceipt] = useState(null);

  const hasOverviewPropRef = useRef(Boolean(overviewProp));
  const hasNotifsPropRef = useRef(Array.isArray(notificationsProp));
  useEffect(() => {
    hasOverviewPropRef.current = Boolean(overviewProp);
    hasNotifsPropRef.current = Array.isArray(notificationsProp);
  }, [overviewProp, notificationsProp]);

  const fetchLiveMeta = useCallback(() => {
    if (!hasOverviewPropRef.current) {
      api.getOverview().then((d) => {
        setLocalOverview(d);
        if (!hasNotifsPropRef.current) setLocalNotifs(d.notifications || []);
      }).catch(() => {});
    }
    api.getCareerRoles().then((d) => setLiveRoles(d.roles || [])).catch(() => {});
    api.getOffices().then((d) => setLiveOffices(d.offices || [])).catch(() => {});
  }, []);

  useEffect(() => {
    fetchLiveMeta();
  }, [fetchLiveMeta]);

  useLiveRefresh(fetchLiveMeta, 30000);

  const overview = overviewProp || localOverview;
  const notifications = Array.isArray(notificationsProp) ? notificationsProp : localNotifs;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const kpis = overview?.kpis;
  const activeShipments = kpis ? kpis.activeShipments : '—';
  const activeEmergencies = kpis ? kpis.activeEmergencies : '—';
  const avgAccess = kpis ? `${kpis.avgAccessScore}%` : '—';
  const blockedRoads = kpis ? kpis.blockedRoads : '—';
  const totalStates = kpis?.totalStates ?? overview?.stateSummary?.length ?? '—';
  const totalNodes = kpis?.totalNodes ?? '—';
  const liveStates = (overview?.stateSummary || []).map((s) => s.state);
  const hqOffice = liveOffices.find((o) => o.isHQ) || liveOffices[0] || null;

  const userDashboardRoute = user
    ? ROLE_DASHBOARD_ROUTES[user.role] || roleMeta?.homeRoute || '/dashboard'
    : '/dashboard';
  const userInitials = (user?.name || 'U')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const userAccent = roleMeta?.color || '#0f766e';

  const openMenu = (key) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (key === 'services' && activeMenu !== 'services') {
      setServiceTick(0);
    }
    setActiveMenu(key);
  };

  const scheduleClose = () => {
    if (contactPinned && activeMenu === 'contact') return;
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setActiveMenu(null);
    }, 170);
  };

  const closeNow = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setContactPinned(false);
    setActiveMenu(null);
  };

  async function handleQuickContact(e) {
    e.preventDefault();
    setCErr('');
    setCBusy(true);
    try {
      const res = await api.submitContact({
        ...cForm,
        topic: 'Navbar Contact Card',
      });
      setCReceipt(res.inquiry || { id: 'SAVED', name: cForm.name });
      setCForm({ name: '', email: '', state: 'Assam', message: '' });
    } catch (err) {
      setCErr(err.message || 'Could not save message right now.');
    } finally {
      setCBusy(false);
    }
  }

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }, []);

  useEffect(() => {
    if (activeMenu !== 'services') return undefined;
    const timer = setInterval(() => {
      setServiceTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeMenu]);

  useEffect(() => {
    if (!activeMenu) return undefined;
    const onOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        closeNow();
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') closeNow();
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [activeMenu]);

  async function handleReadAll() {
    if (onNotificationsRead) {
      await onNotificationsRead();
    } else {
      try {
        await api.readAllNotifications();
        setLocalNotifs((list) => list.map((n) => ({ ...n, read: true })));
      } catch {
        // ignore unauthenticated read-all
      }
    }
  }

  const isPath = (p) => location.pathname === p;

  return (
    <header className="gov-header">
      <div className="gov-wrap gov-header-inner">
        <div className="gov-brand-group">
          <div className="gov-ministry-block">
            <svg width="34" height="40" viewBox="0 0 36 42" fill="none" aria-hidden="true">
              <circle cx="18" cy="11" r="6" fill="#1e293b" opacity="0.9" />
              <path d="M10 19c2-2 14-2 16 0l-2 11H12L10 19Z" fill="#334155" />
              <circle cx="18" cy="24" r="2.2" fill="#f8fafc" />
              <path d="M9 33h18" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
              <text x="18" y="40" textAnchor="middle" fontSize="6" fontWeight="700" fill="#1e293b">NER</text>
            </svg>
            <div className="gov-ministry-text">
              Government Portal Concept
              <span>North Eastern Region Development</span>
            </div>
          </div>

          <div className="gov-vdivider" />

          <Link to="/" className="gov-app-brand">
            <svg width="44" height="32" viewBox="0 0 58 40" fill="none" aria-hidden="true">
              <path d="M4 32L20 9L31 23L39 14L54 32" stroke="#0d3b66" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M10 34C22 28 30 22 48 14" stroke="#14b8a6" strokeWidth="3" strokeLinecap="round" />
              <path d="M15 36C27 32 34 26 52 24" stroke="#1459b8" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <div>
              <div className="gov-app-title">NER SmartLogistics &amp;</div>
              <div className="gov-app-sub">Accessibility Intelligence Platform</div>
            </div>
          </Link>
        </div>

        <nav ref={navRef} className="gov-nav" aria-label="Primary Navigation">
          {/* 1. HOME */}
          <div className="pn-item-wrap" onMouseEnter={() => openMenu('home')} onMouseLeave={scheduleClose}>
            <Link
              to="/"
              className={`gov-nav-link ${isPath('/') ? 'gov-nav-home' : ''} ${activeMenu === 'home' && !isPath('/') ? 'is-hovered' : ''}`}
              onClick={closeNow}
            >
              <Home size={14} /> Home
            </Link>
            {activeMenu === 'home' && (
              <div className="pn-card pn-card-left" role="dialog" aria-label="Home preview card">
                <div className="pn-card-head" style={{ background: 'linear-gradient(135deg, #0f4c81 0%, #1d4ed8 100%)' }}>
                  <div className="pn-card-head-title"><Home size={15} /> NER Logistics Home</div>
                  <span className="pn-live-chip"><span className="pn-live-dot" /> Live</span>
                </div>
                <div className="pn-card-body">
                  <p className="pn-card-desc">
                    Live regional logistics, highway accessibility &amp; relief routing across {totalStates} North Eastern states.
                  </p>
                  <div className="pn-mini-stats">
                    <div className="pn-mini-stat"><strong>{activeShipments}</strong><span>Active Freight</span></div>
                    <div className="pn-mini-stat"><strong>{avgAccess}</strong><span>Access Score</span></div>
                    <div className="pn-mini-stat is-warn"><strong>{activeEmergencies}</strong><span>Alerts</span></div>
                  </div>
                  <div className="pn-card-links">
                    <Link to="/dashboard" onClick={closeNow} className="pn-link-row"><span>Regional Command Center</span><ArrowRight size={13} /></Link>
                    <Link to="/interactive" onClick={closeNow} className="pn-link-row"><span>Interactive Feature Lab</span><ArrowRight size={13} /></Link>
                    <Link to="/citizen/dashboard" onClick={closeNow} className="pn-link-row"><span>Track Parcel / Citizen Portal</span><ArrowRight size={13} /></Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. ABOUT */}
          <div className="pn-item-wrap" onMouseEnter={() => openMenu('about')} onMouseLeave={scheduleClose}>
            <Link
              to="/about"
              className={`gov-nav-link ${isPath('/about') ? 'gov-nav-home' : ''} ${activeMenu === 'about' && !isPath('/about') ? 'is-hovered' : ''}`}
              onClick={closeNow}
            >
              <Info size={14} /> About
            </Link>
            {activeMenu === 'about' && (
              <div className="pn-card pn-card-center" role="dialog" aria-label="About preview card">
                <div className="pn-card-head" style={{ background: 'linear-gradient(135deg, #0f766e 0%, #0d9488 100%)' }}>
                  <div className="pn-card-head-title"><Info size={15} /> About the Platform</div>
                  <span className="pn-tag-chip">Live DB</span>
                </div>
                <div className="pn-card-body">
                  <p className="pn-card-desc">
                    Built for highway planners, district officers, transporters, and citizens working across mountain and valley corridors.
                  </p>
                  <div className="pn-bullet-grid">
                    <span><ShieldCheck size={12} /> {totalStates} NER States</span>
                    <span><MapPin size={12} /> {totalNodes} GIS Nodes</span>
                    <span><Layers size={12} /> {kpis?.totalRoads ?? '—'} Corridors</span>
                    <span><Truck size={12} /> {kpis ? `${kpis.activeVehicles}/${kpis.totalVehicles}` : '—'} Fleet</span>
                  </div>
                  <div className="pn-card-links">
                    <Link to="/about" onClick={closeNow} className="pn-link-row is-primary"><span>Open Full About Page</span><ArrowRight size={13} /></Link>
                    <Link to="/architecture" onClick={closeNow} className="pn-link-row"><span>Platform Architecture</span><ArrowRight size={13} /></Link>
                    <Link to="/roadmap" onClick={closeNow} className="pn-link-row"><span>2027 Rollout Roadmap</span><ArrowRight size={13} /></Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. SERVICES */}
          <div className="pn-item-wrap" onMouseEnter={() => openMenu('services')} onMouseLeave={scheduleClose}>
            <button
              type="button"
              className={`gov-nav-link ${activeMenu === 'services' ? 'gov-nav-services-active' : ''}`}
              aria-expanded={activeMenu === 'services'}
              onClick={() => (activeMenu === 'services' ? closeNow() : openMenu('services'))}
            >
              <Layers size={14} /> Services
              <ChevronDown size={13} style={{ transition: 'transform 0.25s ease', transform: activeMenu === 'services' ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {activeMenu === 'services' && (
              <div className="gov-dropdown gov-dropdown-live pn-services-card" role="menu">
                <div className="gov-dropdown-head">
                  <span>Platform Services</span>
                  <span className="gov-dropdown-live-badge"><span className="gov-svc-blink-dot" /> Live</span>
                </div>
                {SERVICE_LINKS.map((item, idx) => {
                  const SvcIcon = item.Icon;
                  const theme = SERVICE_COLORS[(idx + serviceTick) % SERVICE_COLORS.length];
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      role="menuitem"
                      className="gov-svc-item"
                      style={{ '--svc-idx': idx, '--svc-fg': theme.fg, '--svc-bg': theme.bg, '--svc-border': theme.border, '--svc-glow': theme.glow }}
                      onClick={closeNow}
                    >
                      <span className="gov-svc-icon"><SvcIcon size={14} /></span>
                      <span className="gov-svc-label">{item.label}</span>
                      <span className="gov-svc-blink-dot" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4. GIS MAP */}
          <div className="pn-item-wrap" onMouseEnter={() => openMenu('map')} onMouseLeave={scheduleClose}>
            <Link
              to="/map"
              className={`gov-nav-link ${isPath('/map') ? 'gov-nav-home' : ''} ${activeMenu === 'map' && !isPath('/map') ? 'is-hovered' : ''}`}
              onClick={closeNow}
            >
              <MapPin size={14} /> GIS Map
            </Link>
            {activeMenu === 'map' && (
              <div className="pn-card pn-card-center" role="dialog" aria-label="GIS Map preview card">
                <div className="pn-card-head" style={{ background: 'linear-gradient(135deg, #0369a1 0%, #0284c7 100%)' }}>
                  <div className="pn-card-head-title"><MapPin size={15} /> Interactive NER GIS Map</div>
                  <span className="pn-live-chip"><span className="pn-live-dot" /> Live</span>
                </div>
                <div className="pn-card-body">
                  <p className="pn-card-desc">
                    Compare safest vs. fastest highways, check landslide alerts, and inspect road accessibility live.
                  </p>
                  <div className="pn-state-chips">
                    {liveStates.length > 0 ? liveStates.map((s) => (
                      <span key={s} className="pn-state-chip">{s.replace(' Pradesh', '')}</span>
                    )) : <span className="pn-state-chip">Loading states…</span>}
                  </div>
                  <div className="pn-card-meta">
                    <span className="is-bad">● {blockedRoads} Blocked</span>
                    <span className="is-ok">● {kpis ? kpis.totalRoads - kpis.blockedRoads : '—'} Open / Watch</span>
                  </div>
                  <div className="pn-card-links">
                    <Link to="/map" onClick={closeNow} className="pn-link-row is-primary"><span>Open Full GIS Map</span><ArrowRight size={13} /></Link>
                    <Link to="/accessibility" onClick={closeNow} className="pn-link-row"><span>Accessibility Index</span><ArrowRight size={13} /></Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 5. CONTACT (Active Card — saves directly to MongoDB backend) */}
          <div className="pn-item-wrap" onMouseEnter={() => openMenu('contact')} onMouseLeave={scheduleClose}>
            <Link
              to="/contact"
              className={`gov-nav-link ${isPath('/contact') ? 'gov-nav-home' : ''} ${activeMenu === 'contact' && !isPath('/contact') ? 'is-hovered' : ''}`}
              onClick={closeNow}
            >
              <PhoneCall size={14} /> Contact
            </Link>
            {activeMenu === 'contact' && (
              <div
                className="pn-card pn-card-right pn-contact-active-card"
                role="dialog"
                aria-label="Active Contact card"
                onFocusCapture={() => setContactPinned(true)}
              >
                <div className="pn-card-head" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #0f766e 100%)' }}>
                  <div className="pn-card-head-title"><PhoneCall size={15} /> Quick Contact Desk</div>
                  <span className="pn-live-chip"><span className="pn-live-dot" /> Active</span>
                </div>
                <div className="pn-card-body">
                  {hqOffice && (
                    <div className="pn-contact-mini-strip">
                      <span><Phone size={11} /> {hqOffice.phone}</span>
                      <span><Mail size={11} /> {hqOffice.email}</span>
                    </div>
                  )}

                  {cReceipt ? (
                    <div className="pn-contact-ok">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, color: '#14532d' }}>
                        <CheckCircle2 size={15} color="#16a34a" /> Saved in Backend!
                      </div>
                      <div style={{ fontSize: 11.5, color: '#166534' }}>
                        Ref ID: <strong className="mono">{cReceipt.id}</strong> — stored in MongoDB Atlas.
                      </div>
                      <button
                        type="button"
                        className="pn-auth-btn"
                        style={{ padding: '6px 10px', fontSize: 11.5 }}
                        onClick={() => setCReceipt(null)}
                      >
                        Send Another
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleQuickContact} className="pn-contact-form">
                      <input
                        className="input pn-input"
                        required
                        minLength={2}
                        value={cForm.name}
                        onChange={(e) => setCForm({ ...cForm, name: e.target.value })}
                        placeholder="Your full name *"
                        aria-label="Your full name"
                      />
                      <input
                        className="input pn-input"
                        type="email"
                        required
                        value={cForm.email}
                        onChange={(e) => setCForm({ ...cForm, email: e.target.value })}
                        placeholder="Email address *"
                        aria-label="Email address"
                      />
                      <select
                        className="select pn-input"
                        value={cForm.state}
                        onChange={(e) => setCForm({ ...cForm, state: e.target.value })}
                        aria-label="State"
                      >
                        {['Assam', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim', 'Other'].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      <textarea
                        className="textarea pn-input"
                        rows={2}
                        required
                        minLength={10}
                        value={cForm.message}
                        onChange={(e) => setCForm({ ...cForm, message: e.target.value })}
                        placeholder="Message (min 10 chars) *"
                        aria-label="Message"
                      />
                      {cErr && <div className="pn-contact-err">{cErr}</div>}
                      <button type="submit" disabled={cBusy} className="pn-auth-btn is-primary" style={{ background: '#0f766e', borderColor: '#0f766e' }}>
                        <Send size={13} /> {cBusy ? 'Saving…' : 'Send & Save to Backend'}
                      </button>
                    </form>
                  )}

                  <div className="pn-card-links">
                    <Link to="/contact" onClick={closeNow} className="pn-link-row">
                      <span>Open Full Contact Page ({liveOffices.length || '—'} Desks)</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 6. CAREER */}
          <div className="pn-item-wrap" onMouseEnter={() => openMenu('career')} onMouseLeave={scheduleClose}>
            <Link
              to="/career"
              className={`gov-nav-link ${isPath('/career') ? 'gov-nav-home' : ''} ${activeMenu === 'career' && !isPath('/career') ? 'is-hovered' : ''}`}
              onClick={closeNow}
            >
              <Briefcase size={14} /> Career
            </Link>
            {activeMenu === 'career' && (
              <div className="pn-card pn-card-right" role="dialog" aria-label="Career preview card">
                <div className="pn-card-head" style={{ background: 'linear-gradient(135deg, #6d28d9 0%, #7c3aed 100%)' }}>
                  <div className="pn-card-head-title"><Briefcase size={15} /> Careers at NER Logistics</div>
                  <span className="pn-hire-chip">{liveRoles.length} Open</span>
                </div>
                <div className="pn-card-body">
                  <p className="pn-card-desc">
                    Join engineers, GIS specialists, and field coordinators improving connectivity across North East India.
                  </p>
                  <div className="pn-role-preview">
                    {liveRoles.length > 0 ? liveRoles.slice(0, 3).map((r) => (
                      <Link key={r.id} to="/career" onClick={closeNow} className="pn-role-mini">
                        <strong>{r.title}</strong>
                        <small>{r.location} · {r.workMode}</small>
                      </Link>
                    )) : <div className="pn-card-desc">Loading open positions…</div>}
                  </div>
                  <div className="pn-card-links">
                    <Link to="/career" onClick={closeNow} className="pn-link-row is-primary">
                      <span>View All {liveRoles.length} Open Roles</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="gov-nav-sep" />

          {/* 7. NOTIFICATIONS BELL */}
          <div className="pn-item-wrap" onMouseEnter={() => openMenu('bell')} onMouseLeave={scheduleClose}>
            <button
              type="button"
              className={`gov-bell-btn ${activeMenu === 'bell' ? 'is-hovered' : ''}`}
              onClick={() => (activeMenu === 'bell' ? closeNow() : openMenu('bell'))}
              title="Notifications"
              aria-label="Notifications"
              aria-expanded={activeMenu === 'bell'}
            >
              <Bell size={16} />
              {unreadCount > 0 && <span className="gov-bell-badge">{unreadCount}</span>}
            </button>
            {activeMenu === 'bell' && (
              <div className="pn-card pn-card-right pn-notif-card" role="dialog" aria-label="Notifications preview card">
                <div className="pn-card-head" style={{ background: 'linear-gradient(135deg, #b45309 0%, #d97706 100%)' }}>
                  <div className="pn-card-head-title"><Bell size={15} /> Alerts &amp; Updates ({unreadCount})</div>
                  {unreadCount > 0 && (
                    <button type="button" className="pn-head-action" onClick={handleReadAll}>Mark read</button>
                  )}
                </div>
                <div className="pn-notif-list">
                  {notifications.length === 0 ? (
                    <div className="pn-notif-empty">All clear — no new regional alerts right now.</div>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className={`pn-notif-row ${!n.read ? 'is-unread' : ''}`}>
                        <div className="pn-notif-title">{n.title}</div>
                        <div className="pn-notif-msg">{n.message}</div>
                      </div>
                    ))
                  )}
                </div>
                <div className="pn-card-foot">
                  <Link to="/emergency/dashboard" onClick={closeNow} className="pn-link-row">
                    <span>Open Emergency Console</span><ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* 8. LOGIN / PROFILE */}
          {!user ? (
            <div className="pn-item-wrap" onMouseEnter={() => openMenu('login')} onMouseLeave={scheduleClose}>
              <button
                type="button"
                className={`gov-login-btn ${activeMenu === 'login' ? 'is-hovered' : ''}`}
                onClick={() => { closeNow(); openAuthDrawer('login'); }}
              >
                <User size={15} /> Login
              </button>
              {activeMenu === 'login' && (
                <div className="pn-card pn-card-right" role="dialog" aria-label="Account access card">
                  <div className="pn-card-head" style={{ background: 'linear-gradient(135deg, #1459b8 0%, #0f3d85 100%)' }}>
                    <div className="pn-card-head-title"><User size={15} /> Portal Sign In</div>
                    <span className="pn-tag-chip">8 Roles</span>
                  </div>
                  <div className="pn-card-body">
                    <p className="pn-card-desc">
                      Access role-verified dashboards for Admin, Government, Logistics, Warehouse, Emergency, Driver, or Citizen users.
                    </p>
                    <div className="pn-auth-actions">
                      <button type="button" className="pn-auth-btn is-primary" onClick={() => { closeNow(); openAuthDrawer('login'); }}>
                        <User size={14} /> Sign In to Dashboard
                      </button>
                      <button type="button" className="pn-auth-btn" onClick={() => { closeNow(); openAuthDrawer('register'); }}>
                        <UserPlus size={14} /> Create New Account
                      </button>
                    </div>
                    <div className="pn-card-links">
                      <Link to="/forgot-password" onClick={closeNow} className="pn-link-row"><span>Forgot Password?</span><ArrowRight size={13} /></Link>
                      <Link to="/rbac" onClick={closeNow} className="pn-link-row"><span>View Role Access Matrix</span><ArrowRight size={13} /></Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="gov-profile-wrap pn-item-wrap" onMouseEnter={() => openMenu('profile')} onMouseLeave={scheduleClose}>
              <button
                type="button"
                className={`gov-profile-btn ${activeMenu === 'profile' ? 'is-open' : ''}`}
                style={{ '--prof-col': userAccent }}
                aria-haspopup="menu"
                aria-expanded={activeMenu === 'profile'}
                aria-label="Open profile menu"
                onClick={() => (activeMenu === 'profile' ? closeNow() : openMenu('profile'))}
              >
                <span className="gov-profile-avatar"><User size={16} /></span>
                <span className="gov-profile-online" aria-hidden="true" />
              </button>
              {activeMenu === 'profile' && (
                <div className="gov-profile-card" role="menu">
                  <div className="gov-profile-card-head">
                    <span className="gov-profile-card-avatar" style={{ background: userAccent }}>{userInitials}</span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="gov-profile-name">{user.name}</div>
                      <div className="gov-profile-email">{user.email}</div>
                      <span className="gov-profile-role-pill" style={{ color: userAccent, borderColor: `${userAccent}40`, background: `${userAccent}12` }}>
                        {user.customRole || roleMeta?.label || roleMeta?.short || user.role}
                      </span>
                    </div>
                  </div>
                  <div className="gov-profile-menu-list">
                    <button type="button" role="menuitem" className="gov-profile-item" onClick={() => { closeNow(); navigate(userDashboardRoute); }}>
                      <span className="gov-profile-item-ico" style={{ color: userAccent, background: `${userAccent}14` }}><LayoutDashboard size={15} /></span>
                      <span className="gov-profile-item-text"><strong>Dashboard</strong><small>{roleMeta?.short || user.role} portal</small></span>
                      <ArrowRight size={13} className="gov-profile-arrow" />
                    </button>
                    <Link to="/settings" role="menuitem" className="gov-profile-item" onClick={closeNow}>
                      <span className="gov-profile-item-ico" style={{ color: '#475569', background: '#f1f5f9' }}><Settings size={15} /></span>
                      <span className="gov-profile-item-text"><strong>Profile Settings</strong><small>Account &amp; preferences</small></span>
                      <ArrowRight size={13} className="gov-profile-arrow" />
                    </Link>
                  </div>
                  <div className="gov-profile-card-foot">
                    <button type="button" role="menuitem" className="gov-profile-logout" onClick={() => { closeNow(); logout(); navigate('/'); }}>
                      <LogOut size={15} /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
