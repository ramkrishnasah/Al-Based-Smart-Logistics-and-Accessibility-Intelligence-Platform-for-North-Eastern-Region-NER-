import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CloudRain,
  Compass,
  Download,
  Info,
  Navigation,
  RefreshCw,
  RotateCcw,
  Route,
  Search,
  ShieldAlert,
  Truck,
  Warehouse,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import NerMap from '../components/NerMap';
import { BarChart } from '../components/Charts';
import '../styles/CommandCenter.css';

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

const CORRIDOR_SCENARIOS = [
  {
    id: 'haflong',
    tag: 'Assam · Landslide Watch',
    title: 'NH-27 Haflong Washout Detour',
    desc: 'Heavy rainfall affects direct Silchar freight. Preview the safer detour via NH-6 Shillong for priority medical loads.',
    accent: '#0f766e',
    soft: '#f0fdfa',
    from: 'GHY',
    to: 'SIL',
    mode: 'safest',
    rain: 1.4,
    beforeLabel: 'NH-27 Haflong Sector',
    beforeStatus: 'BLOCKED',
    beforeRisk: '92/100',
  },
  {
    id: 'mangan',
    tag: 'Sikkim · Flood Isolation',
    title: 'Mangan SH-310 Isolation Alert',
    desc: 'Teesta valley slope risk restricts access to Mangan. Check Siliguri to Gangtok relief staging and backup routes.',
    accent: '#be123c',
    soft: '#fff1f2',
    from: 'SLG',
    to: 'GTK',
    mode: 'safest',
    rain: 1.6,
    beforeLabel: 'SH-310 to Mangan',
    beforeStatus: 'CUT OFF',
    beforeRisk: '96/100',
  },
  {
    id: 'tawang',
    tag: 'Arunachal · Mountain Pass',
    title: 'Tawang NH-13 Boulder Watch',
    desc: 'Steep Sela Pass terrain requires daylight convoy planning from Tezpur with added weather and ETA buffer.',
    accent: '#b45309',
    soft: '#fffbeb',
    from: 'TEZ',
    to: 'TAW',
    mode: 'safest',
    rain: 1.2,
    beforeLabel: 'NH-13 Unassisted',
    beforeStatus: 'HIGH RISK',
    beforeRisk: '82/100',
  },
];

