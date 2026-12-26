import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileBarChart2,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Maximize2,
  Navigation,
  Package,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Route,
  Search,
  Settings,
  ShieldAlert,
  Siren,
  TrendingUp,
  Truck,
  User,
  Warehouse,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AuthSlideDrawer from '../components/AuthSlideDrawer';
import AiChatbot from '../components/AiChatbot';
import SiteFooter from '../components/SiteFooter';
import '../styles/HomePage.css';

function Module3DCard({ m, index }) {
  const Icon = m.icon;
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, lx: 50, ly: 35, active: false });

  function handleMove(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / Math.max(1, r.width);
    const ny = (e.clientY - r.top) / Math.max(1, r.height);
    setTilt({
      rx: +((0.5 - ny) * 14).toFixed(2),
      ry: +((nx - 0.5) * 16).toFixed(2),
      lx: Math.round(nx * 100),
      ly: Math.round(ny * 100),
      active: true,
    });
  }

  function handleLeave() {
    setTilt({ rx: 0, ry: 0, lx: 50, ly: 35, active: false });
  }

  return (
    <div className="gov-mod-3d-wrap" style={{ '--mod-delay': `${index * 60}ms` }}>
      <Link
        to={m.route}
        className={`gov-mod-card ${tilt.active ? 'is-tilting' : ''}`}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{
          '--mod-accent': m.accent,
          '--mod-grad': m.grad,
          '--mod-card-bg': m.cardBg,
          '--mod-border': m.border,
          '--mod-pill-bg': m.pillBg,
          '--mod-glow': m.glow,
          transform: tilt.active
            ? `perspective(1050px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-8px) scale(1.02)`
            : 'perspective(1050px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)',
        }}
      >
        {/* Dynamic cursor-tracked glossy 3D spotlight */}
        <span
          className="gov-mod-gloss"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${tilt.lx}% ${tilt.ly}%, rgba(255,255,255,0.68), transparent 62%)`,
          }}
          aria-hidden="true"
        />

        {/* Decorative 3D ambient corner orb */}
        <span className="gov-mod-orb" aria-hidden="true" />

        <div className="gov-mod-3d-layer" style={{ transform: 'translateZ(26px)' }}>
          <div className="flex justify-between items-center gap-2">
            <div className="gov-mod-icon" style={{ transform: 'translateZ(18px)' }}>
              <Icon size={24} strokeWidth={2.2} />
            </div>
            <span className="gov-mod-pill">
              <span className="gov-mod-dot" />
              {m.stat}
            </span>
          </div>

          <div className="gov-mod-title">{m.title}</div>
          <div className="gov-mod-desc">{m.desc}</div>
        </div>

        <div className="gov-mod-foot" style={{ transform: 'translateZ(22px)' }}>
          <span>Open Module</span>
          <span className="gov-mod-arrow-chip">
            <ArrowRight size={14} />
          </span>
        </div>
      </Link>
    </div>
  );
}

const ROLE_DASHBOARD_ROUTES = {
  admin: '/super-admin/dashboard',
  gov_authority: '/central/dashboard',
  accessibility_officer: '/accessibility/dashboard',
  emergency_team: '/emergency/dashboard',
  logistics_manager: '/logistics/dashboard',
  warehouse_manager: '/warehouse/dashboard',
  driver: '/driver/dashboard',
  citizen: '/citizen/dashboard',
};

const HERO_SLIDES = [
  {
    src: '/images/ner-hero-command-hd.jpg',
    label: 'AI Operations Desk',
    desc: 'Live GIS & corridor intelligence across 8 states',
  },
  {
    src: '/images/ner-hero-viaduct-hd.jpg',
    label: 'Mountain Highway Corridors',
    desc: 'Elevated viaducts & GPS-tracked hill freight',
  },
  {
    src: '/images/ner-hero-hub-hd.jpg',
    label: 'Smart Freight & Warehouses',
    desc: 'Intermodal hubs & real-time depot staging',
  },
  {
    src: '/images/ner-hero-relief-hd.jpg',
    label: 'Emergency Relief Convoys',
    desc: 'Monsoon-ready rescue routing & supply drops',
  },
  {
    src: '/images/ner-hero-sync-3d.jpg',
    label: 'Real-Time Supply Chain Sync',
    desc: 'Unified 3D synchronization across shippers, hubs & fleets',
    is3D: true,
  },
];

const SERVICE_LINKS = [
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

export default function HomePage() {
  const { user, roleMeta, logout, openAuthDrawer } = useAuth();
  const navigate = useNavigate();

  const [servicesOpen, setServicesOpen] = useState(false);
  const [serviceTick, setServiceTick] = useState(0);
  const servicesWrapRef = useRef(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickTrackOpen, setQuickTrackOpen] = useState(false);
  const profileWrapRef = useRef(null);
  const profileCloseTimer = useRef(null);

  const openProfileMenu = () => {
    if (profileCloseTimer.current) {
      clearTimeout(profileCloseTimer.current);
      profileCloseTimer.current = null;
    }
    setProfileOpen(true);
  };

  const scheduleCloseProfileMenu = () => {
    if (profileCloseTimer.current) clearTimeout(profileCloseTimer.current);
    profileCloseTimer.current = setTimeout(() => {
      setProfileOpen(false);
    }, 150);
  };

  useEffect(() => {
    return () => {
      if (profileCloseTimer.current) clearTimeout(profileCloseTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!profileOpen) return undefined;
    const onOutside = (e) => {
      if (profileWrapRef.current && !profileWrapRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [profileOpen]);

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
  useEffect(() => {
    if (!servicesOpen) return undefined;
    const timer = setInterval(() => {
      setServiceTick((t) => t + 1);
    }, 1000);
    const onOutsideClick = (e) => {
      if (servicesWrapRef.current && !servicesWrapRef.current.contains(e.target)) {
        setServicesOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setServicesOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      clearInterval(timer);
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [servicesOpen]);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [overview, setOverview] = useState(null);
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);

  // Below-hero interactive multi-tab widget
  const [widgetTab, setWidgetTab] = useState('route');
  const [from, setFrom] = useState('GHY');
  const [to, setTo] = useState('SIL');
  const [routeMode, setRouteMode] = useState('safest');
  const [routeRes, setRouteRes] = useState(null);
  const [routeBusy, setRouteBusy] = useState(false);
  const [trackCode, setTrackCode] = useState('SHP-101');
  const [tracked, setTracked] = useState(null);
  const [trackErr, setTrackErr] = useState('');

  // Interactive 3D rotational hero state
  const [heroRot, setHeroRot] = useState({ rx: 0, ry: -2 });
  const [autoRotate, setAutoRotate] = useState(true);
  const [heroHover, setHeroHover] = useState(false);
  const [heroDrag, setHeroDrag] = useState(null);
  const [heroLight, setHeroLight] = useState({ x: 68, y: 40 });
  const [hdModalOpen, setHdModalOpen] = useState(false);
  const [heroPreset, setHeroPreset] = useState('orbit'); // orbit | left | center | right
  const [heroSlide, setHeroSlide] = useState(0);
  const [prevHeroSlide, setPrevHeroSlide] = useState(null);
  const [slideAuto, setSlideAuto] = useState(true);

  const goToHeroSlide = (nextIdx) => {
    const normalized = (nextIdx + HERO_SLIDES.length) % HERO_SLIDES.length;
    setHeroSlide((cur) => {
      if (cur === normalized) return cur;
      setPrevHeroSlide(cur);
      return normalized;
    });
  };

  useEffect(() => {
    if (!slideAuto || heroHover || heroDrag || hdModalOpen) return undefined;
    const t = setInterval(() => {
      setHeroSlide((cur) => {
        setPrevHeroSlide(cur);
        return (cur + 1) % HERO_SLIDES.length;
      });
    }, 5500);
    return () => clearInterval(t);
  }, [slideAuto, heroHover, heroDrag, hdModalOpen]);

  useEffect(() => {
    if (prevHeroSlide === null) return undefined;
    const t = setTimeout(() => setPrevHeroSlide(null), 920);
    return () => clearTimeout(t);
  }, [prevHeroSlide]);

  function handleHeroMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    setHeroLight({ x: Math.round(nx * 100), y: Math.round(ny * 100) });
    if (heroDrag) {
      const dx = e.clientX - heroDrag.startX;
      const dy = e.clientY - heroDrag.startY;
      setHeroRot({
        rx: Math.max(-10, Math.min(10, heroDrag.rx - dy * 0.06)),
        ry: Math.max(-14, Math.min(14, heroDrag.ry + dx * 0.08)),
      });
      return;
    }
    setHeroRot({
      rx: +((0.5 - ny) * 8).toFixed(2),
      ry: +((nx - 0.5) * 11).toFixed(2),
    });
  }

  function handleHeroPointerDown(e) {
    if (e.target.closest('button, a, input, select')) return;
    setAutoRotate(false);
    setHeroPreset('custom');
    setHeroDrag({ startX: e.clientX, startY: e.clientY, rx: heroRot.rx, ry: heroRot.ry });
  }

  function handleHeroPointerUp() {
    setHeroDrag(null);
  }

  function applyHeroPreset(preset) {
    setHeroPreset(preset);
    if (preset === 'orbit') {
      setAutoRotate(true);
      setHeroRot({ rx: 0, ry: -2 });
    } else if (preset === 'left') {
      setAutoRotate(false);
      setHeroRot({ rx: 2, ry: -10 });
    } else if (preset === 'center') {
      setAutoRotate(false);
      setHeroRot({ rx: 0, ry: 0 });
    } else if (preset === 'right') {
      setAutoRotate(false);
      setHeroRot({ rx: -2, ry: 10 });
    }
  }

  useEffect(() => {
    api
      .getOverview(1)
      .then((d) => {
        setOverview(d);
        setNotifications(d.notifications || []);
      })
      .catch(() => {});
    api
      .getGisNetwork(1)
      .then((g) => {
        setNodes(g.nodes || []);
        setEdges(g.edges || []);
      })
      .catch(() => {});
    runRouteSearch('GHY', 'SIL', 'safest');
    runTrackSearch('SHP-101');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runRouteSearch(f = from, t = to, m = routeMode) {
    if (!f || !t || f === t) return;
    setRouteBusy(true);
    try {
      const res = await api.optimizeRoute({ from: f, to: t, mode: m, algorithm: 'astar' });
      setRouteRes(res);
    } catch {
      setRouteRes(null);
    } finally {
      setRouteBusy(false);
    }
  }

  async function runTrackSearch(codeOverride) {
    const q = (codeOverride ?? trackCode).trim();
    if (!q) return;
    setTrackErr('');
    try {
      const res = await api.trackShipment(q);
      setTracked(res.shipment);
    } catch (err) {
      setTracked(null);
      setTrackErr(err.message);
    }
  }

  async function markAllRead() {
    if (user) await api.readAllNotifications().catch(() => {});
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const nodeName = (id) => nodes.find((n) => n.id === id)?.name || id;
  const alertRoads = edges.filter((e) => e.status === 'blocked' || e.risk?.level === 'high').slice(0, 4);

  const modules = [
    {
      title: 'Smart Route Optimization',
      desc: 'AI-based A* & Dijkstra routing balancing distance, ETA, terrain & blockages.',
      stat: `${overview?.kpis?.totalRoads ?? 35} Corridors`,
      route: '/map',
      accent: '#0d9488',
      grad: 'linear-gradient(135deg, #0d9488 0%, #10b981 100%)',
      cardBg: 'linear-gradient(155deg, #f0fdfa 0%, #ecfdf5 45%, #ffffff 100%)',
      border: '#99f6e4',
      pillBg: '#ccfbf1',
      glow: 'rgba(13, 148, 136, 0.28)',
      icon: Route,
    },
    {
      title: 'Vehicle & Fleet Tracking',
      desc: 'Live GPS telemetry, shipment milestones, driver updates & anomaly flags.',
      stat: `${overview?.kpis?.activeVehicles ?? 6}/${overview?.kpis?.totalVehicles ?? 8} Active`,
      route: '/shipments',
      accent: '#1d4ed8',
      grad: 'linear-gradient(135deg, #2563eb 0%, #0284c7 100%)',
      cardBg: 'linear-gradient(155deg, #eff6ff 0%, #e0f2fe 45%, #ffffff 100%)',
      border: '#bfdbfe',
      pillBg: '#dbeafe',
      glow: 'rgba(37, 99, 235, 0.26)',
      icon: Truck,
    },
    {
      title: 'Disaster Risk Intelligence',
      desc: 'Landslide & flood risk indicators reacting to rainfall, slope & river proximity.',
      stat: `${overview?.kpis?.highRiskRoads ?? 7} High Risk`,
      route: '/risk-ai',
      accent: '#dc2626',
      grad: 'linear-gradient(135deg, #dc2626 0%, #ea580c 100%)',
      cardBg: 'linear-gradient(155deg, #fef2f2 0%, #fff7ed 50%, #ffffff 100%)',
      border: '#fecaca',
      pillBg: '#fee2e2',
      glow: 'rgba(220, 38, 38, 0.26)',
      icon: ShieldAlert,
    },
    {
      title: 'Accessibility Intelligence',
      desc: 'Weighted connectivity scores, remote village alerts & essential facility maps.',
      stat: `${overview?.kpis?.avgAccessScore ?? 66}/100 Avg`,
      route: '/accessibility',
      accent: '#15803d',
      grad: 'linear-gradient(135deg, #16a34a 0%, #22c55e 100%)',
      cardBg: 'linear-gradient(155deg, #f0fdf4 0%, #dcfce7 42%, #ffffff 100%)',
      border: '#bbf7d0',
      pillBg: '#dcfce7',
      glow: 'rgba(22, 163, 74, 0.26)',
      icon: Compass,
    },
    {
      title: 'Smart Warehouse & Stock',
      desc: 'Multi-depot inventory ledger, incoming/outgoing goods & reorder warnings.',
      stat: `${overview?.kpis?.lowStockCount ?? 2} Low SKUs`,
      route: '/warehouse',
      accent: '#7c3aed',
      grad: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 100%)',
      cardBg: 'linear-gradient(155deg, #f5f3ff 0%, #faf5ff 50%, #ffffff 100%)',
      border: '#ddd6fe',
      pillBg: '#ede9fe',
      glow: 'rgba(124, 58, 237, 0.26)',
      icon: Warehouse,
    },
    {
      title: 'Emergency Response Ops',
      desc: 'Disaster alerts, safe detour corridor planning & priority essential supplies.',
      stat: `${overview?.kpis?.activeEmergencies ?? 3} Active`,
      route: '/emergencies',
      accent: '#ea580c',
      grad: 'linear-gradient(135deg, #ea580c 0%, #f97316 100%)',
      cardBg: 'linear-gradient(155deg, #fff7ed 0%, #ffedd5 45%, #ffffff 100%)',
      border: '#fed7aa',
      pillBg: '#ffedd5',
      glow: 'rgba(234, 88, 12, 0.28)',
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="gov-page">
      {/* Clean White Header Bar */}
      <header className="gov-header">
        <div className="gov-wrap gov-header-inner">
          <div className="gov-brand-group">
            <div className="gov-ministry-block">
              <svg width="32" height="36" viewBox="0 0 36 42" fill="none" aria-hidden="true">
                <circle cx="18" cy="14" r="9" stroke="#1e293b" strokeWidth="1.6" fill="#f8fafc" />
                <circle cx="18" cy="14" r="4" fill="#1e293b" />
                <rect x="11" y="25" width="14" height="5" rx="1.5" fill="#1e293b" />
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
              <svg width="46" height="34" viewBox="0 0 58 40" fill="none" aria-hidden="true">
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

          <nav className="gov-nav" aria-label="Primary Navigation">
            <Link to="/" className="gov-nav-home">
              <Home size={15} /> Home
            </Link>

            <a href="#about-platform" className="gov-nav-link">About</a>

            <div ref={servicesWrapRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className={`gov-nav-link ${servicesOpen ? 'gov-nav-services-active' : ''}`}
                aria-expanded={servicesOpen}
                onClick={() => {
                  setServicesOpen((o) => {
                    if (!o) setServiceTick(0);
                    return !o;
                  });
                }}
              >
                Services
                <ChevronDown
                  size={14}
                  style={{
                    transition: 'transform 0.25s ease',
                    transform: servicesOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}
                />
              </button>
              {servicesOpen && (
                <div className="gov-dropdown gov-dropdown-live" role="menu">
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
                        onClick={() => setServicesOpen(false)}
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

            <Link to="/map" className="gov-nav-link">
              <MapPin size={15} /> GIS Map
            </Link>

            <div className="gov-nav-sep" />

            <button
              type="button"
              className="gov-nav-icon-btn is-teal"
              onClick={() => setQuickTrackOpen(true)}
              title="Quick Track Parcel (Live)"
              aria-label="Quick Track Parcel"
            >
              <Package size={16} />
            </button>

            <Link
              to="/emergency/dashboard"
              className="gov-nav-icon-btn is-crimson"
              title="Emergency Alerts & Rescue Ops"
              aria-label="Emergency Alerts"
            >
              <AlertTriangle size={16} />
              {(overview?.kpis?.activeEmergencies ?? 0) > 0 && (
                <span className="gov-icon-badge">{overview.kpis.activeEmergencies}</span>
              )}
            </Link>

            <Link
              to="/reports"
              className="gov-nav-icon-btn is-blue"
              title="Road Reports & Analytics"
              aria-label="Road Reports"
            >
              <FileBarChart2 size={16} />
            </Link>

            <button
              type="button"
              className="gov-bell-btn"
              onClick={() => setNotifOpen((o) => !o)}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={16} />
              {unreadCount > 0 && <span className="gov-bell-badge">{unreadCount}</span>}
            </button>

            {!user ? (
              <button
                type="button"
                className="gov-login-btn"
                onClick={() => openAuthDrawer('login')}
              >
                <User size={15} /> Login
              </button>
            ) : (
              <div
                ref={profileWrapRef}
                className="gov-profile-wrap"
                onMouseEnter={openProfileMenu}
                onMouseLeave={scheduleCloseProfileMenu}
              >
                <button
                  type="button"
                  className={`gov-profile-btn ${profileOpen ? 'is-open' : ''}`}
                  style={{ '--prof-col': userAccent }}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-label="Open profile menu"
                  onClick={() => setProfileOpen((o) => !o)}
                >
                  <span className="gov-profile-avatar">
                    <User size={16} />
                  </span>
                  <span className="gov-profile-online" aria-hidden="true" />
                </button>

                {profileOpen && (
                  <div
                    className="gov-profile-card"
                    role="menu"
                    onMouseEnter={openProfileMenu}
                    onMouseLeave={scheduleCloseProfileMenu}
                  >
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
                          setProfileOpen(false);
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
                        onClick={() => setProfileOpen(false)}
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
                          setProfileOpen(false);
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

            {notifOpen && (
              <div className="popover" style={{ top: 52, right: 0 }}>
                <div className="card-header" style={{ padding: '11px 14px' }}>
                  <strong style={{ fontSize: 13 }}>Notifications ({unreadCount})</strong>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
                </div>
                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                  {notifications.length === 0 ? (
                    <div className="card-pad muted text-sm">No notifications.</div>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} style={{ padding: '10px 14px', borderBottom: '1px solid #f1f5f9', background: n.read ? '#fff' : '#eff6ff' }}>
                        <div className="flex justify-between items-center gap-2">
                          <strong style={{ fontSize: 12.5 }}>{n.title}</strong>
                          <span className={`badge ${n.type === 'danger' ? 'badge-red' : n.type === 'warning' ? 'badge-amber' : 'badge-blue'}`}>{n.type}</span>
                        </div>
                        <div className="muted text-xs" style={{ marginTop: 3 }}>{n.message}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* Interactive 3D Rotational HD AI Command Center Hero Banner */}
      <section
        className={`gov-hero ${heroDrag ? 'is-dragging' : ''}`}
        onMouseMove={handleHeroMouseMove}
        onMouseEnter={() => setHeroHover(true)}
        onMouseLeave={() => {
          setHeroHover(false);
          setHeroDrag(null);
          if (heroPreset === 'orbit') setHeroRot({ rx: 0, ry: -2 });
        }}
        onMouseDown={handleHeroPointerDown}
        onMouseUp={handleHeroPointerUp}
        onDoubleClick={() => applyHeroPreset('center')}
      >
        {/* Ambient Deep Navy Outer Backdrop (tracks active slide) */}
        <div
          className="gov-hero-ambient"
          style={{ backgroundImage: `url('${HERO_SLIDES[heroSlide].src}')` }}
          aria-hidden="true"
        />

        {/* Interactive 3D Rotational HD Stage with Left → Right Slideshow */}
        <div
          className={`gov-hero-3d-stage ${autoRotate && !heroHover && !heroDrag ? 'is-autorotate' : ''}`}
          style={
            !autoRotate || heroHover || heroDrag
              ? {
                  transform: `perspective(1400px) rotateX(${heroRot.rx}deg) rotateY(${heroRot.ry}deg) scale(1.06)`,
                }
              : undefined
          }
          aria-hidden="true"
        >
          <div className="gov-hero-slides">
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === heroSlide;
              const isExiting = idx === prevHeroSlide && !isActive;
              const cls = [
                'gov-hero-slide',
                slide.is3D ? 'is-3d-slide' : '',
                isActive ? (prevHeroSlide !== null ? 'is-entering' : 'is-active') : isExiting ? 'is-exiting' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <div
                  key={slide.src}
                  className={cls}
                  style={{ backgroundImage: `url('${slide.src}')` }}
                >
                  {slide.is3D && <span className="gov-hero-3d-glare" aria-hidden="true" />}
                </div>
              );
            })}
          </div>
          {/* Moving Cyan Orbital Radar Rings floating inside the 3D scene */}
          <div className="gov-hero-orbit-ring ring-outer" />
          <div className="gov-hero-orbit-ring ring-inner" />
          <div className="gov-hero-orbit-dot" />
        </div>

        {/* Dynamic Specular Light Sheen following cursor */}
        <div
          className="gov-hero-sheen"
          style={{
            background: `radial-gradient(520px circle at ${heroLight.x}% ${heroLight.y}%, rgba(56, 189, 248, 0.20), transparent 62%)`,
          }}
          aria-hidden="true"
        />

        <div className="gov-hero-fade" aria-hidden="true" />

        <div className="gov-wrap gov-hero-inner">
          <div className="gov-hero-copy">
            <div className="gov-hero-eyebrow">
              <span className="gov-hero-live-dot" />
              North East India Transport Network &bull; 8 States
            </div>

            <h1 className="gov-hero-title">
              Smart Logistics and Regional<br />
              Connectivity Portal<br />
              for <span className="blue">North Eastern Region (NER)</span>
            </h1>

            <p className="gov-hero-tag">
              Safer Highways &nbsp;&bull;&nbsp; Reliable Supply Chains &nbsp;&bull;&nbsp; Stronger Communities
            </p>

            <div className="gov-hero-ctas">
              <button type="button" className="gov-btn-explore" onClick={() => navigate('/dashboard')}>
                Explore Platform <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="gov-btn-learn gov-btn-learn-dark"
                onClick={() => navigate('/interactive')}
              >
                <span style={{ width: 20, height: 20, borderRadius: '50%', background: '#38bdf8', color: '#041222', display: 'grid', placeItems: 'center' }}>
                  <Play size={10} fill="#041222" />
                </span>
                Live Command Map
              </button>
            </div>

            <div className="gov-hero-stats">
              <div className="gov-hero-stat">
                <strong>8</strong>
                <span>NER States</span>
              </div>
              <div className="gov-hero-stat">
                <strong>{overview?.kpis?.totalRoads ?? 35}</strong>
                <span>Corridors Mapped</span>
              </div>
              <div className="gov-hero-stat">
                <strong>{overview?.kpis?.activeVehicles ?? 6}/{overview?.kpis?.totalVehicles ?? 8}</strong>
                <span>Active Fleet</span>
              </div>
              <div className="gov-hero-stat">
                <strong>{overview?.kpis?.avgAccessScore ?? 66}/100</strong>
                <span>Avg Access Score</span>
              </div>
            </div>
          </div>

          <div className="gov-hero-right-spacer">
            <button
              type="button"
              className="gov-hero-open-map-pill"
              onClick={() => navigate('/interactive')}
            >
              <span className="gov-hero-live-dot" />
              Open Interactive HD Map <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* Live Quick-Track Modal triggered from Navbar Package Icon */}
      {quickTrackOpen && (
        <div className="modal-backdrop" style={{ zIndex: 140 }} onClick={() => setQuickTrackOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <div className="card-header" style={{ background: '#0f766e', color: '#fff', borderBottom: 'none' }}>
              <div className="card-title" style={{ color: '#fff' }}>
                <Package size={17} /> Quick Track Parcel
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: '#ffffff' }}
                onClick={() => setQuickTrackOpen(false)}
                aria-label="Close quick track"
              >
                <X size={16} />
              </button>
            </div>
            <div className="card-pad grid" style={{ gap: 12 }}>
              <div className="flex gap-2">
                <input
                  className="input mono"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="Enter ID (e.g. SHP-101)"
                  onKeyDown={(e) => e.key === 'Enter' && runTrackSearch(trackCode)}
                />
                <button type="button" className="btn btn-primary" onClick={() => runTrackSearch(trackCode)}>
                  <Search size={14} /> Track
                </button>
              </div>
              <div className="flex gap-1 flex-wrap">
                {['SHP-101', 'SHP-102', 'NER-MED-103', 'SHP-106'].map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: 11, padding: '3px 8px' }}
                    onClick={() => {
                      setTrackCode(id);
                      runTrackSearch(id);
                    }}
                  >
                    {id}
                  </button>
                ))}
              </div>
              {trackErr && <div className="alert-banner">{trackErr}</div>}
              {tracked && (
                <div style={{ padding: 13, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div className="flex justify-between items-center gap-2">
                    <div>
                      <div className="mono text-xs muted">{tracked.id} · {tracked.trackingCode}</div>
                      <strong style={{ fontSize: 14 }}>{tracked.title}</strong>
                    </div>
                    <span className={`badge ${tracked.status === 'delivered' ? 'badge-green' : tracked.status === 'delayed' ? 'badge-amber' : 'badge-blue'}`}>
                      {(tracked.status || 'pending').replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-sm" style={{ marginTop: 8 }}>
                    Route: <strong>{(tracked.routePathNames || []).join(' → ')}</strong>
                  </div>
                  <div className="text-xs muted" style={{ marginTop: 3 }}>
                    Driver: {tracked.driverName || 'Assigned soon'}
                  </div>
                  <div className="progress-track" style={{ marginTop: 10 }}>
                    <div className="progress-fill" style={{ width: `${tracked.progressPct || 0}%`, background: '#0f766e' }} />
                  </div>
                  <div className="text-xs muted" style={{ marginTop: 4 }}>{tracked.progressPct || 0}% completed</div>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setQuickTrackOpen(false)}>Close</button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setQuickTrackOpen(false);
                    navigate('/citizen/dashboard');
                  }}
                >
                  Open Full Portal <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full HD Uncropped Lightbox Modal */}
      {hdModalOpen && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 130, background: 'rgba(2, 6, 23, 0.88)', backdropFilter: 'blur(8px)' }}
          onClick={() => setHdModalOpen(false)}
        >
          <div
            style={{
              position: 'relative',
              maxWidth: 'min(1260px, 94vw)',
              width: '100%',
              borderRadius: 16,
              overflow: 'hidden',
              border: '1px solid rgba(56, 189, 248, 0.5)',
              background: '#030916',
              boxShadow: '0 28px 80px rgba(0, 0, 0, 0.72)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(6, 18, 38, 0.96)', borderBottom: '1px solid rgba(56,189,248,0.28)', color: '#e0f2fe' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <span className="gov-hero-live-dot" /> {HERO_SLIDES[heroSlide].label} &mdash; Full HD ({heroSlide + 1}/{HERO_SLIDES.length})
              </span>
              <div className="flex items-center gap-2">
                <button type="button" className="gov-slide-arrow" onClick={() => goToHeroSlide(heroSlide - 1)} aria-label="Previous image">
                  <ChevronLeft size={14} />
                </button>
                <button type="button" className="gov-slide-arrow" onClick={() => goToHeroSlide(heroSlide + 1)} aria-label="Next image">
                  <ChevronRight size={14} />
                </button>
                <button type="button" className="btn btn-sm" style={{ background: '#0ea5e9', color: '#031122', fontWeight: 800, border: 'none' }} onClick={() => { setHdModalOpen(false); navigate('/interactive'); }}>
                  Launch Live Map <ArrowRight size={13} />
                </button>
                <button type="button" onClick={() => setHdModalOpen(false)} aria-label="Close HD preview" style={{ width: 30, height: 30, borderRadius: 8, border: '1px solid rgba(148,163,184,0.35)', background: 'transparent', color: '#e2e8f0', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
                  <X size={15} />
                </button>
              </div>
            </div>
            <img
              src={HERO_SLIDES[heroSlide].src}
              alt={HERO_SLIDES[heroSlide].label}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          </div>
        </div>
      )}

      {/* Clean White 4-Feature Icon Ribbon */}
      <section className="gov-ribbon-section">
        <div className="gov-wrap" style={{ padding: 0 }}>
          <div className="gov-ribbon-grid">
            <Link to="/map" className="gov-ribbon-item">
              <div className="gov-rib-icon" style={{ background: '#e0edff', color: '#1459b8' }}>
                <Route size={28} />
              </div>
              <div className="gov-rib-label">AI Route<br />Optimization</div>
            </Link>

            <Link to="/accessibility" className="gov-ribbon-item">
              <div className="gov-rib-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
                <TrendingUp size={28} />
              </div>
              <div className="gov-rib-label">Accessibility<br />Intelligence</div>
            </Link>

            <Link to="/shipments" className="gov-ribbon-item">
              <div className="gov-rib-icon" style={{ background: '#ede9fe', color: '#4f46e5' }}>
                <Truck size={28} />
              </div>
              <div className="gov-rib-label">Smart Logistics<br />Management</div>
            </Link>

            <Link to="/emergencies" className="gov-ribbon-item">
              <div className="gov-rib-icon" style={{ background: '#ffedd5', color: '#ea580c' }}>
                <Siren size={28} />
              </div>
              <div className="gov-rib-label">Emergency<br />Support</div>
            </Link>
          </div>
        </div>
      </section>

      {/* About the Platform Split Banner */}
      <section id="about-platform" className="gov-about-section">
        <div className="gov-wrap gov-about-inner">
          <div className="gov-about-photo">
            <img src="/images/ner-3d-logistics.jpg" alt="Scenic North Eastern Region mountains and smart logistics network" />
          </div>

          <div className="gov-about-body">
            <h2>About the Platform</h2>
            <p>
              A unified and intelligent platform to enhance logistics, improve transportation accessibility,
              and support infrastructure planning across the North Eastern Region of India using the power
              of AI and GIS technology.
            </p>
            <button type="button" className="gov-btn-know" onClick={() => navigate('/rbac')}>
              Know More <ArrowRight size={15} />
            </button>
          </div>

          <div className="gov-slogan-box">
            <div className="gov-slogan-text">
              Connected North East…<br />
              Stronger India
            </div>
            <svg className="gov-tricolor" viewBox="0 0 220 26" fill="none" aria-hidden="true">
              <path d="M8 14C64 2 138 2 212 10" stroke="#FF9933" strokeWidth="5" strokeLinecap="round" />
              <path d="M18 18C74 9 144 9 208 15" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M26 22C82 14 148 14 204 20" stroke="#138808" strokeWidth="4.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </section>

      {/* Interactive Modules + Route / Track / Alerts Below */}
      <main className="gov-wrap gov-extra-sec">
        <div className="gov-sec-head">
          <div>
            <div className="gov-mod-eyebrow">Core Modules &bull; Hover to tilt</div>
            <h3>6 Core Platform Modules</h3>
            <p>Live AI routing, GPS fleet tracking, risk alerts, accessibility scoring, inventory &amp; emergency ops</p>
          </div>
          <Link to="/dashboard" className="btn btn-outline btn-sm">
            Command Center <ArrowRight size={13} />
          </Link>
        </div>

        <div className="gov-modules-grid">
          {modules.map((m, idx) => (
            <Module3DCard key={m.title} m={m} index={idx} />
          ))}
        </div>

        {/* Route Planner | Track Parcel | Road Alerts */}
        <div className="gov-widget">
          <div className="gov-widget-tabs">
            <button type="button" className={`gov-wtab ${widgetTab === 'route' ? 'active' : ''}`} onClick={() => setWidgetTab('route')}>
              <Route size={14} /> Route Planner
            </button>
            <button type="button" className={`gov-wtab ${widgetTab === 'track' ? 'active' : ''}`} onClick={() => setWidgetTab('track')}>
              <Package size={14} /> Track Parcel
            </button>
            <button type="button" className={`gov-wtab ${widgetTab === 'roads' ? 'active' : ''}`} onClick={() => setWidgetTab('roads')}>
              <ShieldAlert size={14} /> Road Alerts ({alertRoads.length})
            </button>
          </div>

          {widgetTab === 'route' && (
            <div>
              <div className="grid grid-3" style={{ gap: 8 }}>
                <select className="select" value={from} onChange={(e) => setFrom(e.target.value)}>
                  {nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
                </select>
                <select className="select" value={to} onChange={(e) => setTo(e.target.value)}>
                  {nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
                </select>
                <button type="button" className="btn btn-primary" disabled={routeBusy} onClick={() => runRouteSearch(from, to, routeMode)}>
                  {routeBusy ? 'Finding…' : 'Find Best Route'}
                </button>
              </div>
              <div className="flex gap-2" style={{ marginTop: 8 }}>
                {['safest', 'fastest', 'shortest'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className="chat-chip"
                    style={{ textTransform: 'capitalize', background: routeMode === m ? '#1459b8' : undefined, color: routeMode === m ? '#fff' : undefined, borderColor: routeMode === m ? '#1459b8' : undefined }}
                    onClick={() => {
                      setRouteMode(m);
                      runRouteSearch(from, to, m);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {routeRes?.primary && (
                <div style={{ marginTop: 11, padding: '11px 14px', borderRadius: 11, background: '#eff6ff', border: '1px solid #bfdbfe', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <strong style={{ color: '#1459b8' }}>{routeRes.primary.pathNames.join(' → ')}</strong>
                    <div className="text-xs muted">{routeRes.primary.totalDistanceKm} km · ~{(routeRes.primary.totalAiMinutes / 60).toFixed(1)} hrs · Risk {routeRes.primary.avgRisk}/100</div>
                  </div>
                  <Link to="/map" className="btn btn-outline btn-sm">View GIS Map →</Link>
                </div>
              )}
              {routeRes && !routeRes.safeRouteAvailable && (
                <div className="alert-banner text-xs" style={{ marginTop: 10 }}>{routeRes.alert}</div>
              )}
            </div>
          )}

          {widgetTab === 'track' && (
            <div>
              <div className="flex gap-2">
                <input className="input mono" value={trackCode} onChange={(e) => setTrackCode(e.target.value)} placeholder="Try SHP-101, SHP-102, NER-MED-103…" onKeyDown={(e) => e.key === 'Enter' && runTrackSearch()} />
                <button type="button" className="btn btn-primary" onClick={() => runTrackSearch()}><Search size={14} /> Track</button>
              </div>
              {trackErr && <div className="alert-banner text-xs" style={{ marginTop: 10 }}>{trackErr}</div>}
              {tracked && (
                <div style={{ marginTop: 11, padding: '11px 14px', borderRadius: 11, background: '#f0fdfa', border: '1px solid #99f6e4' }}>
                  <div className="flex justify-between items-center">
                    <strong>{tracked.title}</strong>
                    <span className="badge badge-blue">{tracked.status.replace('_', ' ')}</span>
                  </div>
                  <div className="text-xs muted" style={{ marginTop: 3 }}>{tracked.id} · Route: {tracked.routePathNames.join(' → ')} · {tracked.customerName}</div>
                  <div className="progress-track" style={{ marginTop: 8 }}>
                    <div className="progress-fill" style={{ width: `${tracked.progressPct}%`, background: '#1459b8' }} />
                  </div>
                </div>
              )}
            </div>
          )}

          {widgetTab === 'roads' && (
            <div className="grid" style={{ gap: 7 }}>
              {alertRoads.map((e) => (
                <div key={e.id} className="flex justify-between items-center" style={{ padding: '8px 11px', borderRadius: 10, background: e.status === 'blocked' ? '#fef2f2' : '#fffbeb', border: `1px solid ${e.status === 'blocked' ? '#fecaca' : '#fde68a'}` }}>
                  <div className="text-xs"><strong className="mono">{e.highway}</strong> · {nodeName(e.from)} ↔ {nodeName(e.to)}</div>
                  <span className={`badge ${e.status === 'blocked' ? 'badge-red' : 'badge-amber'}`}>{e.status === 'blocked' ? 'BLOCKED' : `Risk ${e.risk?.compositeRisk}`}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Centered Action Buttons Below All 6 Cards & Widget */}
        <div className="flex gap-3 flex-wrap" style={{ justifyContent: 'center', marginTop: 22 }}>
          <button type="button" className="gov-btn-explore" onClick={() => navigate('/dashboard')}>
            Open Command Center <ArrowRight size={16} />
          </button>
          <button type="button" className="gov-btn-learn" onClick={() => navigate('/map')}>
            <Navigation size={15} /> Interactive GIS Map
          </button>
        </div>
      </main>

      <SiteFooter />

      <AuthSlideDrawer />
      <AiChatbot />
    </div>
  );
}
