import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Compass,
  Fuel,
  MapPin,
  RefreshCw,
  Route,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useLiveRefresh from '../hooks/useLiveRefresh';

const HEADER_THEMES = {
  states: {
    title: 'NER States Live Connectivity',
    sub: 'Real-time accessibility, shipments & risk index across all states',
    bg: 'linear-gradient(135deg, #0b2545 0%, #1d4ed8 100%)',
    cta: { label: 'Open State Portal', to: '/state/dashboard' },
    Icon: MapPin,
  },
  corridors: {
    title: 'Mapped Corridors Live Status',
    sub: 'Active highway segments, live closures & predicted risk scores',
    bg: 'linear-gradient(135deg, #0f766e 0%, #0d9488 100%)',
    cta: { label: 'Open GIS Route Map', to: '/map' },
    Icon: Route,
  },
  fleet: {
    title: 'Active Fleet Live Telemetry',
    sub: 'Real-time vehicle status, fuel, speed & GPS positions',
    bg: 'linear-gradient(135deg, #1e3a8a 0%, #0284c7 100%)',
    cta: { label: 'Open Fleet & Shipments', to: '/logistics/fleet' },
    Icon: Truck,
  },
  access: {
    title: 'Regional Accessibility Live Ranking',
    sub: 'District & town scores ranked lowest-first from live road network',
    bg: 'linear-gradient(135deg, #133a35 0%, #047857 100%)',
    cta: { label: 'Open Accessibility Page', to: '/accessibility' },
    Icon: Compass,
  },
};

function scoreColor(val) {
  if (val >= 75) return '#059669';
  if (val >= 55) return '#0284c7';
  if (val >= 40) return '#d97706';
  return '#dc2626';
}

function riskColor(val) {
  if (val >= 70) return '#dc2626';
  if (val >= 45) return '#d97706';
  return '#059669';
}

