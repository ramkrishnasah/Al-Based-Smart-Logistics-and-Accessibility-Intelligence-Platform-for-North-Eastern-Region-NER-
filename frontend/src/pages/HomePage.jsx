import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Maximize2,
  Navigation,
  Package,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Route,
  Search,
  ShieldAlert,
  Siren,
  TrendingUp,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import PublicNavbar from '../components/PublicNavbar';
import HeroLiveModal from '../components/HeroLiveModal';
import useLiveRefresh from '../hooks/useLiveRefresh';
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

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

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
  const [liveStatModal, setLiveStatModal] = useState(null); // 'states'|'corridors'|'fleet'|'access'|null
  const [lastSyncedTime, setLastSyncedTime] = useState('');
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

  const loadLive = useCallback(() => {
    return Promise.all([
      api
        .getOverview(1)
        .then((d) => {
          setOverview(d);
          setNotifications(d.notifications || []);
          setLastSyncedTime(
            new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          );
        })
        .catch(() => {}),
      api
        .getGisNetwork(1)
        .then((g) => {
          setNodes(g.nodes || []);
          setEdges(g.edges || []);
        })
        .catch(() => {}),
    ]);
  }, []);

  useEffect(() => {
    loadLive();
    runRouteSearch('GHY', 'SIL', 'safest');
    runTrackSearch('SHP-101');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLiveRefresh(loadLive, 10000);

  // Smooth scroll-reveal observer for Home Page sections
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.gov-reveal'));
    if (!els.length) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const liveTickerItems = [
    ...(overview?.stateSummary || []).map((st) => ({
      id: `st-${st.state}`,
      dot: st.blockedRoads > 0 ? '#f97316' : '#22c55e',
      label: `${st.state}`,
      value: `${st.avgAccessibility}% Access · ${st.shipments} Shipments`,
      to: '/state/dashboard',
    })),
    ...(overview?.activeEmergencies || [])
      .filter((e) => e.status !== 'resolved')
      .map((em) => ({
        id: `em-${em.id}`,
        dot: '#ef4444',
        label: `ALERT · ${em.state}`,
        value: em.title,
        to: '/emergency/dashboard',
      })),
  ];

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

  const nodeName = (id) => nodes.find((n) => n.id === id)?.name || id;
  const alertRoads = edges.filter((e) => e.status === 'blocked' || e.risk?.level === 'high').slice(0, 4);

  const modules = [
    {
      title: 'Smart Route Optimization',
      desc: 'AI-based A* & Dijkstra routing balancing distance, ETA, terrain & blockages.',
      stat: overview ? `${overview.kpis.totalRoads} Corridors` : 'Loading…',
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
      stat: overview ? `${overview.kpis.activeVehicles}/${overview.kpis.totalVehicles} Active` : 'Loading…',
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
      stat: overview ? `${overview.kpis.highRiskRoads} High Risk` : 'Loading…',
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
      stat: overview ? `${overview.kpis.avgAccessScore}/100 Avg` : 'Loading…',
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
      stat: overview ? `${overview.kpis.lowStockCount} Low SKUs` : 'Loading…',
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
      stat: overview ? `${overview.kpis.activeEmergencies} Active` : 'Loading…',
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
      <PublicNavbar
        overview={overview}
        notifications={notifications}
        onNotificationsRead={markAllRead}
      />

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
              for <span className="blue">North Eastern Region (NER) India</span>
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

            <div className="gov-hero-stats" role="group" aria-label="Live regional statistics">
              <button
                type="button"
                className="gov-hero-stat is-live"
                onClick={() => setLiveStatModal('states')}
                title="View live 8-state connectivity breakdown"
              >
                <span className="gov-stat-live-row">
                  <span className="gov-stat-dot" />
                  <small>LIVE</small>
                </span>
                <strong>{overview?.kpis?.totalStates ?? '—'}</strong>
                <span>NER States</span>
                <em>View states →</em>
              </button>
              <button
                type="button"
                className="gov-hero-stat is-live"
                onClick={() => setLiveStatModal('corridors')}
                title="Inspect all live mapped corridors & closures"
              >
                <span className="gov-stat-live-row">
                  <span className="gov-stat-dot" />
                  <small>{overview ? `${overview.kpis.blockedRoads} blocked` : 'LIVE'}</small>
                </span>
                <strong>{overview?.kpis?.totalRoads ?? '—'}</strong>
                <span>Corridors Mapped</span>
                <em>Check roads →</em>
              </button>
              <button
                type="button"
                className="gov-hero-stat is-live"
                onClick={() => setLiveStatModal('fleet')}
                title="Open live fleet tracker & GPS ping"
              >
                <span className="gov-stat-live-row">
                  <span className="gov-stat-dot" />
                  <small>GPS</small>
                </span>
                <strong>{overview ? `${overview.kpis.activeVehicles}/${overview.kpis.totalVehicles}` : '—'}</strong>
                <span>Active Fleet</span>
                <em>Track fleet →</em>
              </button>
              <button
                type="button"
                className="gov-hero-stat is-live"
                onClick={() => setLiveStatModal('access')}
                title="Open live accessibility score ranking"
              >
                <span className="gov-stat-live-row">
                  <span className="gov-stat-dot" />
                  <small>{lastSyncedTime ? lastSyncedTime : 'LIVE'}</small>
                </span>
                <strong>{overview ? `${overview.kpis.avgAccessScore}/100` : '—'}</strong>
                <span>Avg Access Score</span>
                <em>View ranking →</em>
              </button>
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

      {/* Live Interactive Hero Stat Drill-Down Modal */}
      {liveStatModal && (
        <HeroLiveModal
          type={liveStatModal}
          onClose={() => setLiveStatModal(null)}
          overview={overview}
          nodes={nodes}
          edges={edges}
          onDataUpdated={loadLive}
        />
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
      <section className="gov-ribbon-section gov-reveal">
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

      {/* Overflowing Live Marquee Ticker (real-time MongoDB Atlas feed) */}
      {liveTickerItems.length > 0 && (
        <section className="gov-overflow-strip" aria-label="Live regional corridor updates">
          <div className="gov-overflow-badge">
            <span className="gov-stat-dot" /> LIVE FEED
          </div>
          <div className="gov-overflow-viewport">
            <div className="gov-overflow-track">
              {[...liveTickerItems, ...liveTickerItems].map((item, idx) => (
                <Link key={`${item.id}-${idx}`} to={item.to} className="gov-overflow-chip">
                  <span className="gov-overflow-dot" style={{ background: item.dot }} />
                  <strong>{item.label}</strong>
                  <span>{item.value}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* About the Platform Split Banner */}
      <section id="about-platform" className="gov-about-section gov-reveal">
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