export default function OverviewPage() {
  const { user, rainfallMultiplier, setRainfallMultiplier, openAuthDrawer } = useAuth();
  const [data, setData] = useState(null);
  const [network, setNetwork] = useState(null);
  const [selectedState, setSelectedState] = useState('All');
  const [liveSync, setLiveSync] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');
  const [simBusy, setSimBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [activeScenario, setActiveScenario] = useState(CORRIDOR_SCENARIOS[0].id);

  // Right console
  const [panelTab, setPanelTab] = useState('route');
  const [routeFrom, setRouteFrom] = useState('GHY');
  const [routeTo, setRouteTo] = useState('SIL');
  const [routeMode, setRouteMode] = useState('safest');
  const [quickRoute, setQuickRoute] = useState(null);
  const [routeBusy, setRouteBusy] = useState(false);

  // Filters
  const [auditSearch, setAuditSearch] = useState('');
  const [hubTierFilter, setHubTierFilter] = useState('all');
  const [actCatFilter, setActCatFilter] = useState('all');

  function hubActionHint(loc) {
    const nm = (loc.name || '').toLowerCase();
    if (nm.includes('mangan')) return 'Stage oxygen & rations from Gangtok depot';
    if (nm.includes('tawang')) return 'Daylight convoy window advised via Sela Pass';
    if (nm.includes('haflong')) return 'Route Silchar freight via NH-6 Shillong';
    if (nm.includes('ukhrul')) return 'Backup 4T hill vehicle recommended from Imphal';
    if (nm.includes('cherrapunji')) return 'Speed cap advised · heavy rain watch';
    if (nm.includes('lunglei')) return 'Stage medical stock from Aizawl warehouse';
    if (nm.includes('ziro')) return 'Priority essential-goods shuttle active';
    return loc.openRoads === 0 ? 'Bypass route or air support needed' : 'Monitor daily road stability updates';
  }

  function classifyAction(action = '') {
    const a = action.toUpperCase();
    if (a.includes('EMERG') || a.includes('ALERT') || a.includes('REPORT') || a.includes('ROAD')) {
      return { cat: 'alert', col: '#be123c', soft: '#fff1f2' };
    }
    if (a.includes('ROUTE') || a.includes('SHIP') || a.includes('GPS') || a.includes('DETOUR') || a.includes('FLEET')) {
      return { cat: 'ops', col: '#1d4ed8', soft: '#eff6ff' };
    }
    return { cat: 'admin', col: '#475569', soft: '#f1f5f9' };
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
    showToast(`Loaded corridor watch: ${sc.title} (${Math.round(sc.rain * 100)}% rainfall).`);
  }

  async function handleSimulateGps() {
    setSimBusy(true);
    try {
      if (user) {
        await api.simulateFleetTick();
        await fetchAll();
        showToast('Live GPS positions refreshed from fleet feed.');
      } else {
        openAuthDrawer('login');
        showToast('Sign in to send a live fleet GPS update to the database.');
      }
    } finally {
      setSimBusy(false);
    }
  }

  function resetAll() {
    setActiveScenario(CORRIDOR_SCENARIOS[0].id);
    setRainfallMultiplier(1.0);
    setSelectedState('All');
    setRouteFrom('GHY');
    setRouteTo('SIL');
    runQuickRoute('GHY', 'SIL', 'safest', 1.0);
    showToast('Filters reset to regional baseline.');
  }

  function exportSummaryCsv() {
    if (!data?.stateSummary) return;
    const header = ['State', 'Locations', 'Active Shipments', 'Blocked Roads', 'Avg Accessibility (%)', 'Avg Risk Index'];
    const rows = data.stateSummary.map((s) =>
      [s.state, s.locations, s.shipments, s.blockedRoads, s.avgAccessibility, s.avgRisk].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ner-regional-operations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Regional summary CSV exported.');
  }

  async function handleEmergencyAction(em, nextStatus) {
    if (!user) {
      openAuthDrawer('login');
      return;
    }
    await api.updateEmergency(em.id, { status: nextStatus });
    showToast(`Response team assigned to ${em.id}.`);
    fetchAll();
  }

  const currentScenarioObj = CORRIDOR_SCENARIOS.find((s) => s.id === activeScenario) || CORRIDOR_SCENARIOS[0];

  const stateRiskMap = useMemo(() => {
    const map = {};
    (data?.stateSummary || []).forEach((s) => {
      map[s.state] = s.avgRisk;
    });
    return map;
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
    return list
      .map((a) => ({
        ...a,
        ...classifyAction(a.action),
        timeLabel: a.timestamp
          ? new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : a.createdAt
            ? new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Logged',
      }))
      .filter((a) => actCatFilter === 'all' || a.cat === actCatFilter)
      .filter((a) => !q || `${a.actor} ${a.action} ${a.detail}`.toLowerCase().includes(q));
  }, [data, auditSearch, actCatFilter]);

  const activeStateSummary = useMemo(() => {
    if (!data || selectedState === 'All') return null;
    return data.stateSummary.find((s) => s.state === selectedState) || null;
  }, [data, selectedState]);

  const nodes = network?.nodes || [];

  if (!data) {
    return <div className="card card-pad muted">Loading regional operations overview…</div>;
  }

  const { kpis } = data;
  const displayShipments = activeStateSummary ? activeStateSummary.shipments : kpis.activeShipments;
  const displayBlocked = activeStateSummary ? activeStateSummary.blockedRoads : kpis.blockedRoads;
  const displayAccess = activeStateSummary ? activeStateSummary.avgAccessibility : kpis.avgAccessScore;
  const openCorridors = Math.max(0, (kpis.totalRoads || 0) - (kpis.blockedRoads || 0));
  const roadHealthPct = kpis.totalRoads ? Math.round((openCorridors / kpis.totalRoads) * 100) : 100;
  const accessStatusLabel = displayAccess >= 70 ? 'Healthy' : displayAccess >= 50 ? 'Moderate' : 'Low';
  const leadAlert = filteredEmergencies[0];
  const todayLabel = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="ops-page">
      {/* Executive Header Card with Integrated Briefing Strip */}
      <section className="ops-hero-card">
        <div className="ops-hero-top">
          <div>
            <div className="ops-eyebrow">
              <span className="ops-eyebrow-dot" />
              North East Regional Control Desk &middot; {todayLabel}
            </div>
            <h2 className="ops-title">Regional Operations Overview</h2>
            <div className="ops-subtitle">
              <span>8 North Eastern states</span>
              <span className="ops-sep">·</span>
              <span>{kpis.totalRoads} road corridors</span>
              <span className="ops-sep">·</span>
              <span>Rainfall {Math.round(rainfallMultiplier * 100)}%</span>
              {lastUpdated && (
                <>
                  <span className="ops-sep">·</span>
                  <span className="mono">Synced {lastUpdated}</span>
                </>
              )}
            </div>
          </div>

          <div className="ops-controls">
            <button
              type="button"
              className={`ops-sync-btn ${liveSync ? 'is-on' : ''}`}
              onClick={() => setLiveSync((v) => !v)}
            >
              <span className="ops-live-dot" />
              {liveSync ? 'Auto-sync On' : 'Auto-sync Paused'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleSimulateGps} disabled={simBusy}>
              <Activity size={14} /> {simBusy ? 'Updating…' : 'Update GPS'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={fetchAll} title="Refresh live data">
              <RefreshCw size={14} /> Refresh
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={exportSummaryCsv}>
              <Download size={14} /> Export CSV
            </button>
          </div>
        </div>

        <div className="ops-brief-strip">
          <div className="ops-brief-cell">
            <span>Open Corridors</span>
            <strong>{openCorridors} / {kpis.totalRoads} ({roadHealthPct}%)</strong>
          </div>
          <div className="ops-brief-cell">
            <span>Live Fleet</span>
            <strong>{kpis.activeVehicles} / {kpis.totalVehicles} vehicles</strong>
          </div>
          <div className="ops-brief-cell">
            <span>High-Risk Stretches</span>
            <strong style={{ color: kpis.highRiskRoads > 0 ? '#be123c' : '#059669' }}>{kpis.highRiskRoads} segments</strong>
          </div>
          <div className="ops-brief-cell">
            <span>Low-Stock Alerts</span>
            <strong style={{ color: kpis.lowStockCount > 0 ? '#b45309' : '#059669' }}>{kpis.lowStockCount} depot SKUs</strong>
          </div>
        </div>
      </section>

      {/* Active Alert Strip */}
      {leadAlert && (
        <div className="ops-alert-strip">
          <div className="ops-alert-strip-left">
            <AlertTriangle size={15} style={{ flexShrink: 0 }} />
            <span className="ops-alert-text">
              <strong>{filteredEmergencies.length} active alert{filteredEmergencies.length === 1 ? '' : 's'}:</strong>{' '}
              {leadAlert.state} — {leadAlert.title} ({leadAlert.status})
            </span>
          </div>
          <button type="button" className="ops-alert-link" onClick={() => setPanelTab('alerts')}>
            Review alerts →
          </button>
        </div>
      )}

      {toast && (
        <div className="ops-toast">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast('')}
            style={{ border: 'none', background: 'transparent', color: '#0f766e', cursor: 'pointer', fontWeight: 700 }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4 High-Craft Executive KPI Cards */}
      <div className="ops-kpi-grid">
        <Link to="/shipments" className="ops-kpi" style={{ '--kpi-accent': '#1d4ed8', '--kpi-soft': '#eff6ff' }}>
          <div className="ops-kpi-top">
            <div>
              <span className="ops-kpi-label">{selectedState === 'All' ? 'Active Shipments' : `${selectedState} Shipments`}</span>
              <span className="ops-kpi-role">Fleet &amp; Logistics</span>
            </div>
            <span className="ops-kpi-icon"><Truck size={18} /></span>
          </div>
          <div className="ops-kpi-val-row">
            <div className="ops-kpi-value">{displayShipments}</div>
            <span className="ops-kpi-chip">{kpis.activeVehicles} live</span>
          </div>
          <div className="ops-kpi-bar"><span style={{ width: `${Math.min(100, Math.max(18, displayShipments * 10))}%` }} /></div>
          <div className="ops-kpi-foot">
            <span>{kpis.delayedShipments} delayed deliveries</span>
            <strong>Manage →</strong>
          </div>
        </Link>

        <Link to="/risk-ai" className="ops-kpi" style={{ '--kpi-accent': '#be123c', '--kpi-soft': '#fff1f2' }}>
          <div className="ops-kpi-top">
            <div>
              <span className="ops-kpi-label">{selectedState === 'All' ? 'Blocked / High-Risk' : `${selectedState} Blocked`}</span>
              <span className="ops-kpi-role">Road Safety &amp; Risk</span>
            </div>
            <span className="ops-kpi-icon"><ShieldAlert size={18} /></span>
          </div>
          <div className="ops-kpi-val-row">
            <div className="ops-kpi-value">
              {displayBlocked}
              {selectedState === 'All' && <span> / {kpis.highRiskRoads}</span>}
            </div>
            <span className="ops-kpi-chip">{roadHealthPct}% open</span>
          </div>
          <div className="ops-kpi-bar"><span style={{ width: `${Math.min(100, Math.round((kpis.highRiskRoads / Math.max(1, kpis.totalRoads)) * 180))}%` }} /></div>
          <div className="ops-kpi-foot">
            <span>{kpis.totalRoads} corridors monitored</span>
            <strong>Inspect →</strong>
          </div>
        </Link>

        <Link to="/accessibility" className="ops-kpi" style={{ '--kpi-accent': '#0f766e', '--kpi-soft': '#f0fdfa' }}>
          <div className="ops-kpi-top">
            <div>
              <span className="ops-kpi-label">{selectedState === 'All' ? 'Avg Accessibility' : `${selectedState} Access`}</span>
              <span className="ops-kpi-role">Connectivity Index</span>
            </div>
            <span className="ops-kpi-icon"><Compass size={18} /></span>
          </div>
          <div className="ops-kpi-val-row">
            <div className="ops-kpi-value">{displayAccess}<span>%</span></div>
            <span className="ops-kpi-chip">{accessStatusLabel}</span>
          </div>
          <div className="ops-kpi-bar"><span style={{ width: `${displayAccess}%` }} /></div>
          <div className="ops-kpi-foot">
            <span>{kpis.remoteIsolatedCount} underserved hubs</span>
            <strong>Scores →</strong>
          </div>
        </Link>

        <Link to="/emergencies" className="ops-kpi" style={{ '--kpi-accent': '#b45309', '--kpi-soft': '#fffbeb' }}>
          <div className="ops-kpi-top">
            <div>
              <span className="ops-kpi-label">Active Emergencies</span>
              <span className="ops-kpi-role">Relief &amp; Stock Watch</span>
            </div>
            <span className="ops-kpi-icon"><AlertTriangle size={18} /></span>
          </div>
          <div className="ops-kpi-val-row">
            <div className="ops-kpi-value">{filteredEmergencies.length}</div>
            <span className="ops-kpi-chip">{kpis.anomalyCount} flags</span>
          </div>
          <div className="ops-kpi-bar"><span style={{ width: `${Math.min(100, Math.max(20, filteredEmergencies.length * 24))}%` }} /></div>
          <div className="ops-kpi-foot">
            <span>{kpis.lowStockCount} low-stock warehouse SKUs</span>
            <strong>Response →</strong>
          </div>
        </Link>
      </div>

      {/* State Filter Bar with Live Risk Indicator Dots */}
      <div className="ops-filter-bar">
        <div className="ops-state-pills">
          <span className="text-xs muted" style={{ fontWeight: 600, marginRight: 4 }}>Region:</span>
          {STATES.map((st) => {
            const riskVal = stateRiskMap[st] ?? 0;
            const dotColor = st === 'All' ? null : riskVal >= 70 ? '#be123c' : riskVal >= 58 ? '#d97706' : '#059669';
            return (
              <button
                key={st}
                type="button"
                className={`ops-pill ${selectedState === st ? 'is-active' : ''}`}
                onClick={() => setSelectedState(st)}
                title={st === 'All' ? 'Show all 8 states' : `${st} — Risk Index ${riskVal}`}
              >
                {dotColor && <span className="ops-state-dot" style={{ background: selectedState === st ? '#5eead4' : dotColor }} />}
                {st === 'All' ? 'All 8 States' : st}
              </button>
            );
          })}
        </div>

        <div className="ops-rain-control">
          <CloudRain size={15} color="#0f766e" />
          <span>Rainfall</span>
          <input
            type="range"
            min="0.6"
            max="1.8"
            step="0.1"
            value={rainfallMultiplier}
            onChange={(e) => setRainfallMultiplier(parseFloat(e.target.value))}
          />
          <strong className="mono">{Math.round(rainfallMultiplier * 100)}%</strong>
          {(rainfallMultiplier !== 1.0 || selectedState !== 'All') && (
            <button type="button" className="btn btn-outline btn-sm" onClick={resetAll} title="Reset filters">
              <RotateCcw size={12} /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Regional Corridor Watch */}
      <section>
        <div className="ops-section-head">
          <h3 className="ops-section-title">Regional Corridor Watch</h3>
          <span className="ops-section-sub">Select a priority corridor to load its detour and live risk preview</span>
        </div>
        <div className="ops-watch-grid">
          {CORRIDOR_SCENARIOS.map((sc) => {
            const isActive = activeScenario === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                className={`ops-watch-card ${isActive ? 'is-active' : ''}`}
                style={{ '--sc-accent': sc.accent, '--sc-soft': sc.soft }}
                onClick={() => triggerScenario(sc)}
              >
                <div className="ops-watch-top">
                  <span className="ops-watch-tag">{sc.tag}</span>
                  <span className={`ops-watch-badge ${isActive ? 'is-active' : ''}`}>
                    {isActive ? <><Check size={11} /> Selected</> : `Rain ${Math.round(sc.rain * 100)}%`}
                  </span>
                </div>
                <div className="ops-watch-title">{sc.title}</div>
                <div className="ops-watch-desc">{sc.desc}</div>
                <span className="ops-watch-route">{sc.from} → {sc.to} · {sc.beforeStatus}</span>
                <div className="ops-watch-foot">
                  <span>{sc.beforeLabel} · Risk {sc.beforeRisk}</span>
                  <strong>{isActive ? 'Active on map' : 'Load detour →'}</strong>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Map + Right Side Operations Console */}
      <div className="grid grid-main-side">
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="card-header">
            <div>
              <div className="card-title"><Navigation size={16} color="#0f766e" /> Regional Road &amp; Fleet Map</div>
              <div className="card-sub">
                {quickRoute?.primary
                  ? `Active route: ${quickRoute.primary.pathNames.join(' → ')} (${quickRoute.primary.totalDistanceKm} km)`
                  : 'Select a corridor above or pick origin and destination on the right'}
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="ops-map-legend">
                <span><i style={{ background: '#059669' }} /> Clear</span>
                <span><i style={{ background: '#d97706' }} /> Risk</span>
                <span><i style={{ background: '#be123c' }} /> Blocked</span>
              </div>
              <Link to="/map" className="btn btn-outline btn-sm">
                Full Route Studio <ArrowRight size={13} />
              </Link>
            </div>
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

        <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="card-header" style={{ paddingBottom: 12 }}>
            <div className="ops-tabs" role="tablist">
              <button type="button" className={panelTab === 'route' ? 'is-active' : ''} onClick={() => setPanelTab('route')}>
                Route Check
              </button>
              <button type="button" className={panelTab === 'alerts' ? 'is-active' : ''} onClick={() => setPanelTab('alerts')}>
                Alerts ({filteredEmergencies.length})
              </button>
              <button type="button" className={panelTab === 'watchlist' ? 'is-active' : ''} onClick={() => setPanelTab('watchlist')}>
                Watchlist
              </button>
            </div>
          </div>

          <div className="card-pad" style={{ flex: 1, overflowY: 'auto', maxHeight: 420 }}>
            {panelTab === 'route' && (
              <div className="grid" style={{ gap: 11 }}>
                <div className="field">
                  <label>Origin Hub</label>
                  <select className="select" value={routeFrom} onChange={(e) => setRouteFrom(e.target.value)}>
                    {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Destination Hub</label>
                  <select className="select" value={routeTo} onChange={(e) => setRouteTo(e.target.value)}>
                    {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
                  </select>
                </div>
                <div className="ops-tabs">
                  {['safest', 'fastest', 'shortest'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={routeMode === m ? 'is-active' : ''}
                      style={{ textTransform: 'capitalize' }}
                      onClick={() => setRouteMode(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                  disabled={routeBusy}
                  onClick={() => runQuickRoute(routeFrom, routeTo, routeMode)}
                >
                  <Route size={15} /> {routeBusy ? 'Checking route…' : 'Calculate Safe Route'}
                </button>

                {quickRoute?.primary && (
                  <div className="ops-compare">
                    <div className="ops-comp-box ops-comp-risk">
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#be123c', textTransform: 'uppercase' }}>Blocked Primary</div>
                      <div style={{ fontWeight: 700, marginTop: 3 }}>{currentScenarioObj.beforeLabel}</div>
                      <div className="text-xs muted">Status: <strong>{currentScenarioObj.beforeStatus}</strong></div>
                      <div className="text-xs muted">Risk: <strong>{currentScenarioObj.beforeRisk}</strong></div>
                    </div>
                    <div className="ops-comp-box ops-comp-safe">
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#0f766e', textTransform: 'uppercase' }}>Recommended</div>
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
                {filteredEmergencies.length === 0 ? (
                  <div className="text-sm muted" style={{ padding: '18px 0', textAlign: 'center' }}>
                    No active alerts for {selectedState}.
                  </div>
                ) : (
                  filteredEmergencies.map((em) => (
                    <div key={em.id} className="ops-alert-item">
                      <div className="flex justify-between items-center gap-2">
                        <strong style={{ fontSize: 13 }}>{em.title}</strong>
                        <span className="badge badge-red">{em.status}</span>
                      </div>
                      <div className="text-xs muted" style={{ marginTop: 4 }}>
                        {em.state} · ~{(em.affectedPopulation || 0).toLocaleString()} affected · {(em.prioritySupplies || []).join(', ')}
                      </div>
                      {em.status !== 'responding' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ marginTop: 8 }}
                          onClick={() => handleEmergencyAction(em, 'responding')}
                        >
                          Assign Response Team
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {panelTab === 'watchlist' && (
              <div className="grid" style={{ gap: 8 }}>
                {data.anomalies.map((a) => (
                  <Link key={a.vehicleId} to="/shipments" className="ops-watch-row">
                    <div>
                      <strong style={{ fontSize: 12.5 }}>{a.regNo}</strong>{' '}
                      <span className="muted text-xs">({a.driverName})</span>
                      <div className="text-xs muted">{a.reasons[0]}</div>
                    </div>
                    <span className="badge badge-amber">{a.anomalyScore}</span>
                  </Link>
                ))}
                {data.lowStockItems.map((it) => (
                  <Link key={`${it.warehouseId}-${it.sku}`} to="/warehouse" className="ops-watch-row">
                    <div>
                      <strong style={{ fontSize: 12.5 }}>{it.name}</strong>
                      <div className="text-xs muted">{it.warehouseName} ({it.quantity}/{it.reorderLevel})</div>
                    </div>
                    <span className="badge badge-purple">Low Stock</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* NEW: 8-State Corridor Readiness Grid (100% live from MongoDB Atlas) */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="card-header">
          <div>
            <div className="card-title"><Compass size={16} color="#0f766e" /> 8-State Corridor Readiness</div>
            <div className="card-sub">Live accessibility, risk index &amp; blocked stretches — click any state to filter this desk</div>
          </div>
          {selectedState !== 'All' && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedState('All')}>
              Show All 8 States
            </button>
          )}
        </div>
        <div className="ops-readiness-grid">
          {data.stateSummary.map((s) => {
            const isSel = selectedState === s.state;
            const riskCls = s.avgRisk >= 70 ? 'is-high' : s.avgRisk >= 58 ? 'is-mid' : 'is-low';
            const barCol = s.avgAccessibility >= 70 ? '#0f766e' : s.avgAccessibility >= 55 ? '#1d4ed8' : '#be123c';
            return (
              <button
                key={s.state}
                type="button"
                className={`ops-state-tile ${isSel ? 'is-selected' : ''}`}
                onClick={() => setSelectedState((cur) => (cur === s.state ? 'All' : s.state))}
              >
                <div className="ops-state-tile-head">
                  <strong>{s.state}</strong>
                  <span className={`ops-risk-tag ${riskCls}`}>Risk {s.avgRisk}</span>
                </div>
                <div className="ops-state-bar-row">
                  <div className="ops-state-bar-track">
                    <span style={{ width: `${s.avgAccessibility}%`, background: barCol }} />
                  </div>
                  <span className="mono">{s.avgAccessibility}%</span>
                </div>
                <div className="ops-state-meta">
                  <span>{s.locations} hubs · {s.shipments} ship</span>
                  <span style={{ color: s.blockedRoads > 0 ? '#be123c' : '#059669', fontWeight: 600 }}>
                    {s.blockedRoads > 0 ? `${s.blockedRoads} blocked` : 'All clear'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* State Comparison Charts */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Accessibility Score by State</div>
              <div className="card-sub">Click any bar to filter the dashboard to that state</div>
            </div>
          </div>
          <div className="card-pad">
            <BarChart
              data={data.stateSummary.map((s) => ({
                label: s.state.replace(' Pradesh', ''),
                fullState: s.state,
                value: s.avgAccessibility,
              }))}
              activeLabel={selectedState === 'All' ? null : selectedState.replace(' Pradesh', '')}
              onBarClick={(d) => setSelectedState((cur) => (cur === d.fullState ? 'All' : d.fullState))}
              color={(d) => (d.value >= 70 ? '#0f766e' : d.value >= 55 ? '#1d4ed8' : '#be123c')}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Corridor Risk Index by State</div>
              <div className="card-sub">Adjusts live with the selected rainfall simulation</div>
            </div>
          </div>
          <div className="card-pad">
            <BarChart
              data={data.stateSummary.map((s) => ({
                label: s.state.replace(' Pradesh', ''),
                fullState: s.state,
                value: s.avgRisk,
              }))}
              activeLabel={selectedState === 'All' ? null : selectedState.replace(' Pradesh', '')}
              onBarClick={(d) => setSelectedState((cur) => (cur === d.fullState ? 'All' : d.fullState))}
              color={(d) => (d.value >= 65 ? '#be123c' : d.value >= 55 ? '#b45309' : '#0f766e')}
            />
          </div>
        </div>
      </div>

      {/* Priority Remote Hubs & Live Activity Feed */}
      <div className="grid grid-2">
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="card-header">
            <div>
              <div className="card-title"><Warehouse size={16} color="#0f766e" /> Priority Remote Hubs</div>
              <div className="card-sub">Low-connectivity hubs with recommended supply routing</div>
            </div>
            <Link to="/accessibility" className="btn btn-outline btn-sm">Full Report →</Link>
          </div>

          <div className="ops-toolbar-sub">
            <div className="flex gap-1 flex-wrap">
              {[
                ['all', `All (${filteredIsolated.length})`],
                ['critical', `Critical <45 (${filteredIsolated.filter((l) => l.overallScore < 45).length})`],
                ['low', `Moderate 45+ (${filteredIsolated.filter((l) => l.overallScore >= 45).length})`],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={`ops-pill ${hubTierFilter === k ? 'is-active' : ''}`}
                  style={{ fontSize: 11, padding: '3px 9px' }}
                  onClick={() => setHubTierFilter(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="ops-scroll-list">
            {filteredIsolated
              .filter((l) => (hubTierFilter === 'critical' ? l.overallScore < 45 : hubTierFilter === 'low' ? l.overallScore >= 45 : true))
              .map((loc) => {
                const col = loc.overallScore < 40 ? '#be123c' : loc.overallScore < 50 ? '#b45309' : '#0f766e';
                const rc = 2 * Math.PI * 18;
                return (
                  <div key={loc.nodeId} className="ops-hub-row">
                    <svg width="44" height="44" viewBox="0 0 44 44" style={{ flexShrink: 0 }}>
                      <circle cx="22" cy="22" r="18" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                      <circle
                        cx="22" cy="22" r="18" fill="none" stroke={col} strokeWidth="4" strokeLinecap="round"
                        strokeDasharray={rc} strokeDashoffset={rc * (1 - loc.overallScore / 100)}
                        transform="rotate(-90 22 22)"
                      />
                      <text x="22" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill={col}>{loc.overallScore}</text>
                    </svg>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong style={{ fontSize: 13 }}>{loc.name}</strong>
                        <span className="text-xs muted">{loc.state}</span>
                        <span className={`badge ${loc.openRoads === 0 ? 'badge-red' : 'badge-amber'}`} style={{ fontSize: 10 }}>
                          {loc.openRoads}/{loc.totalRoads} open
                        </span>
                      </div>
                      <div className="ops-hub-hint">{hubActionHint(loc)}</div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ flexShrink: 0 }}
                      onClick={() => {
                        setRouteFrom('GHY');
                        setRouteTo(loc.nodeId);
                        setRouteMode('safest');
                        runQuickRoute('GHY', loc.nodeId, 'safest');
                        showToast(`Route plotted: Guwahati → ${loc.name}`);
                      }}
                    >
                      Route →
                    </button>
                  </div>
                );
              })}
          </div>
        </div>

        <div className="card ops-log-card">
          <div className="ops-log-head">
            <div className="flex items-center gap-3">
              <span className="ops-log-ico">
                <Activity size={17} color="#7dd3fc" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <strong style={{ fontSize: 15, color: '#ffffff' }}>Recent Operations Log</strong>
                  <span className="ops-log-live">
                    <span className="ops-log-live-dot" /> Live
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: '#cbd5e1', marginTop: 1 }}>
                  Dispatches, road alerts &amp; system records from MongoDB
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="ops-log-count mono">{filteredAudit.length} events</span>
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: '#ffffff', color: '#0f172a', border: 'none', fontWeight: 600 }}
                onClick={() => {
                  fetchAll();
                  showToast('Operations log synced.');
                }}
              >
                <RefreshCw size={12} /> Refresh
              </button>
            </div>
          </div>

          <div className="ops-toolbar-sub">
            <div className="flex gap-1 flex-wrap">
              {[
                ['all', `All (${(data?.recentAudit || []).length})`],
                ['ops', 'Routes / GPS'],
                ['alert', 'Alerts'],
                ['admin', 'Admin'],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={`ops-pill ${actCatFilter === k ? 'is-active' : ''}`}
                  style={{ fontSize: 11, padding: '3px 9px' }}
                  onClick={() => setActCatFilter(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <label className="ops-search">
              <Search size={13} />
              <input
                placeholder="Search logs…"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
              />
              {auditSearch && (
                <button
                  type="button"
                  onClick={() => setAuditSearch('')}
                  aria-label="Clear log search"
                  style={{ border: 'none', background: 'transparent', color: '#94a3b8', cursor: 'pointer', padding: 0, fontWeight: 700 }}
                >
                  ×
                </button>
              )}
            </label>
          </div>

          <div className="ops-log-timeline">
            {filteredAudit.length === 0 ? (
              <div className="text-sm muted" style={{ padding: '24px 0', textAlign: 'center' }}>
                No matching log entries found.
              </div>
            ) : (
              filteredAudit.slice(0, 8).map((a) => {
                const initials = (a.actor || 'OP')
                  .split(/\s+/)
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <div key={a.id} className="ops-tl-entry" style={{ '--act-col': a.col, '--act-soft': a.soft }}>
                    <span className="ops-tl-node" aria-hidden="true" />
                    <div className="ops-act-row">
                      <div className="ops-act-avatar">{initials}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="flex justify-between items-center gap-2 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            <strong style={{ fontSize: 12.5, color: '#111827' }}>{a.actor}</strong>
                            <span className="ops-act-pill">{a.action}</span>
                          </div>
                          <span className="ops-tl-time mono">{a.timeLabel}</span>
                        </div>
                        <div className="ops-tl-detail">{a.detail}</div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="disclaimer-banner ops-advisory">
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Advisory Note:</strong> Risk estimates help field teams plan ahead and are not confirmed closure orders. Always confirm active road conditions with local district offices before dispatch.
        </div>
      </div>
    </div>
  );
}
