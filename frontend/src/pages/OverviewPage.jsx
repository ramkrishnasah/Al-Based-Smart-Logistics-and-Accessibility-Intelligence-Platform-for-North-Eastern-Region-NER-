import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  CloudRain,
  Compass,
  Info,
  MountainSnow,
  Navigation,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Route,
  Search,
  ShieldAlert,
  Truck,
  Warehouse,
  Waves,
  Zap,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import NerMap from '../components/NerMap';
import { BarChart } from '../components/Charts';
import '../styles/CommandCenter.css';

const THEMES = [
  { id: 'aurora', label: 'Aurora', dot: '#4f46e5' },
  { id: 'saffron', label: 'Saffron', dot: '#ff7a18' },
  { id: 'emerald', label: 'Emerald', dot: '#34d399' },
  { id: 'ivory', label: 'Ivory', dot: '#d97706' },
];

const STATES = [
  'All',
  'Assam',
  'Arunachal Pradesh',
  'Meghalaya',
  'Nagaland',
  'Manipur',
  'Mizoram',
  'Tripura',
  'Sikkim',
];

const LIVE_SCENARIOS = [
  {
    id: 'haflong',
    themeCls: 'sc-violet',
    tag: 'Assam · Landslide',
    title: 'NH-27 Haflong Washout Detour',
    desc: 'Heavy rain (140%) cuts direct Silchar freight. AI detours medical truck SHP-101 via NH-6 Shillong.',
    color: '#7c3aed',
    icon: Zap,
    from: 'GHY',
    to: 'SIL',
    mode: 'safest',
    rain: 1.4,
    state: 'Assam',
    beforeLabel: 'NH-27 Haflong Sector',
    beforeStatus: 'BLOCKED',
    beforeRisk: '92/100',
  },
  {
    id: 'mangan',
    themeCls: 'sc-magenta',
    tag: 'Sikkim · Flood Isolation',
    title: 'Mangan SH-310 Isolation Alert',
    desc: 'Teesta bank landslide isolates Mangan. Trigger oxygen stock check & Siliguri→Gangtok relief convoy.',
    color: '#be185d',
    icon: Waves,
    from: 'SLG',
    to: 'GTK',
    mode: 'safest',
    rain: 1.6,
    state: 'Sikkim',
    beforeLabel: 'SH-310 to Mangan',
    beforeStatus: 'CUT OFF',
    beforeRisk: '96/100',
  },
  {
    id: 'tawang',
    themeCls: 'sc-gold',
    tag: 'Arunachal · Mountain Pass',
    title: 'Tawang NH-13 Boulder Watch',
    desc: 'Steep Sela Pass slope triggers boulder advisory. Dispatch daylight convoy from Tezpur with ETA buffer.',
    color: '#a16207',
    icon: MountainSnow,
    from: 'TEZ',
    to: 'TAW',
    mode: 'safest',
    rain: 1.2,
    state: 'Arunachal Pradesh',
    beforeLabel: 'NH-13 Unassisted',
    beforeStatus: 'HIGH RISK',
    beforeRisk: '82/100',
  },
];