export default function HeroLiveModal({
  type,
  onClose,
  overview,
  nodes = [],
  edges = [],
  onDataUpdated,
}) {
  const { user, openAuthDrawer } = useAuth();
  const [search, setSearch] = useState('');
  const [roadFilter, setRoadFilter] = useState('all');
  const [fleetFilter, setFleetFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('All');
  const [tierFilter, setTierFilter] = useState('all');

  const [vehicles, setVehicles] = useState([]);
  const [locations, setLocations] = useState([]);
  const [liveEdges, setLiveEdges] = useState(edges);
  const [busy, setBusy] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [syncedAt, setSyncedAt] = useState('');

  const nodeName = useCallback(
    (id) => nodes.find((n) => n.id === id)?.name || id,
    [nodes]
  );

  const fetchModalData = useCallback(async () => {
    setBusy(true);
    try {
      const jobs = [];
      if (type === 'fleet') {
        jobs.push(api.getFleet().then((r) => setVehicles(r.vehicles || [])));
      }
      if (type === 'access') {
        jobs.push(api.getAccessibility('All').then((r) => setLocations(r.locations || [])));
      }
      if (type === 'corridors') {
        jobs.push(api.getGisNetwork(1).then((r) => setLiveEdges(r.edges || [])));
      }
      if (onDataUpdated) {
        jobs.push(Promise.resolve(onDataUpdated()));
      }
      await Promise.all(jobs);
      setSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      // keep previous snapshot
    } finally {
      setBusy(false);
    }
  }, [type, onDataUpdated]);

  useEffect(() => {
    setSearch('');
    setRoadFilter('all');
    setFleetFilter('all');
    setStateFilter('All');
    setTierFilter('all');
    setToast('');
    setLiveEdges(edges);
    fetchModalData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  useLiveRefresh(fetchModalData, 10000, Boolean(type));

  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [onClose]);

  async function handlePingFleet() {
    if (!user) {
      setToast('Please login to trigger a live fleet GPS tick.');
      openAuthDrawer('login');
      return;
    }
    setGpsBusy(true);
    try {
      await api.simulateFleetTick();
      await fetchModalData();
      setToast('Fleet GPS positions refreshed in MongoDB Atlas.');
    } catch (err) {
      setToast(err.message || 'Could not update fleet GPS right now.');
    } finally {
      setGpsBusy(false);
    }
  }

  const theme = HEADER_THEMES[type] || HEADER_THEMES.states;
  const Icon = theme.Icon;
  const q = search.trim().toLowerCase();

  const filteredStates = useMemo(() => {
    const list = overview?.stateSummary || [];
    if (!q) return list;
    return list.filter((s) => s.state.toLowerCase().includes(q));
  }, [overview, q]);

  const filteredEdges = useMemo(() => {
    return (liveEdges || []).filter((e) => {
      const okStatus = roadFilter === 'all' || e.status === roadFilter;
      const fromNm = nodeName(e.from).toLowerCase();
      const toNm = nodeName(e.to).toLowerCase();
      const okQ =
        !q ||
        (e.highway || '').toLowerCase().includes(q) ||
        fromNm.includes(q) ||
        toNm.includes(q) ||
        (e.id || '').toLowerCase().includes(q);
      return okStatus && okQ;
    });
  }, [liveEdges, roadFilter, q, nodeName]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const okSt = fleetFilter === 'all' || v.status === fleetFilter;
      const okQ =
        !q ||
        (v.regNo || '').toLowerCase().includes(q) ||
        (v.driverName || '').toLowerCase().includes(q) ||
        (v.type || '').toLowerCase().includes(q) ||
        (v.shipmentId || '').toLowerCase().includes(q);
      return okSt && okQ;
    });
  }, [vehicles, fleetFilter, q]);

  const stateOptions = useMemo(() => {
    return ['All', ...Array.from(new Set(locations.map((l) => l.state)))];
  }, [locations]);

  const filteredLocations = useMemo(() => {
    return locations.filter((l) => {
      const okState = stateFilter === 'All' || l.state === stateFilter;
      const okTier =
        tierFilter === 'all' ||
        (tierFilter === 'critical' && l.overallScore < 40) ||
        (tierFilter === 'underserved' && l.overallScore >= 40 && l.overallScore < 55) ||
        (tierFilter === 'moderate' && l.overallScore >= 55 && l.overallScore < 75) ||
        (tierFilter === 'well' && l.overallScore >= 75);
      const okQ = !q || l.name.toLowerCase().includes(q) || l.state.toLowerCase().includes(q);
      return okState && okTier && okQ;
    });
  }, [locations, stateFilter, tierFilter, q]);

  const statusCounts = useMemo(() => {
    const out = { clear: 0, restricted: 0, blocked: 0 };
    (liveEdges || []).forEach((e) => {
      if (out[e.status] !== undefined) out[e.status] += 1;
    });
    return out;
  }, [liveEdges]);

  const fleetCounts = useMemo(() => {
    const out = { in_transit: 0, idle: 0, maintenance: 0 };
    vehicles.forEach((v) => {
      if (out[v.status] !== undefined) out[v.status] += 1;
    });
    return out;
  }, [vehicles]);

  return (
    <div className="modal-backdrop hl-backdrop" onClick={onClose}>
      <div className="modal-box hl-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hl-head" style={{ background: theme.bg }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <span className="hl-head-ico"><Icon size={20} /></span>
            <div style={{ minWidth: 0 }}>
              <div className="hl-head-title">
                {theme.title}
                <span className="hl-live-pill">
                  <span className="hl-live-dot" /> Live · 10s sync
                </span>
              </div>
              <div className="hl-head-sub">{theme.sub}</div>
            </div>
          </div>
          <div className="hl-head-actions">
            <button
              type="button"
              className="hl-icon-btn"
              onClick={fetchModalData}
              disabled={busy}
              title="Refresh live data"
              aria-label="Refresh live data"
            >
              <RefreshCw size={15} className={busy ? 'hl-spin' : ''} />
            </button>
            <button
              type="button"
              className="hl-icon-btn"
              onClick={onClose}
              title="Close"
              aria-label="Close modal"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="hl-toolbar">
          <div className="hl-search-wrap">
            <Search size={14} />
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                type === 'states'
                  ? 'Search state...'
                  : type === 'corridors'
                  ? 'Search highway or town...'
                  : type === 'fleet'
                  ? 'Search truck, driver, shipment...'
                  : 'Search town or state...'
              }
            />
          </div>

          {type === 'corridors' && (
            <div className="hl-chips">
              {[
                ['all', `All (${liveEdges.length})`],
                ['clear', `Open (${statusCounts.clear})`],
                ['restricted', `Watch (${statusCounts.restricted})`],
                ['blocked', `Blocked (${statusCounts.blocked})`],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`hl-chip ${roadFilter === id ? 'is-active' : ''}`}
                  onClick={() => setRoadFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {type === 'fleet' && (
            <div className="hl-chips">
              {[
                ['all', `All (${vehicles.length})`],
                ['in_transit', `Active (${fleetCounts.in_transit})`],
                ['idle', `Idle (${fleetCounts.idle})`],
                ['maintenance', `Maint. (${fleetCounts.maintenance})`],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`hl-chip ${fleetFilter === id ? 'is-active' : ''}`}
                  onClick={() => setFleetFilter(id)}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ background: '#0284c7' }}
                disabled={gpsBusy}
                onClick={handlePingFleet}
              >
                <Activity size={13} /> {gpsBusy ? 'Pinging…' : 'Ping Fleet GPS'}
              </button>
            </div>
          )}

          {type === 'access' && (
            <div className="hl-chips">
              <select
                className="select"
                style={{ height: 32, fontSize: 12, padding: '0 8px' }}
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
              >
                {stateOptions.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              {[
                ['all', 'All'],
                ['critical', '<40 Critical'],
                ['underserved', '40–54 Low'],
                ['moderate', '55–74 Mod'],
                ['well', '75+ High'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`hl-chip ${tierFilter === id ? 'is-active' : ''}`}
                  onClick={() => setTierFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {toast && <div className="hl-toast">{toast}</div>}

        <div className="hl-body">
          {/* STATES */}
          {type === 'states' && (
            <div className="hl-grid-2">
              {filteredStates.map((st) => (
                <div key={st.state} className="hl-item-card">
                  <div className="hl-item-top">
                    <div>
                      <strong>{st.state}</strong>
                      <div className="hl-item-sub">{st.locations} GIS hubs · {st.shipments} shipments</div>
                    </div>
                    <span
                      className="hl-score-badge"
                      style={{ background: `${scoreColor(st.avgAccessibility)}1a`, color: scoreColor(st.avgAccessibility) }}
                    >
                      {st.avgAccessibility}/100
                    </span>
                  </div>
                  <div className="hl-bar">
                    <div style={{ width: `${st.avgAccessibility}%`, background: scoreColor(st.avgAccessibility) }} />
                  </div>
                  <div className="hl-item-foot">
                    <span style={{ color: st.blockedRoads > 0 ? '#dc2626' : '#059669', fontWeight: 700 }}>
                      {st.blockedRoads > 0 ? `● ${st.blockedRoads} blocked` : '● All corridors open'}
                    </span>
                    <span style={{ color: riskColor(st.avgRisk), fontWeight: 700 }}>
                      Risk {st.avgRisk}/100
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* CORRIDORS */}
          {type === 'corridors' && (
            <div className="hl-list">
              {filteredEdges.length === 0 ? (
                <div className="hl-empty">No corridors match your filter.</div>
              ) : filteredEdges.map((e) => {
                const riskVal = e.risk?.compositeRisk ?? 0;
                const badgeCls =
                  e.status === 'blocked' ? 'badge-red' : e.status === 'restricted' ? 'badge-amber' : 'badge-green';
                return (
                  <div key={e.id} className="hl-list-row">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <span className="mono hl-code">{e.highway || e.id}</span>
                        <strong>{nodeName(e.from)} → {nodeName(e.to)}</strong>
                        <span className={`badge ${badgeCls}`}>{e.status}</span>
                      </div>
                      <div className="hl-item-sub" style={{ marginTop: 3 }}>
                        {e.distanceKm} km · {e.roadType} · Rain {e.risk?.rainfallMm ?? e.rainfallMm ?? 0} mm · Bridge: {e.bridgeStatus}
                      </div>
                    </div>
                    <div style={{ width: 112, textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: riskColor(riskVal) }}>
                        Risk {riskVal}/100
                      </div>
                      <div className="hl-bar" style={{ marginTop: 4 }}>
                        <div style={{ width: `${riskVal}%`, background: riskColor(riskVal) }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* FLEET */}
          {type === 'fleet' && (
            <div className="hl-grid-2">
              {busy && vehicles.length === 0 ? (
                <div className="hl-empty">Loading live fleet telemetry…</div>
              ) : filteredVehicles.length === 0 ? (
                <div className="hl-empty">No vehicles match your filter.</div>
              ) : filteredVehicles.map((v) => {
                const badgeCls =
                  v.status === 'in_transit' ? 'badge-blue' : v.status === 'idle' ? 'badge-green' : 'badge-amber';
                return (
                  <div key={v.id} className="hl-item-card">
                    <div className="hl-item-top">
                      <div>
                        <strong className="mono">{v.regNo}</strong>
                        <div className="hl-item-sub">{v.type} · {v.driverName}</div>
                      </div>
                      <span className={`badge ${badgeCls}`}>{String(v.status || '').replace('_', ' ')}</span>
                    </div>
                    <div className="hl-fleet-stats">
                      <span><strong>{v.speedKmh}</strong> km/h</span>
                      <span><Fuel size={12} /> <strong>{v.fuelPct}%</strong> fuel</span>
                      <span>{v.shipmentId || 'Standby'}</span>
                    </div>
                    <div className="hl-item-foot">
                      <span className="mono" style={{ fontSize: 10.8 }}>
                        {Number(v.lat).toFixed(2)}°N, {Number(v.lng).toFixed(2)}°E
                      </span>
                      <span style={{ fontSize: 11, color: '#475569' }}>
                        {(v.routePath || []).join(' → ') || 'At depot'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ACCESSIBILITY */}
          {type === 'access' && (
            <div className="hl-list">
              {busy && locations.length === 0 ? (
                <div className="hl-empty">Loading accessibility rankings…</div>
              ) : filteredLocations.length === 0 ? (
                <div className="hl-empty">No locations match your filter.</div>
              ) : filteredLocations.map((loc) => (
                <div key={loc.nodeId} className="hl-list-row">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <strong>{loc.name}</strong>
                      <span className="hl-item-sub">{loc.state}</span>
                      {loc.overallScore < 55 && (
                        <span className="badge badge-red" style={{ fontSize: 10 }}>
                          <AlertTriangle size={10} /> {loc.tier}
                        </span>
                      )}
                    </div>
                    <div className="hl-item-sub" style={{ marginTop: 3 }}>
                      Roads open: <strong>{loc.openRoads}/{loc.totalRoads}</strong>
                      {loc.nearestWarehouse ? ` · Nearest depot: ${loc.nearestWarehouse.name} (${loc.nearestWarehouse.distanceKm} km)` : ''}
                    </div>
                  </div>
                  <div style={{ width: 118, textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: scoreColor(loc.overallScore) }}>
                      {loc.overallScore}/100
                    </div>
                    <div className="hl-bar" style={{ marginTop: 4 }}>
                      <div style={{ width: `${loc.overallScore}%`, background: scoreColor(loc.overallScore) }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hl-foot">
          <span className="hl-sync-text">
            ● Synced from MongoDB Atlas {syncedAt ? `at ${syncedAt}` : ''}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Close</button>
            <Link to={theme.cta.to} onClick={onClose} className="btn btn-primary btn-sm" style={{ background: '#0f766e' }}>
              {theme.cta.label} <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
