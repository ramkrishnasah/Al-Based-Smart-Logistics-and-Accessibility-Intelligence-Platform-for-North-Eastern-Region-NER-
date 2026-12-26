import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Briefcase,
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
import { OPEN_ROLES } from '../data/careersData';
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

const NER_STATES = ['Assam', 'Arunachal', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim'];

export default function PublicNavbar({ overview: overviewProp, notifications: notificationsProp, onNotificationsRead }) {
  const { user, roleMeta, logout, openAuthDrawer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeMenu, setActiveMenu] = useState(null); // 'home'|'about'|'services'|'map'|'contact'|'career'|'bell'|'login'|'profile'|null
  const [serviceTick, setServiceTick] = useState(0);
  const closeTimerRef = useRef(null);
  const navRef = useRef(null);

  const [localOverview, setLocalOverview] = useState(null);
  const [localNotifs, setLocalNotifs] = useState([]);

  const overview = overviewProp || localOverview;
  const notifications = Array.isArray(notificationsProp) ? notificationsProp : localNotifs;

  // Fetch light overview & notifications when used outside HomePage
  useEffect(() => {
    if (overviewProp && notificationsProp) return undefined;
    let alive = true;
    if (!overviewProp) {
      api.getOverview().then((d) => alive && setLocalOverview(d)).catch(() => {});
    }
    if (!notificationsProp) {
      api.getNotifications().then((d) => alive && setLocalNotifs(d.notifications || [])).catch(() => {});
    }
    return () => { alive = false; };
  }, [overviewProp, notificationsProp]);

  const unreadCount = notifications.filter((n) => !n.read).length;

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
    setActiveMenu(null);
  };

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }, []);

  // Animate service dropdown colors every 1s when open
  useEffect(() => {
    if (activeMenu !== 'services') return undefined;
    const timer = setInterval(() => {
      setServiceTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeMenu]);

  // Outside click & Escape close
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
        // ignore unauthenticated read-all error
      }
    }
  }

  const isPath = (p) => location.pathname === p;

  const activeShipments = overview?.kpis?.activeShipments ?? 9;
  const activeEmergencies = overview?.kpis?.activeEmergencies ?? 3;
  const avgAccess = overview?.kpis?.avgAccessibility ?? 67;
  const blockedRoads = overview?.kpis?.blockedEdges ?? 2;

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
          <div
            className="pn-item-wrap"
            onMouseEnter={() => openMenu('home')}
            onMouseLeave={scheduleClose}
          >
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
                  <div className="pn-card-head-title">
                    <Home size={15} /> NER Logistics Home
                  </div>
                  <span className="pn-live-chip"><span className="pn-live-dot" /> Live</span>
                </div>
                <div className="pn-card-body">
                  <p className="pn-card-desc">
                    Unified regional logistics, highway accessibility &amp; relief routing across all 8 North Eastern states.
                  </p>
                  <div className="pn-mini-stats">
                    <div className="pn-mini-stat">
                      <strong>{activeShipments}</strong>
                      <span>Active Freight</span>
                    </div>
                    <div className="pn-mini-stat">
                      <strong>{avgAccess}%</strong>
                      <span>Access Score</span>
                    </div>
                    <div className="pn-mini-stat is-warn">
                      <strong>{activeEmergencies}</strong>
                      <span>Alerts</span>
                    </div>
                  </div>
                  <div className="pn-card-links">
                    <Link to="/dashboard" onClick={closeNow} className="pn-link-row">
                      <span>Regional Command Center</span>
                      <ArrowRight size={13} />
                    </Link>
                    <Link to="/interactive" onClick={closeNow} className="pn-link-row">
                      <span>Interactive Feature Lab</span>
                      <ArrowRight size={13} />
                    </Link>
                    <Link to="/citizen/dashboard" onClick={closeNow} className="pn-link-row">
                      <span>Track Parcel / Citizen Portal</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. ABOUT */}
          <div
            className="pn-item-wrap"
            onMouseEnter={() => openMenu('about')}
            onMouseLeave={scheduleClose}
          >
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
                  <div className="pn-card-head-title">
                    <Info size={15} /> About the Platform
                  </div>
                  <span className="pn-tag-chip">Est. 2026</span>
                </div>
                <div className="pn-card-body">
                  <p className="pn-card-desc">
                    Built for highway planners, district officers, transporters, and citizens working across mountain and valley corridors.
                  </p>
                  <div className="pn-bullet-grid">
                    <span><ShieldCheck size={12} /> 8 NER States</span>
                    <span><MapPin size={12} /> 27 GIS Nodes</span>
                    <span><Layers size={12} /> 8 Role Portals</span>
                    <span><Truck size={12} /> Live Fleet Sync</span>
                  </div>
                  <div className="pn-card-links">
                    <Link to="/about" onClick={closeNow} className="pn-link-row is-primary">
                      <span>Open Full About Page</span>
                      <ArrowRight size={13} />
                    </Link>
                    <Link to="/architecture" onClick={closeNow} className="pn-link-row">
                      <span>Platform Architecture</span>
                      <ArrowRight size={13} />
                    </Link>
                    <Link to="/roadmap" onClick={closeNow} className="pn-link-row">
                      <span>2027 Rollout Roadmap</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. SERVICES */}
          <div
            className="pn-item-wrap"
            onMouseEnter={() => openMenu('services')}
            onMouseLeave={scheduleClose}
          >
            <button
              type="button"
              className={`gov-nav-link ${activeMenu === 'services' ? 'gov-nav-services-active' : ''}`}
              aria-expanded={activeMenu === 'services'}
              onClick={() => (activeMenu === 'services' ? closeNow() : openMenu('services'))}
            >
              <Layers size={14} /> Services
              <ChevronDown
                size={13}
                style={{
                  transition: 'transform 0.25s ease',
                  transform: activeMenu === 'services' ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              />
            </button>

            {activeMenu === 'services' && (
              <div className="gov-dropdown gov-dropdown-live pn-services-card" role="menu">
                <div className="gov-dropdown-head">
                  <span>Platform Services</span>
                  <span className="gov-dropdown-live-badge">
                    <span className="gov-svc-blink-dot" /> Live
                  </span>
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
                      style={{
                        '--svc-idx': idx,
                        '--svc-fg': theme.fg,
                        '--svc-bg': theme.bg,
                        '--svc-border': theme.border,
                        '--svc-glow': theme.glow,
                      }}
                      onClick={closeNow}
                    >
                      <span className="gov-svc-icon">
                        <SvcIcon size={14} />
                      </span>
                      <span className="gov-svc-label">{item.label}</span>
                      <span className="gov-svc-blink-dot" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4. GIS MAP */}
          <div
            className="pn-item-wrap"
            onMouseEnter={() => openMenu('map')}
            onMouseLeave={scheduleClose}
          >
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
                  <div className="pn-card-head-title">
                    <MapPin size={15} /> Interactive NER GIS Map
                  </div>
                  <span className="pn-live-chip"><span className="pn-live-dot" /> Live</span>
                </div>
                <div className="pn-card-body">
                  <p className="pn-card-desc">
                    Compare safest vs. fastest highways, check landslide alerts, and inspect road accessibility across eight states.
                  </p>
                  <div className="pn-state-chips">
                    {NER_STATES.map((s) => (
                      <span key={s} className="pn-state-chip">{s}</span>
                    ))}
                  </div>
                  <div className="pn-card-meta">
                    <span className="is-bad">● {blockedRoads} Blocked / Restricted</span>
                    <span className="is-ok">● Open Detours Active</span>
                  </div>
                  <div className="pn-card-links">
                    <Link to="/map" onClick={closeNow} className="pn-link-row is-primary">
                      <span>Open Full GIS Map</span>
                      <ArrowRight size={13} />
                    </Link>
                    <Link to="/accessibility" onClick={closeNow} className="pn-link-row">
                      <span>Accessibility Index</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 5. CONTACT */}
          <div
            className="pn-item-wrap"
            onMouseEnter={() => openMenu('contact')}
            onMouseLeave={scheduleClose}
          >
            <Link
              to="/contact"
              className={`gov-nav-link ${isPath('/contact') ? 'gov-nav-home' : ''} ${activeMenu === 'contact' && !isPath('/contact') ? 'is-hovered' : ''}`}
              onClick={closeNow}
            >
              <PhoneCall size={14} /> Contact
            </Link>

            {activeMenu === 'contact' && (
              <div className="pn-card pn-card-right" role="dialog" aria-label="Contact preview card">
                <div className="pn-card-head" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)' }}>
                  <div className="pn-card-head-title">
                    <PhoneCall size={15} /> Contact &amp; Helpdesk
                  </div>
                  <span className="pn-tag-chip">4 Desks</span>
                </div>
                <div className="pn-card-body">
                  <div className="pn-contact-preview">
                    <div><MapPin size={13} /> <span>Dispur, Guwahati — 781006 (HQ)</span></div>
                    <div><Phone size={13} /> <span>+91 361 200 4500</span></div>
                    <div><Mail size={13} /> <span>helpdesk@nerlogistics.in</span></div>
                    <div><Clock size={13} /> <span>Mon–Sat · 9:00 AM – 6:00 PM IST</span></div>
                  </div>
                  <div className="pn-emergency-note">
                    <AlertTriangle size={13} /> Highway emergency line active 24×7
                  </div>
                  <div className="pn-card-links">
                    <Link to="/contact" onClick={closeNow} className="pn-link-row is-primary">
                      <span>Send Message / Contact Page</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 6. CAREER */}
          <div
            className="pn-item-wrap"
            onMouseEnter={() => openMenu('career')}
            onMouseLeave={scheduleClose}
          >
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
                  <div className="pn-card-head-title">
                    <Briefcase size={15} /> Careers at NER Logistics
                  </div>
                  <span className="pn-hire-chip">{OPEN_ROLES.length} Open</span>
                </div>
                <div className="pn-card-body">
                  <p className="pn-card-desc">
                    Join engineers, GIS specialists, and field coordinators improving connectivity across North East India.
                  </p>
                  <div className="pn-role-preview">
                    {OPEN_ROLES.slice(0, 3).map((r) => (
                      <Link key={r.id} to="/career" onClick={closeNow} className="pn-role-mini">
                        <strong>{r.title}</strong>
                        <small>{r.location} · {r.workMode}</small>
                      </Link>
                    ))}
                  </div>
                  <div className="pn-card-links">
                    <Link to="/career" onClick={closeNow} className="pn-link-row is-primary">
                      <span>View All {OPEN_ROLES.length} Open Roles</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="gov-nav-sep" />

          {/* 7. NOTIFICATIONS BELL */}
          <div
            className="pn-item-wrap"
            onMouseEnter={() => openMenu('bell')}
            onMouseLeave={scheduleClose}
          >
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
                  <div className="pn-card-head-title">
                    <Bell size={15} /> Alerts &amp; Updates ({unreadCount})
                  </div>
                  {unreadCount > 0 && (
                    <button type="button" className="pn-head-action" onClick={handleReadAll}>
                      Mark read
                    </button>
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
                    <span>Open Emergency Console</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* 8. LOGIN / PROFILE */}
          {!user ? (
            <div
              className="pn-item-wrap"
              onMouseEnter={() => openMenu('login')}
              onMouseLeave={scheduleClose}
            >
              <button
                type="button"
                className={`gov-login-btn ${activeMenu === 'login' ? 'is-hovered' : ''}`}
                onClick={() => {
                  closeNow();
                  openAuthDrawer('login');
                }}
              >
                <User size={15} /> Login
              </button>

              {activeMenu === 'login' && (
                <div className="pn-card pn-card-right" role="dialog" aria-label="Account access card">
                  <div className="pn-card-head" style={{ background: 'linear-gradient(135deg, #1459b8 0%, #0f3d85 100%)' }}>
                    <div className="pn-card-head-title">
                      <User size={15} /> Portal Sign In
                    </div>
                    <span className="pn-tag-chip">8 Roles</span>
                  </div>
                  <div className="pn-card-body">
                    <p className="pn-card-desc">
                      Access role-verified dashboards for Admin, Government, Logistics, Warehouse, Emergency, Driver, or Citizen users.
                    </p>
                    <div className="pn-auth-actions">
                      <button
                        type="button"
                        className="pn-auth-btn is-primary"
                        onClick={() => {
                          closeNow();
                          openAuthDrawer('login');
                        }}
                      >
                        <User size={14} /> Sign In to Dashboard
                      </button>
                      <button
                        type="button"
                        className="pn-auth-btn"
                        onClick={() => {
                          closeNow();
                          openAuthDrawer('register');
                        }}
                      >
                        <UserPlus size={14} /> Create New Account
                      </button>
                    </div>
                    <div className="pn-card-links">
                      <Link to="/forgot-password" onClick={closeNow} className="pn-link-row">
                        <span>Forgot Password?</span>
                        <ArrowRight size={13} />
                      </Link>
                      <Link to="/rbac" onClick={closeNow} className="pn-link-row">
                        <span>View Role Access Matrix</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div
              className="gov-profile-wrap pn-item-wrap"
              onMouseEnter={() => openMenu('profile')}
              onMouseLeave={scheduleClose}
            >
              <button
                type="button"
                className={`gov-profile-btn ${activeMenu === 'profile' ? 'is-open' : ''}`}
                style={{ '--prof-col': userAccent }}
                aria-haspopup="menu"
                aria-expanded={activeMenu === 'profile'}
                aria-label="Open profile menu"
                onClick={() => (activeMenu === 'profile' ? closeNow() : openMenu('profile'))}
              >
                <span className="gov-profile-avatar">
                  <User size={16} />
                </span>
                <span className="gov-profile-online" aria-hidden="true" />
              </button>

              {activeMenu === 'profile' && (
                <div className="gov-profile-card" role="menu">
                  <div className="gov-profile-card-head">
                    <span className="gov-profile-card-avatar" style={{ background: userAccent }}>
                      {userInitials}
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="gov-profile-name">{user.name}</div>
                      <div className="gov-profile-email">{user.email}</div>
                      <span
                        className="gov-profile-role-pill"
                        style={{ color: userAccent, borderColor: `${userAccent}40`, background: `${userAccent}12` }}
                      >
                        {user.customRole || roleMeta?.label || roleMeta?.short || user.role}
                      </span>
                    </div>
                  </div>

                  <div className="gov-profile-menu-list">
                    <button
                      type="button"
                      role="menuitem"
                      className="gov-profile-item"
                      onClick={() => {
                        closeNow();
                        navigate(userDashboardRoute);
                      }}
                    >
                      <span className="gov-profile-item-ico" style={{ color: userAccent, background: `${userAccent}14` }}>
                        <LayoutDashboard size={15} />
                      </span>
                      <span className="gov-profile-item-text">
                        <strong>Dashboard</strong>
                        <small>{roleMeta?.short || user.role} portal</small>
                      </span>
                      <ArrowRight size={13} className="gov-profile-arrow" />
                    </button>

                    <Link
                      to="/settings"
                      role="menuitem"
                      className="gov-profile-item"
                      onClick={closeNow}
                    >
                      <span className="gov-profile-item-ico" style={{ color: '#475569', background: '#f1f5f9' }}>
                        <Settings size={15} />
                      </span>
                      <span className="gov-profile-item-text">
                        <strong>Profile Settings</strong>
                        <small>Account &amp; preferences</small>
                      </span>
                      <ArrowRight size={13} className="gov-profile-arrow" />
                    </Link>
                  </div>

                  <div className="gov-profile-card-foot">
                    <button
                      type="button"
                      role="menuitem"
                      className="gov-profile-logout"
                      onClick={() => {
                        closeNow();
                        logout();
                        navigate('/');
                      }}
                    >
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