export default function OverviewPage() {
  const { user, rainfallMultiplier, setRainfallMultiplier, openAuthDrawer } = useAuth();
  const [theme, setTheme] = useState('aurora');
  const [data, setData] = useState(null);
  const [network, setNetwork] = useState(null);
  const [selectedState, setSelectedState] = useState('All');
  const [liveSync, setLiveSync] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');
  const [simBusy, setSimBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [activeScenario, setActiveScenario] = useState(LIVE_SCENARIOS[0].id);
  const [scLayout, setScLayout] = useState('grid'); // grid | horiz | vert
  const [scIndex, setScIndex] = useState(0);
  const [scAuto, setScAuto] = useState(true);
  const [scHover, setScHover] = useState(false);

  // Auto-advance spotlight when in Slide ↔ or Slide ↕ mode
  useEffect(() => {
    if (!scAuto || scHover || scLayout === 'grid') return undefined;
    const t = setInterval(() => {
      setScIndex((i) => (i + 1) % LIVE_SCENARIOS.length);
    }, 3600);
    return () => clearInterval(t);
  }, [scAuto, scHover, scLayout]);

  const stepScenario = (delta) => {
    setScIndex((i) => (i + delta + LIVE_SCENARIOS.length) % LIVE_SCENARIOS.length);
  };

  // Right console
  const [panelTab, setPanelTab] = useState('route');
  const [routeFrom, setRouteFrom] = useState('GHY');
  const [routeTo, setRouteTo] = useState('SIL');
  const [routeMode, setRouteMode] = useState('safest');
  const [quickRoute, setQuickRoute] = useState(null);
  const [routeBusy, setRouteBusy] = useState(false);
  const [auditSearch, setAuditSearch] = useState('');
  const [hubTierFilter, setHubTierFilter] = useState('all'); // all | critical | low
  const [actCatFilter, setActCatFilter] = useState('all'); // all | ops | alert | admin

  function hubActionHint(loc) {
    const nm = (loc.name || '').toLowerCase();
    if (nm.includes('mangan')) return 'Air-drop oxygen & rations via Gangtok depot';
    if (nm.includes('tawang')) return 'Daylight convoy advisory via Sela Pass';
    if (nm.includes('haflong')) return 'Detour Silchar freight via NH-6 Shillong';
    if (nm.includes('ukhrul')) return 'Dispatch backup 4T hill-van from Imphal';
    if (nm.includes('cherrapunji')) return 'Heavy rain speed cap · landslide watch';
    if (nm.includes('lunglei')) return 'Stage medical stock from Aizawl warehouse';
    if (nm.includes('ziro')) return 'Priority solar & medicine shuttle active';
    return loc.openRoads === 0 ? 'Emergency bypass or air-drop required' : 'Monitor daily road stability updates';
  }

  function classifyAction(action = '') {
    const a = action.toUpperCase();
    if (a.includes('EMERG') || a.includes('ALERT') || a.includes('REPORT') || a.includes('ROAD')) return { cat: 'alert', col: '#e11d48' };
    if (a.includes('ROUTE') || a.includes('SHIP') || a.includes('GPS') || a.includes('DETOUR') || a.includes('FLEET')) return { cat: 'ops', col: '#0284c7' };
    return { cat: 'admin', col: '#7c3aed' };
  }

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? '' : t)), 3600);
  };

  const fetchAll = useCallback(async () => {
    try {
      const [ov, net] = await Promise.all([
        api.getOverview(rainfallMultiplier),
        api.getGisNetwork(rainfallMultiplier),
      ]);
      setData(ov);
      setNetwork(net);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      console.error(err);
    }
  }, [rainfallMultiplier]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (!liveSync) return undefined;
    const timer = setInterval(fetchAll, 12000);
    return () => clearInterval(timer);
  }, [liveSync, fetchAll]);

  async function runQuickRoute(f = routeFrom, t = routeTo, m = routeMode, rain = rainfallMultiplier) {
    if (!f || !t || f === t) return;
    setRouteBusy(true);
    try {
      const res = await api.optimizeRoute({
        from: f,
        to: t,
        mode: m,
        algorithm: 'astar',
        rainfallMultiplier: rain,
      });
      setQuickRoute(res);
      setPanelTab('route');
    } catch (err) {
      showToast(err.message);
    } finally {
      setRouteBusy(false);
    }
  }

  // Initial load of default scenario route
  useEffect(() => {
    runQuickRoute('GHY', 'SIL', 'safest', 1.0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function triggerScenario(sc) {
    setActiveScenario(sc.id);
    setRainfallMultiplier(sc.rain);
    setSelectedState('All');
    setRouteFrom(sc.from);
    setRouteTo(sc.to);
    setRouteMode(sc.mode);
    await runQuickRoute(sc.from, sc.to, sc.mode, sc.rain);
    showToast(`Live Example Active: ${sc.title} (${Math.round(sc.rain * 100)}% rain)`);
  }

  async function handleSimulateGps() {
    setSimBusy(true);
    try {
      if (user) {
        await api.simulateFleetTick();
        await fetchAll();
        showToast('Live GPS ping updated across active vehicles.');
      } else {
        setNetwork((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            vehicles: prev.vehicles.map((v) =>
              v.status === 'in_transit'
                ? {
                    ...v,
                    lat: +(v.lat + (Math.random() - 0.5) * 0.08).toFixed(4),
                    lng: +(v.lng + (Math.random() - 0.5) * 0.08).toFixed(4),
                    speedKmh: Math.max(22, Math.min(64, v.speedKmh + Math.round((Math.random() - 0.5) * 8))),
                  }
                : v
            ),
          };
        });
        showToast('Simulated live GPS vehicle movement (preview).');
      }
    } finally {
      setSimBusy(false);
    }
  }

  function resetAll() {
    setActiveScenario(LIVE_SCENARIOS[0].id);
    setRainfallMultiplier(1.0);
    setSelectedState('All');
    setRouteFrom('GHY');
    setRouteTo('SIL');
    runQuickRoute('GHY', 'SIL', 'safest', 1.0);
    showToast('Reset to baseline regional telemetry.');
  }

  async function handleEmergencyAction(em, nextStatus) {
    if (!user) {
      openAuthDrawer('login');
      return;
    }
    await api.updateEmergency(em.id, { status: nextStatus });
    showToast(`Dispatched response unit to ${em.id}.`);
    fetchAll();
  }

  const currentScenarioObj = LIVE_SCENARIOS.find((s) => s.id === activeScenario) || LIVE_SCENARIOS[0];

  const tickerItems = useMemo(() => {
    const items = [];
    (data?.activeEmergencies || []).forEach((e) =>
      items.push(`${e.state.toUpperCase()}: ${e.title} [${e.status.toUpperCase()}]`)
    );
    (data?.anomalies || []).forEach((a) =>
      items.push(`FLEET ${a.regNo}: ${a.reasons[0]}`)
    );
    (data?.lowStockItems || []).forEach((s) =>
      items.push(`LOW STOCK · ${s.name} (${s.quantity}/${s.reorderLevel}) @ ${s.warehouseName}`)
    );
    return items.concat(items);
  }, [data]);

  const filteredEmergencies = useMemo(() => {
    const list = data?.activeEmergencies || [];
    return selectedState === 'All' ? list : list.filter((e) => e.state === selectedState);
  }, [data, selectedState]);

  const filteredIsolated = useMemo(() => {
    const list = data?.isolatedLocations || [];
    return selectedState === 'All' ? list : list.filter((l) => l.state === selectedState);
  }, [data, selectedState]);

  const filteredAudit = useMemo(() => {
    const list = data?.recentAudit || [];
    const q = auditSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (a) =>
        a.actor.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        a.detail.toLowerCase().includes(q)
    );
  }, [data, auditSearch]);

  const activeStateSummary = useMemo(() => {
    if (!data || selectedState === 'All') return null;
    return data.stateSummary.find((s) => s.state === selectedState) || null;
  }, [data, selectedState]);

  const nodes = network?.nodes || [];

  if (!data) {
    return <div className="card card-pad muted">Loading NER Mission Command Center…</div>;
  }

  const { kpis } = data;
  const displayShipments = activeStateSummary ? activeStateSummary.shipments : kpis.activeShipments;
  const displayBlocked = activeStateSummary ? activeStateSummary.blockedRoads : kpis.blockedRoads;
  const displayAccess = activeStateSummary ? activeStateSummary.avgAccessibility : kpis.avgAccessScore;

  return (
    <div className={`cc3-root theme-${theme}`}>
      {/* Slim Pill Incident Ticker */}
      <div className="cc3-ticker">
        <span className="cc3-live-badge">LIVE PULSE</span>
        <div className="cc3-marquee">
          <div className="cc3-marquee-track">
            {tickerItems.map((t, i) => <span key={i}>{t}</span>)}
          </div>
        </div>
        <span className="mono text-xs" style={{ color: 'var(--c-muted)', flexShrink: 0 }}>{lastUpdated}</span>
      </div>

      {/* Header Ribbon + 4 Color Palette Switcher */}
      <div className="cc3-hero-ribbon">
        <div className="cc3-header">
          <div>
            <h2 className="cc3-title">Regional Operations Desk</h2>
            <div className="cc3-sub">
              8 states · {kpis.totalRoads} road corridors · Rainfall {Math.round(rainfallMultiplier * 100)}% · Focus: {currentScenarioObj.tag}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`cc3-pill ${theme === t.id ? 'active' : ''}`}
                onClick={() => setTheme(t.id)}
                title={`Switch to ${t.label} color palette`}
              >
                <span className="cc3-swatch-dot" style={{ background: t.dot }} />
                {t.label}
              </button>
            ))}

            <button type="button" className={`cc3-pill ${liveSync ? 'emerald' : ''}`} onClick={() => setLiveSync((v) => !v)}>
              {liveSync ? <Pause size={13} /> : <Play size={13} />}
              {liveSync ? 'Sync ON' : 'Paused'}
            </button>
            <button type="button" className="cc3-pill" onClick={handleSimulateGps} disabled={simBusy}>
              <Activity size={13} /> {simBusy ? 'Moving…' : 'GPS Tick'}
            </button>
            <button type="button" className="cc3-pill" onClick={fetchAll}>
              <RefreshCw size={13} />
            </button>
            <button type="button" className="cc3-pill" onClick={resetAll} title="Reset scenario">
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Live 4-Stage Real-Time Response Timeline */}
      <div className="cc3-timeline">
        {[
          { n: '1', label: 'Alert Detected', sub: currentScenarioObj.beforeLabel, col: '#f43f5e' },
          { n: '2', label: 'AI Risk Scored', sub: `Rain ${Math.round(rainfallMultiplier * 100)}% · ${kpis.highRiskRoads} high-risk`, col: '#f59e0b' },
          { n: '3', label: 'Detour Plotted', sub: quickRoute?.primary ? `${quickRoute.primary.totalDistanceKm} km safe path` : 'Computing A*…', col: '#4f46e5' },
          { n: '4', label: 'Fleet Monitoring', sub: `${kpis.activeVehicles}/${kpis.totalVehicles} trucks live`, col: '#0d9488' },
        ].map((step) => (
          <div key={step.n} className="cc3-tl-item">
            <span className="cc3-tl-dot" style={{ background: step.col }}>{step.n}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, color: 'var(--c-text)' }}>{step.label}</div>
              <div className="text-xs" style={{ color: 'var(--c-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{step.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {toast && (
        <div style={{ padding: '9px 14px', borderRadius: 12, background: 'rgba(16, 185, 129, 0.16)', border: '1px solid rgba(16, 185, 129, 0.4)', color: theme === 'ivory' ? '#065f46' : '#6ee7b7', fontSize: 12.5, fontWeight: 700 }}>
          {toast}
        </div>
      )}

      {/* 3 Switchable Real-Time Scenario Cards — Vivid Highlight + L↔R / U↕D Slide Modes */}
      <div
        className="cc3-sc-wrap"
        onMouseEnter={() => setScHover(true)}
        onMouseLeave={() => setScHover(false)}
      >
        <div className="cc3-sc-toolbar">
          <div className="cc3-sc-toolbar-title">
            <span className="cc3-sc-pulse" />
            <strong>Live Incident Scenarios</strong>
            <span className="text-xs" style={{ color: 'var(--c-muted)' }}>Click any alert to detour map &amp; recalculate risk</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="cc3-sc-modes" role="tablist" aria-label="Scenario slide layout">
              <button type="button" className={`cc3-mode-btn ${scLayout === 'grid' ? 'active' : ''}`} onClick={() => setScLayout('grid')}>
                All 3
              </button>
              <button type="button" className={`cc3-mode-btn ${scLayout === 'horiz' ? 'active' : ''}`} onClick={() => { setScLayout('horiz'); setScAuto(true); }}>
                Slide ↔
              </button>
              <button type="button" className={`cc3-mode-btn ${scLayout === 'vert' ? 'active' : ''}`} onClick={() => { setScLayout('vert'); setScAuto(true); }}>
                Slide ↕
              </button>
            </div>

            {scLayout !== 'grid' && (
              <div className="flex items-center gap-1">
                <button type="button" className="cc3-nav-arrow" onClick={() => stepScenario(-1)} aria-label="Previous scenario">
                  {scLayout === 'horiz' ? <ChevronLeft size={14} /> : <ChevronUp size={14} />}
                </button>
                <button type="button" className="cc3-nav-arrow" onClick={() => stepScenario(1)} aria-label="Next scenario">
                  {scLayout === 'horiz' ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                </button>
                <button type="button" className="cc3-nav-arrow" onClick={() => setScAuto((a) => !a)} title={scAuto ? 'Pause Auto-Slide' : 'Play Auto-Slide'}>
                  {scAuto ? <Pause size={12} /> : <Play size={12} />}
                </button>
              </div>
            )}
          </div>
        </div>

        {scLayout === 'grid' && (
          <div className="cc3-scenarios">
            {LIVE_SCENARIOS.map((sc, idx) => {
              const Icon = sc.icon;
              const isActive = activeScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  className={`cc3-sc-card ${sc.themeCls} ${isActive ? 'active' : ''} cc3-anim-in-${idx}`}
                  onClick={() => { setScIndex(idx); triggerScenario(sc); }}
                >
                  <div className="cc3-sc-shimmer" aria-hidden="true" />
                  <div className="flex justify-between items-center gap-2">
                    <span className="cc3-sc-tag">
                      <span className="cc3-sc-ico"><Icon size={14} /></span>
                      {sc.tag}
                    </span>
                    <span className={`cc3-sc-status ${isActive ? 'is-live' : ''}`}>
                      {isActive ? '● ACTIVE' : `RAIN ${Math.round(sc.rain * 100)}%`}
                    </span>
                  </div>
                  <div className="cc3-sc-title">{sc.title}</div>
                  <div className="cc3-sc-desc">{sc.desc}</div>
                  <div className="cc3-sc-foot">
                    <span>{sc.beforeLabel} · <strong>{sc.beforeRisk}</strong></span>
                    <strong className="cc3-sc-cta">{isActive ? 'Active on Map ●' : 'Trigger →'}</strong>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {scLayout === 'horiz' && (
          <div className="cc3-slide-viewport-h">
            <div
              className="cc3-slide-track-h"
              style={{ transform: `translateX(-${scIndex * 100}%)` }}
            >
              {LIVE_SCENARIOS.map((sc, idx) => {
                const Icon = sc.icon;
                const isActive = activeScenario === sc.id;
                return (
                  <div key={sc.id} className="cc3-slide-item-h">
                    <button
                      type="button"
                      className={`cc3-sc-card cc3-sc-slide-wide ${sc.themeCls} ${isActive ? 'active' : ''}`}
                      onClick={() => { setScIndex(idx); triggerScenario(sc); }}
                    >
                      <div className="cc3-sc-shimmer" aria-hidden="true" />
                      <div className="flex justify-between items-center gap-3 flex-wrap">
                        <span className="cc3-sc-tag">
                          <span className="cc3-sc-ico"><Icon size={15} /></span>
                          {sc.tag} &nbsp;·&nbsp; Slide {idx + 1}/{LIVE_SCENARIOS.length}
                        </span>
                        <span className={`cc3-sc-status ${isActive ? 'is-live' : ''}`}>
                          {isActive ? '● ACTIVE ON MAP' : `${sc.beforeStatus} · RISK ${sc.beforeRisk}`}
                        </span>
                      </div>
                      <div className="cc3-sc-title" style={{ fontSize: 19 }}>{sc.title}</div>
                      <div className="cc3-sc-desc" style={{ fontSize: 13 }}>{sc.desc}</div>
                      <div className="cc3-sc-foot">
                        <span>Corridor: <strong>{sc.from} → {sc.to}</strong> · Rainfall <strong>{Math.round(sc.rain * 100)}%</strong></span>
                        <strong className="cc3-sc-cta">{isActive ? 'Monitoring Live ●' : 'Activate Detour →'}</strong>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="cc3-slide-dots">
              {LIVE_SCENARIOS.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  className={`cc3-dot ${scIndex === idx ? 'active' : ''}`}
                  style={{ '--dot-col': sc.color }}
                  onClick={() => setScIndex(idx)}
                  aria-label={`Show ${sc.title}`}
                />
              ))}
            </div>
          </div>
        )}

        {scLayout === 'vert' && (
          <div className="cc3-slide-viewport-v">
            <div
              className="cc3-slide-track-v"
              style={{ transform: `translateY(-${scIndex * 144}px)` }}
            >
              {LIVE_SCENARIOS.map((sc, idx) => {
                const Icon = sc.icon;
                const isActive = activeScenario === sc.id;
                return (
                  <div key={sc.id} className="cc3-slide-item-v">
                    <button
                      type="button"
                      className={`cc3-sc-card cc3-sc-slide-tall ${sc.themeCls} ${isActive ? 'active' : ''}`}
                      onClick={() => { setScIndex(idx); triggerScenario(sc); }}
                    >
                      <div className="cc3-sc-shimmer" aria-hidden="true" />
                      <div className="flex justify-between items-center gap-3 flex-wrap">
                        <span className="cc3-sc-tag">
                          <span className="cc3-sc-ico"><Icon size={15} /></span>
                          {sc.tag} &nbsp;·&nbsp; Vertical {idx + 1}/{LIVE_SCENARIOS.length}
                        </span>
                        <span className={`cc3-sc-status ${isActive ? 'is-live' : ''}`}>
                          {isActive ? '● ACTIVE ON MAP' : `${sc.beforeStatus} · RISK ${sc.beforeRisk}`}
                        </span>
                      </div>
                      <div className="cc3-sc-title" style={{ fontSize: 18 }}>{sc.title}</div>
                      <div className="cc3-sc-desc" style={{ fontSize: 12.5 }}>{sc.desc}</div>
                      <div className="cc3-sc-foot">
                        <span>{sc.beforeLabel} · Rain <strong>{Math.round(sc.rain * 100)}%</strong></span>
                        <strong className="cc3-sc-cta">{isActive ? 'Active on Map ●' : 'Trigger Detour →'}</strong>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bento KPI Row — Attractive Blue & Orange Designation Cards */}
      <div className="cc3-kpis">
        <Link to="/shipments" className="cc3-kpi cc3-kpi-blue">
          <div className="flex justify-between items-start gap-2">
            <div>
              <span className="cc3-kpi-tag">Fleet &amp; Logistics</span>
              <span className="cc3-kpi-lbl">{selectedState === 'All' ? 'Active Shipments' : `${selectedState} Shipments`}</span>
            </div>
            <span className="cc3-kpi-icon"><Truck size={20} /></span>
          </div>
          <div className="cc3-kpi-num">{displayShipments}</div>
          <div className="cc3-mini-bar"><span style={{ width: '74%' }} /></div>
          <div className="flex justify-between text-xs" style={{ color: 'var(--c-muted)' }}>
            <span className="cc3-kpi-sub">{kpis.delayedShipments} delayed · {kpis.activeVehicles} live trucks</span>
            <strong className="cc3-kpi-link">Manage →</strong>
          </div>
        </Link>

        <Link to="/risk-ai" className="cc3-kpi cc3-kpi-crimson">
          <div className="flex justify-between items-start gap-2">
            <div>
              <span className="cc3-kpi-tag">Risk Intelligence</span>
              <span className="cc3-kpi-lbl">{selectedState === 'All' ? 'Blocked / High-Risk' : `${selectedState} Blocked`}</span>
            </div>
            <span className="cc3-kpi-icon"><ShieldAlert size={20} /></span>
          </div>
          <div className="cc3-kpi-num">
            {displayBlocked}{selectedState === 'All' && <span style={{ fontSize: 18, color: 'var(--c-muted)', fontWeight: 700 }}> / {kpis.highRiskRoads}</span>}
          </div>
          <div className="cc3-mini-bar"><span style={{ width: `${Math.min(100, (kpis.highRiskRoads / kpis.totalRoads) * 180)}%` }} /></div>
          <div className="flex justify-between text-xs" style={{ color: 'var(--c-muted)' }}>
            <span className="cc3-kpi-sub">{kpis.totalRoads} corridors monitored</span>
            <strong className="cc3-kpi-link">Risk AI →</strong>
          </div>
        </Link>

        <Link to="/accessibility" className="cc3-kpi cc3-kpi-emerald">
          <div className="flex justify-between items-start gap-2">
            <div>
              <span className="cc3-kpi-tag">Access Officer</span>
              <span className="cc3-kpi-lbl">{selectedState === 'All' ? 'Avg Access Score' : `${selectedState} Access`}</span>
            </div>
            <span className="cc3-kpi-icon"><Compass size={20} /></span>
          </div>
          <div className="cc3-kpi-num">{displayAccess}<span style={{ fontSize: 16, color: 'var(--c-muted)', fontWeight: 700 }}>%</span></div>
          <div className="cc3-mini-bar"><span style={{ width: `${displayAccess}%` }} /></div>
          <div className="flex justify-between text-xs" style={{ color: 'var(--c-muted)' }}>
            <span className="cc3-kpi-sub">{kpis.remoteIsolatedCount} underserved hubs</span>
            <strong className="cc3-kpi-link">Scores →</strong>
          </div>
        </Link>

        <Link to="/emergencies" className="cc3-kpi cc3-kpi-orange">
          <div className="flex justify-between items-start gap-2">
            <div>
              <span className="cc3-kpi-tag">Emergency Ops</span>
              <span className="cc3-kpi-lbl">Active Emergencies</span>
            </div>
            <span className="cc3-kpi-icon"><AlertTriangle size={20} /></span>
          </div>
          <div className="cc3-kpi-num">{filteredEmergencies.length}</div>
          <div className="cc3-mini-bar"><span style={{ width: '62%' }} /></div>
          <div className="flex justify-between text-xs" style={{ color: 'var(--c-muted)' }}>
            <span className="cc3-kpi-sub">{kpis.lowStockCount} low SKUs · {kpis.anomalyCount} flags</span>
            <strong className="cc3-kpi-link">Ops →</strong>
          </div>
        </Link>
      </div>

      {/* State Focus + Rainfall Slider Bar */}
      <div className="cc3-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div className="cc3-state-strip">
          <span className="text-xs" style={{ color: 'var(--c-muted)', fontWeight: 700 }}>State:</span>
          {STATES.map((st) => (
            <button
              key={st}
              type="button"
              className={`cc3-pill ${selectedState === st ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={() => setSelectedState(st)}
            >
              {st === 'All' ? 'All 8' : st}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <CloudRain size={15} color="var(--c-accent)" />
          <input
            type="range"
            min="0.6"
            max="1.8"
            step="0.1"
            value={rainfallMultiplier}
            onChange={(e) => setRainfallMultiplier(parseFloat(e.target.value))}
            style={{ width: 92, accentColor: '#ff7a18', cursor: 'pointer' }}
          />
          <strong className="mono text-xs">{Math.round(rainfallMultiplier * 100)}%</strong>
        </div>
      </div>

      {/* Map + Live Right Console */}
      <div className="grid grid-main-side">
        <div className="cc3-card">
          <div className="cc3-card-head">
            <div>
              <div className="cc3-card-title"><Navigation size={16} color="var(--c-accent)" /> Live Regional GIS Map</div>
              <div className="cc3-card-sub">
                {quickRoute?.primary
                  ? `Active Route: ${quickRoute.primary.pathNames.join(' → ')} · ${quickRoute.primary.totalDistanceKm} km`
                  : 'Select any scenario above or click hubs to inspect'}
              </div>
            </div>
            <Link to="/map" className="cc3-pill active">Full Route Studio <ArrowRight size={13} /></Link>
          </div>
          <NerMap
            network={network}
            highlightedRoute={quickRoute?.primary}
            alternativeRoutes={quickRoute?.alternatives || []}
            selectedOrigin={quickRoute?.primary ? routeFrom : null}
            selectedDestination={quickRoute?.primary ? routeTo : null}
            height={455}
            compact
          />
        </div>

        <div className="cc3-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="cc3-card-head" style={{ paddingBottom: 10 }}>
            <div className="tabs" style={{ width: '100%' }}>
              <button className={`tab-btn ${panelTab === 'route' ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => setPanelTab('route')}>
                Route / Compare
              </button>
              <button className={`tab-btn ${panelTab === 'alerts' ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => setPanelTab('alerts')}>
                Alerts ({filteredEmergencies.length})
              </button>
              <button className={`tab-btn ${panelTab === 'watchlist' ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => setPanelTab('watchlist')}>
                Watchlist
              </button>
            </div>
          </div>

          <div className="card-pad" style={{ flex: 1, overflowY: 'auto', maxHeight: 420 }}>
            {panelTab === 'route' && (
              <div className="grid" style={{ gap: 10 }}>
                <div className="field">
                  <label style={{ color: 'var(--c-muted)' }}>Origin Hub</label>
                  <select className="select" value={routeFrom} onChange={(e) => setRouteFrom(e.target.value)}>
                    {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
                  </select>
                </div>
                <div className="field">
                  <label style={{ color: 'var(--c-muted)' }}>Destination Hub</label>
                  <select className="select" value={routeTo} onChange={(e) => setRouteTo(e.target.value)}>
                    {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
                  </select>
                </div>
                <div className="flex gap-2">
                  {['safest', 'fastest', 'shortest'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`cc3-pill ${routeMode === m ? 'active' : ''}`}
                      style={{ flex: 1, justifyContent: 'center', textTransform: 'capitalize' }}
                      onClick={() => setRouteMode(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="cc3-pill active"
                  style={{ width: '100%', justifyContent: 'center', padding: '10px 14px' }}
                  disabled={routeBusy}
                  onClick={() => runQuickRoute(routeFrom, routeTo, routeMode)}
                >
                  <Route size={14} /> {routeBusy ? 'Optimizing…' : 'Plot Safe Route on Map'}
                </button>

                {quickRoute?.primary && (
                  <div className="cc3-compare">
                    <div className="cc3-comp-box cc3-comp-risk">
                      <div style={{ fontWeight: 800, color: '#fb7185' }}>BEFORE (Primary)</div>
                      <div style={{ fontWeight: 700, marginTop: 3 }}>{currentScenarioObj.beforeLabel}</div>
                      <div className="text-xs muted">Status: <strong>{currentScenarioObj.beforeStatus}</strong></div>
                      <div className="text-xs muted">Risk: <strong>{currentScenarioObj.beforeRisk}</strong></div>
                    </div>
                    <div className="cc3-comp-box cc3-comp-safe">
                      <div style={{ fontWeight: 800, color: '#10b981' }}>AFTER (AI Detour)</div>
                      <div style={{ fontWeight: 700, marginTop: 3 }}>{quickRoute.primary.pathNames.join(' → ')}</div>
                      <div className="text-xs muted">{quickRoute.primary.totalDistanceKm} km · {(quickRoute.primary.totalAiMinutes / 60).toFixed(1)} hrs</div>
                      <div className="text-xs muted">Risk: <strong>{quickRoute.primary.avgRisk}/100</strong></div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {panelTab === 'alerts' && (
              <div className="grid" style={{ gap: 10 }}>
                {filteredEmergencies.map((em) => (
                  <div key={em.id} style={{ padding: 12, borderRadius: 12, border: '1px solid rgba(251,113,133,0.3)', background: 'rgba(251,113,133,0.08)' }}>
                    <div className="flex justify-between items-center gap-2">
                      <strong style={{ fontSize: 12.5 }}>{em.title}</strong>
                      <span className="badge badge-red">{em.status}</span>
                    </div>
                    <div className="text-xs muted" style={{ marginTop: 4 }}>
                      {em.state} · ~{em.affectedPopulation.toLocaleString()} affected · {em.prioritySupplies.join(', ')}
                    </div>
                    {em.status !== 'responding' && (
                      <button
                        type="button"
                        className="cc3-pill active"
                        style={{ marginTop: 8, padding: '4px 10px', fontSize: 11 }}
                        onClick={() => handleEmergencyAction(em, 'responding')}
                      >
                        Dispatch Team
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {panelTab === 'watchlist' && (
              <div className="grid" style={{ gap: 9 }}>
                {data.anomalies.map((a) => (
                  <Link key={a.vehicleId} to="/shipments" className="flex justify-between items-center gap-2" style={{ padding: '9px 11px', borderRadius: 11, background: 'rgba(251,191,36,0.10)', border: '1px solid rgba(251,191,36,0.3)' }}>
                    <div>
                      <strong style={{ fontSize: 12.5 }}>{a.regNo}</strong> <span className="muted text-xs">({a.driverName})</span>
                      <div className="text-xs muted">{a.reasons[0]}</div>
                    </div>
                    <span className="badge badge-amber">{a.anomalyScore}</span>
                  </Link>
                ))}
                {data.lowStockItems.map((it) => (
                  <Link key={`${it.warehouseId}-${it.sku}`} to="/warehouse" className="flex justify-between items-center gap-2" style={{ padding: '9px 11px', borderRadius: 11, background: 'rgba(167,139,250,0.10)', border: '1px solid rgba(167,139,250,0.3)' }}>
                    <div>
                      <strong style={{ fontSize: 12.5 }}>{it.name}</strong>
                      <div className="text-xs muted">{it.warehouseName} ({it.quantity}/{it.reorderLevel})</div>
                    </div>
                    <span className="badge badge-purple">Low</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* State Charts */}
      <div className="grid grid-2">
        <div className="cc3-card">
          <div className="cc3-card-head">
            <div>
              <div className="cc3-card-title">State-Wise Accessibility Score</div>
              <div className="cc3-card-sub">Click any state bar to filter the command view</div>
            </div>
          </div>
          <div className="card-pad" style={{ background: theme === 'ivory' || theme === 'aurora' ? undefined : '#fafaf9', borderRadius: theme === 'ivory' || theme === 'aurora' ? 0 : 14, margin: theme === 'ivory' || theme === 'aurora' ? 0 : 12 }}>
            <BarChart
              data={data.stateSummary.map((s) => ({
                label: s.state.replace(' Pradesh', ''),
                fullState: s.state,
                value: s.avgAccessibility,
              }))}
              activeLabel={selectedState === 'All' ? null : selectedState.replace(' Pradesh', '')}
              onBarClick={(d) => setSelectedState((cur) => (cur === d.fullState ? 'All' : d.fullState))}
              color={(d) => (d.value >= 70 ? '#0d9488' : d.value >= 55 ? '#4f46e5' : '#f43f5e')}
            />
          </div>
        </div>

        <div className="cc3-card">
          <div className="cc3-card-head">
            <div>
              <div className="cc3-card-title">State-Wise Disaster Risk Index</div>
              <div className="cc3-card-sub">Dynamically updates with active scenario & rainfall</div>
            </div>
          </div>
          <div className="card-pad" style={{ background: theme === 'ivory' || theme === 'aurora' ? undefined : '#fafaf9', borderRadius: theme === 'ivory' || theme === 'aurora' ? 0 : 14, margin: theme === 'ivory' || theme === 'aurora' ? 0 : 12 }}>
            <BarChart
              data={data.stateSummary.map((s) => ({
                label: s.state.replace(' Pradesh', ''),
                fullState: s.state,
                value: s.avgRisk,
              }))}
              activeLabel={selectedState === 'All' ? null : selectedState.replace(' Pradesh', '')}
              onBarClick={(d) => setSelectedState((cur) => (cur === d.fullState ? 'All' : d.fullState))}
              color={(d) => (d.value >= 65 ? '#f43f5e' : d.value >= 45 ? '#f59e0b' : '#0d9488')}
            />
          </div>
        </div>
      </div>

      {/* Underserved Hubs & Real-Time System Activity Studio */}
      <div className="grid grid-2">
        {/* 1. Remote & Underserved Hubs */}
        <div className="cc3-card">
          <div className="cc3-mod-head" style={{ background: 'linear-gradient(125deg, #0f172a 0%, #0f766e 55%, #059669 100%)' }}>
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
                <Warehouse size={16} color="#6ee7b7" /> Remote &amp; Underserved Hubs
              </div>
              <div style={{ fontSize: 11, color: '#d1fae5' }}>Real-time connectivity triage &amp; rescue routing examples</div>
            </div>
            <span style={{ fontSize: 10.5, fontWeight: 800, padding: '3px 9px', borderRadius: 999, background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
              {filteredIsolated.length} Hubs
            </span>
          </div>

          <div className="flex justify-between items-center flex-wrap gap-2" style={{ padding: '9px 14px', borderBottom: '1px solid var(--c-border)' }}>
            <div className="flex gap-1 flex-wrap">
              {[
                ['all', `All (${filteredIsolated.length})`],
                ['critical', `Critical <45 (${filteredIsolated.filter((l) => l.overallScore < 45).length})`],
                ['low', `Moderate 45+ (${filteredIsolated.filter((l) => l.overallScore >= 45).length})`],
              ].map(([k, lbl]) => (
                <button key={k} type="button" className={`cc3-filter-chip ${hubTierFilter === k ? 'active' : ''}`} onClick={() => setHubTierFilter(k)}>
                  {lbl}
                </button>
              ))}
            </div>
            <Link to="/accessibility" className="text-xs" style={{ fontWeight: 700, color: 'var(--c-accent-2)' }}>Full Report →</Link>
          </div>

          <div className="cc3-hub-list">
            {filteredIsolated
              .filter((l) => (hubTierFilter === 'critical' ? l.overallScore < 45 : hubTierFilter === 'low' ? l.overallScore >= 45 : true))
              .map((loc) => {
                const col = loc.overallScore < 40 ? '#e11d48' : loc.overallScore < 50 ? '#ea580c' : '#d97706';
                const rc = 2 * Math.PI * 19;
                return (
                  <div key={loc.nodeId} className="cc3-hub-row" style={{ '--hub-col': col }}>
                    <svg width="46" height="46" viewBox="0 0 46 46" style={{ flexShrink: 0 }}>
                      <circle cx="23" cy="23" r="19" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="4.5" />
                      <circle
                        cx="23" cy="23" r="19" fill="none" stroke={col} strokeWidth="4.5" strokeLinecap="round"
                        strokeDasharray={rc} strokeDashoffset={rc * (1 - loc.overallScore / 100)}
                        transform="rotate(-90 23 23)"
                      />
                      <text x="23" y="27" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={col}>{loc.overallScore}</text>
                    </svg>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong style={{ fontSize: 13.5, color: 'var(--c-text)' }}>{loc.name}</strong>
                        <span className="text-xs" style={{ color: 'var(--c-muted)' }}>{loc.state}</span>
                        <span className={`badge ${loc.openRoads === 0 ? 'badge-red' : 'badge-amber'}`} style={{ fontSize: 9.5 }}>
                          {loc.openRoads}/{loc.totalRoads} Roads Open
                        </span>
                      </div>
                      <div className="cc3-hub-example">⚡ {hubActionHint(loc)}</div>
                    </div>

                    <button
                      type="button"
                      className="cc3-pill"
                      style={{ padding: '4px 10px', fontSize: 11, flexShrink: 0 }}
                      onClick={() => {
                        setRouteFrom('GHY');
                        setRouteTo(loc.nodeId);
                        setRouteMode('safest');
                        runQuickRoute('GHY', loc.nodeId, 'safest');
                        showToast(`Relief route plotted: Guwahati → ${loc.name}`);
                      }}
                    >
                      Route →
                    </button>
                  </div>
                );
              })}
          </div>
        </div>

        {/* 2. Live System Activity — Real-Time Timeline Feed */}
        <div className="cc3-card">
          <div className="cc3-mod-head" style={{ background: 'linear-gradient(125deg, #1e1b4b 0%, #4338ca 55%, #7c3aed 100%)' }}>
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
                <Activity size={16} color="#a5f3fc" /> Live System Activity
                <span style={{ fontSize: 9.5, fontWeight: 800, padding: '2px 7px', borderRadius: 999, background: 'rgba(16,185,129,0.28)', color: '#6ee7b7' }}>● LIVE</span>
              </div>
              <div style={{ fontSize: 11, color: '#e0e7ff' }}>Real-time AI detours, drone scans, stock sync &amp; audit trail</div>
            </div>
            <button
              type="button"
              onClick={fetchAll}
              style={{ border: '1px solid rgba(255,255,255,0.34)', background: 'rgba(255,255,255,0.18)', color: '#fff', borderRadius: 999, padding: '4px 11px', fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <RefreshCw size={12} /> Refresh Feed
            </button>
          </div>

          <div className="flex justify-between items-center flex-wrap gap-2" style={{ padding: '9px 14px', borderBottom: '1px solid var(--c-border)' }}>
            <div className="flex gap-1 flex-wrap">
              {[
                ['all', 'All'],
                ['ops', 'Route / GPS'],
                ['alert', 'Alerts'],
                ['admin', 'Admin / Stock'],
              ].map(([k, lbl]) => (
                <button key={k} type="button" className={`cc3-filter-chip ${actCatFilter === k ? 'active' : ''}`} onClick={() => setActCatFilter(k)}>
                  {lbl}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <Search size={13} color="var(--c-muted)" />
              <input
                className="input"
                style={{ width: 145, padding: '4px 8px', fontSize: 11.5 }}
                placeholder="Search logs…"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="cc3-act-list">
            {filteredAudit
              .map((a) => ({
                ...a,
                ...classifyAction(a.action),
                timeLabel: a.timestamp ? new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (a.createdAt ? new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Logged'),
              }))
              .filter((a) => actCatFilter === 'all' || a.cat === actCatFilter)
              .filter((a) => {
                const q = auditSearch.trim().toLowerCase();
                return !q || `${a.actor} ${a.action} ${a.detail}`.toLowerCase().includes(q);
              })
              .slice(0, 8)
              .map((a) => {
                const initials = (a.actor || 'OP').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
                return (
                  <div key={a.id} className="cc3-act-item" style={{ '--act-col': a.col || '#4f46e5' }}>
                    <div className="cc3-act-avatar">{initials}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex justify-between items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <strong style={{ fontSize: 12.5, color: 'var(--c-text)' }}>{a.actor}</strong>
                          <span className="cc3-act-pill">{a.action}</span>
                        </div>
                        <span className="mono text-xs" style={{ color: 'var(--c-muted)' }}>{a.timeLabel}</span>
                      </div>
                      <div className="text-xs" style={{ color: 'var(--c-muted)', marginTop: 3, lineHeight: 1.45 }}>{a.detail}</div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      <div className="disclaimer-banner">
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Advisory Note:</strong> Risk estimates help field teams plan ahead and are not confirmed closure orders. Always confirm active conditions with local district offices.
        </div>
      </div>
    </div>
  );
}
