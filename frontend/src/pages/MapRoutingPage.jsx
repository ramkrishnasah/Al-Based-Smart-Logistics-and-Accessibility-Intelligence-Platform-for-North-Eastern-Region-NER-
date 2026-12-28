import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Clock,
  CloudRain,
  Compass,
  Copy,
  Download,
  Fuel,
  Map as MapIcon,
  Navigation,
  Pause,
  Play,
  Route,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import NerMap from '../components/NerMap';

const PRESET_CORRIDORS = [
  { label: 'Guwahati → Silchar', from: 'GHY', to: 'SIL' },
  { label: 'Guwahati → Imphal', from: 'GHY', to: 'IMP' },
  { label: 'Tezpur → Tawang', from: 'TEZ', to: 'TAW' },
  { label: 'Siliguri → Gangtok', from: 'SLG', to: 'GTK' },
  { label: 'Silchar → Agartala', from: 'SIL', to: 'AGT' },
  { label: 'Aizawl → Lunglei', from: 'AIZ', to: 'LUN' },
];

const MAP_THEMES = [
  { id: 'atlas', label: 'Light Atlas', dot: '#0ea5e9' },
  { id: 'night', label: 'Night Radar', dot: '#0b1426' },
  { id: 'topo', label: 'Topo Sage', dot: '#10b981' },
];

const MODES = [
  { id: 'safest', label: 'Safest', color: '#0d9488', bg: '#f0fdfa', ring: 'rgba(13,148,136,0.22)', grad: 'linear-gradient(125deg, #0f766e 0%, #10b981 100%)' },
  { id: 'balanced', label: 'Balanced', color: '#4f46e5', bg: '#eef2ff', ring: 'rgba(79,70,229,0.22)', grad: 'linear-gradient(125deg, #3730a3 0%, #6366f1 100%)' },
  { id: 'fastest', label: 'Fastest', color: '#0284c7', bg: '#f0f9ff', ring: 'rgba(2,132,199,0.22)', grad: 'linear-gradient(125deg, #0369a1 0%, #06b6d4 100%)' },
  { id: 'shortest', label: 'Shortest', color: '#ea580c', bg: '#fff7ed', ring: 'rgba(234,88,12,0.22)', grad: 'linear-gradient(125deg, #c2410c 0%, #f59e0b 100%)' },
];

const VEHICLE_OPTIONS = [
  { id: 'All-Terrain Van (4T)', short: 'Van (4T)' },
  { id: 'Medium Carrier (8T)', short: 'Carrier (8T)' },
  { id: 'Heavy Truck (12T)', short: 'Heavy (12T)' },
  { id: 'Rescue Supply Truck', short: 'Rescue' },
];

export default function MapRoutingPage() {
  const { rainfallMultiplier, setRainfallMultiplier, user } = useAuth();
  const navigate = useNavigate();
  const [network, setNetwork] = useState(null);
  const [mapTheme, setMapTheme] = useState('night');
  const [from, setFrom] = useState('GHY');
  const [to, setTo] = useState('SIL');
  const [mode, setMode] = useState('safest');
  const [algorithm, setAlgorithm] = useState('astar');
  const [vehicleType, setVehicleType] = useState('Medium Carrier (8T)');
  const [clickTarget, setClickTarget] = useState('origin');
  const [result, setResult] = useState(null);
  const [comparisons, setComparisons] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdMsg, setCreatedMsg] = useState('');

  // Interactive Corridor & Step-by-Step Telemetry state
  const [segFilter, setSegFilter] = useState('all'); // all | high | moderate | low
  const [activeSegIdx, setActiveSegIdx] = useState(0);
  const [playingTrip, setPlayingTrip] = useState(false);
  const [copiedRoute, setCopiedRoute] = useState(false);

  // Reset segment cursor whenever route changes
  useEffect(() => {
    setActiveSegIdx(0);
    setPlayingTrip(false);
  }, [from, to, mode]);

  // Step-by-step live journey playback simulator
  useEffect(() => {
    const segs = result?.primary?.segments || [];
    if (!playingTrip || !segs.length) return undefined;
    const t = setInterval(() => {
      setActiveSegIdx((prev) => {
        if (prev + 1 >= segs.length) {
          setPlayingTrip(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => clearInterval(t);
  }, [playingTrip, result]);

  function copyRouteBrief() {
    if (!result?.primary) return;
    const text = `NER Route (${mode.toUpperCase()}): ${result.primary.pathNames.join(' → ')} | ${result.primary.totalDistanceKm} km | ETA ${fmtHrs(result.etaPrediction?.predictedMinutes || result.primary.totalAiMinutes)} | Risk ${result.primary.avgRisk}/100`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedRoute(true);
    setTimeout(() => setCopiedRoute(false), 1600);
  }

  function exportSegmentsCsv() {
    const segs = result?.primary?.segments || [];
    if (!segs.length) return;
    const hdr = 'Highway,From,To,Terrain,DistanceKm,AiMinutes,LandslideRisk,FloodRisk,Status\n';
    const body = segs
      .map((s) => `"${s.highway}","${s.fromName}","${s.toName}","${s.terrain}",${s.distanceKm},${s.aiMinutes},${s.risk.landslideRisk},${s.risk.floodRisk},"${s.risk.level}"`)
      .join('\n');
    const blob = new Blob([hdr + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ner-corridor-${from}-${to}-${mode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    api.getGisNetwork(rainfallMultiplier).then(setNetwork).catch(console.error);
  }, [rainfallMultiplier]);

  useEffect(() => {
    if (from && to && from !== to) {
      runAllModes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, mode, algorithm, vehicleType, rainfallMultiplier]);

  async function runAllModes() {
    setLoading(true);
    setError('');
    setCreatedMsg('');
    try {
      const results = await Promise.all(
        MODES.map((m) =>
          api.optimizeRoute({
            from,
            to,
            mode: m.id,
            algorithm,
            rainfallMultiplier,
            vehicleType,
          })
        )
      );
      const mapObj = {};
      MODES.forEach((m, i) => {
        mapObj[m.id] = results[i];
      });
      setComparisons(mapObj);
      setResult(mapObj[mode]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleMapNodeClick(node) {
    if (clickTarget === 'origin') {
      setFrom(node.id);
      setClickTarget('destination');
    } else {
      setTo(node.id);
      setClickTarget('origin');
    }
  }

  function swapEndpoints() {
    setFrom(to);
    setTo(from);
  }

  async function dispatchShipmentFromRoute() {
    try {
      const res = await api.createShipment({
        title: `Dispatch ${from} → ${to} (${mode})`,
        category: 'general',
        priority: 'high',
        origin: from,
        destination: to,
        weightKg: 2500,
        customerName: `${network.nodes.find((n) => n.id === to)?.name || to} Hub`,
        routeMode: mode,
      });
      setCreatedMsg(`Created shipment ${res.shipment.id} (${res.shipment.trackingCode})!`);
    } catch (err) {
      setError(err.message);
    }
  }

  const fmtHrs = (mins) => `${Math.floor(mins / 60)}h ${mins % 60}m`;
  const nodes = network?.nodes || [];
  const blockedCount = (network?.edges || []).filter((e) => e.status === 'blocked').length;
  const highRiskCount = (network?.edges || []).filter((e) => e.risk?.level === 'high').length;
  const estFuelCost = result?.primary ? Math.round(result.primary.estimatedFuelLiters * 94) : 0;

  return (
    <div className="grid" style={{ gap: 16 }}>
      {/* Sleek Real-Time Route Studio Top Header */}
      <div
        style={{
          background: 'linear-gradient(125deg, #0b1426 0%, #163a5f 52%, #0f766e 100%)',
          color: '#f8fafc',
          borderRadius: 18,
          padding: '16px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxShadow: '0 16px 36px rgba(11, 20, 38, 0.22)',
        }}
      >
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapIcon size={19} color="#5eead4" /> Interactive NER GIS Route Studio
            </div>
            <div className="text-xs mono" style={{ color: '#bae6fd', marginTop: 2 }}>
              {nodes.length || 27} HUBS · {blockedCount} BLOCKED · {highRiskCount} HIGH-RISK · RAINFALL {Math.round(rainfallMultiplier * 100)}%
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {MAP_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMapTheme(t.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: '1px solid',
                  borderColor: mapTheme === t.id ? '#5eead4' : 'rgba(255,255,255,0.22)',
                  background: mapTheme === t.id ? '#5eead4' : 'rgba(255,255,255,0.08)',
                  color: mapTheme === t.id ? '#06282a' : '#f1f5f9',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: t.dot, border: '1px solid rgba(255,255,255,0.7)' }} />
                {t.label}
              </button>
            ))}

            <div className="flex items-center gap-2" style={{ background: 'rgba(255,255,255,0.10)', padding: '5px 11px', borderRadius: 999 }}>
              <CloudRain size={14} color="#38bdf8" />
              <input
                type="range"
                min="0.6"
                max="1.8"
                step="0.1"
                value={rainfallMultiplier}
                onChange={(e) => setRainfallMultiplier(parseFloat(e.target.value))}
                style={{ width: 82, accentColor: '#5eead4', cursor: 'pointer' }}
              />
              {[['0.8', 'Clear'], ['1.0', 'Norm'], ['1.6', 'Storm']].map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setRainfallMultiplier(parseFloat(val))}
                  style={{
                    border: 'none',
                    borderRadius: 999,
                    padding: '2px 7px',
                    fontSize: 10.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: Math.abs(rainfallMultiplier - parseFloat(val)) < 0.08 ? '#ea580c' : 'rgba(255,255,255,0.14)',
                    color: '#fff',
                  }}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 1-Click Popular NER Corridors */}
        <div className="flex items-center gap-2 flex-wrap" style={{ paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <span className="text-xs" style={{ color: '#93c5fd', fontWeight: 700 }}>Quick Corridors:</span>
          {PRESET_CORRIDORS.map((c) => {
            const active = from === c.from && to === c.to;
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => {
                  setFrom(c.from);
                  setTo(c.to);
                }}
                style={{
                  border: '1px solid',
                  borderColor: active ? '#fb923c' : 'rgba(255,255,255,0.18)',
                  background: active ? 'rgba(234,88,12,0.85)' : 'rgba(255,255,255,0.08)',
                  color: '#fff',
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Studio */}
      <div className="grid grid-side-main">
        {/* Left Optimizer Controls + Live Comparison Cards */}
        <div className="grid" style={{ alignContent: 'start', gap: 14 }}>
          <div className="mr-card">
            <div className="mr-head" style={{ background: 'linear-gradient(125deg, #0b1426 0%, #0f766e 60%, #0284c7 100%)' }}>
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Route size={16} color="#5eead4" /> Real-Time Optimizer
                </div>
                <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 1 }}>Click any hub on the map or pick below</div>
              </div>
              <span style={{ fontSize: 10, fontWeight: 800, padding: '3px 9px', borderRadius: 999, background: 'rgba(94,234,212,0.2)', border: '1px solid rgba(94,234,212,0.5)', color: '#5eead4' }}>
                ● {algorithm.toUpperCase()} LIVE
              </span>
            </div>

            <div className="card-pad grid" style={{ gap: 11 }}>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={`btn btn-sm ${clickTarget === 'origin' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setClickTarget('origin')}
                  style={{ flex: 1, borderRadius: 999 }}
                >
                  ● Pick Origin
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${clickTarget === 'destination' ? 'btn-accent' : 'btn-outline'}`}
                  onClick={() => setClickTarget('destination')}
                  style={{ flex: 1, borderRadius: 999 }}
                >
                  ◎ Pick Dest
                </button>
              </div>

              {/* Connected Origin ↔ Destination box with spinning Swap button */}
              <div className="mr-endpoint-box">
                <button
                  type="button"
                  className="mr-swap-btn"
                  onClick={swapEndpoints}
                  title="Swap Origin & Destination"
                >
                  <ArrowLeftRight size={14} />
                </button>
                <div className="field" style={{ paddingRight: 36 }}>
                  <label style={{ color: '#0f766e', fontWeight: 800, fontSize: 10.5, textTransform: 'uppercase' }}>Origin Hub</label>
                  <select className="select" value={from} onChange={(e) => setFrom(e.target.value)}>
                    {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
                  </select>
                </div>
                <div className="field" style={{ paddingRight: 36 }}>
                  <label style={{ color: '#0284c7', fontWeight: 800, fontSize: 10.5, textTransform: 'uppercase' }}>Destination Hub</label>
                  <select className="select" value={to} onChange={(e) => setTo(e.target.value)}>
                    {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
                  </select>
                </div>
              </div>

              {/* Visual Vehicle Load Pills + Algorithm Toggle */}
              <div>
                <div className="text-xs muted" style={{ fontWeight: 700, marginBottom: 5 }}>Vehicle Profile</div>
                <div className="mr-veh-grid">
                  {VEHICLE_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`mr-veh-btn ${vehicleType === v.id ? 'active' : ''}`}
                      onClick={() => setVehicleType(v.id)}
                    >
                      <Truck size={12} /> {v.short}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs muted" style={{ fontWeight: 700 }}>Algorithm:</span>
                <div className="tabs" style={{ flex: 1 }}>
                  <button type="button" className={`tab-btn ${algorithm === 'astar' ? 'active' : ''}`} style={{ flex: 1, fontSize: 11.5 }} onClick={() => setAlgorithm('astar')}>A* Search</button>
                  <button type="button" className={`tab-btn ${algorithm === 'dijkstra' ? 'active' : ''}`} style={{ flex: 1, fontSize: 11.5 }} onClick={() => setAlgorithm('dijkstra')}>Dijkstra</button>
                </div>
              </div>

              {/* 4 Live Side-by-Side Strategy Comparison Cards */}
              <div>
                <div className="flex justify-between items-center text-xs muted" style={{ fontWeight: 700, marginBottom: 6 }}>
                  <span><Sparkles size={12} style={{ verticalAlign: '-2px', color: '#0f766e' }} /> Compare All 4 Strategies Live</span>
                  <span className="mono">4 paths</span>
                </div>
                <div className="grid grid-2" style={{ gap: 7 }}>
                  {(() => {
                    const lowestRisk = Math.min(...MODES.map((x) => comparisons[x.id]?.primary?.avgRisk ?? 999));
                    return MODES.map((m) => {
                      const p = comparisons[m.id]?.primary;
                      const active = mode === m.id;
                      const isBest = p && p.avgRisk === lowestRisk && lowestRisk < 999;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          className={`mr-mode-card ${active ? 'active' : ''}`}
                          style={{ '--m-col': m.color, '--m-bg': m.bg, '--m-ring': m.ring }}
                          onClick={() => {
                            setMode(m.id);
                            setResult(comparisons[m.id]);
                          }}
                        >
                          <div className="flex justify-between items-center gap-1">
                            <strong style={{ fontSize: 12, color: m.color }}>{m.label}</strong>
                            {isBest ? (
                              <span style={{ fontSize: 9, fontWeight: 800, background: '#dcfce7', color: '#15803d', padding: '1px 5px', borderRadius: 999 }}>BEST</span>
                            ) : p ? (
                              <span className="text-xs mono muted">R:{p.avgRisk}</span>
                            ) : null}
                          </div>
                          {p ? (
                            <>
                              <div className="text-xs" style={{ color: '#0f172a', marginTop: 3 }}>
                                <strong>{p.totalDistanceKm} km</strong> · {fmtHrs(p.totalAiMinutes)}
                              </div>
                              <div style={{ height: 4, borderRadius: 999, background: '#e2e8f0', marginTop: 5, overflow: 'hidden' }}>
                                <div style={{ width: `${Math.min(100, p.avgRisk)}%`, height: '100%', background: p.avgRisk >= 65 ? '#dc2626' : p.avgRisk >= 45 ? '#f59e0b' : m.color }} />
                              </div>
                            </>
                          ) : (
                            <div className="text-xs muted" style={{ marginTop: 3 }}>Blocked</div>
                          )}
                        </button>
                      );
                    });
                  })()}
                </div>
              </div>

              <button
                type="button"
                className="btn"
                style={{ background: 'linear-gradient(135deg, #0f766e, #0284c7)', color: '#fff', fontWeight: 700, border: 'none' }}
                onClick={runAllModes}
                disabled={loading}
              >
                <Zap size={14} />
                {loading ? 'Recalculating…' : 'Recalculate Live Routes'}
              </button>

              {error && <div className="alert-banner">{error}</div>}
              {createdMsg && (
                <div style={{ padding: 10, borderRadius: 8, background: '#dcfce7', color: '#15803d', fontSize: 12.5 }}>
                  <CheckCircle2 size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  {createdMsg} <button className="btn btn-ghost btn-sm" onClick={() => navigate('/shipments')}>View</button>
                </div>
              )}
            </div>
          </div>

          {/* Active Route Breakdown Card */}
          {result && !result.safeRouteAvailable && (
            <div className="card card-pad" style={{ borderColor: '#fecaca', background: '#fef2f2' }}>
              <div className="flex items-center gap-2" style={{ color: '#b91c1c', fontWeight: 700, marginBottom: 6 }}>
                <AlertTriangle size={16} /> No Unobstructed Route
              </div>
              <p className="text-sm" style={{ color: '#7f1d1d' }}>{result.alert}</p>
            </div>
          )}

          {result?.primary && (() => {
            const activeModeObj = MODES.find((m) => m.id === mode) || MODES[0];
            const riskVal = result.primary.avgRisk;
            const riskCol = riskVal >= 65 ? '#dc2626' : riskVal >= 45 ? '#f59e0b' : '#10b981';
            const rc = 2 * Math.PI * 22;
            const maxFactorMin = Math.max(1, ...(result.etaPrediction?.breakdown || []).map((b) => b.minutes));
            return (
              <div className="mr-card">
                <div className="mr-head" style={{ background: activeModeObj.grad }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>Selected Corridor ({mode.toUpperCase()})</div>
                    <div className="mono" style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.86)' }}>
                      {result.primary.algorithm.toUpperCase()} · {result.primary.nodesExpanded} nodes scanned
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={copyRouteBrief}
                    style={{ border: '1px solid rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.18)', color: '#fff', borderRadius: 999, padding: '3px 9px', fontSize: 10.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    {copiedRoute ? <Check size={11} /> : <Copy size={11} />}
                    {copiedRoute ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                <div className="card-pad grid" style={{ gap: 11 }}>
                  {/* Hop-by-hop visual route path + circular risk ring */}
                  <div className="flex items-center gap-3" style={{ padding: 10, borderRadius: 12, background: activeModeObj.bg, border: `1px solid ${activeModeObj.color}33` }}>
                    <svg width="54" height="54" viewBox="0 0 54 54" style={{ flexShrink: 0 }}>
                      <circle cx="27" cy="27" r="22" fill="#fff" stroke="#e2e8f0" strokeWidth="5" />
                      <circle
                        cx="27" cy="27" r="22" fill="none" stroke={riskCol} strokeWidth="5" strokeLinecap="round"
                        strokeDasharray={rc} strokeDashoffset={rc * (1 - riskVal / 100)}
                        transform="rotate(-90 27 27)"
                      />
                      <text x="27" y="27" textAnchor="middle" fontSize="12" fontWeight="800" fill={riskCol}>{riskVal}</text>
                      <text x="27" y="36" textAnchor="middle" fontSize="7" fill="#64748b">RISK</text>
                    </svg>
                    <div className="flex items-center flex-wrap gap-1">
                      {result.primary.pathNames.map((nm, idx) => (
                        <React.Fragment key={nm + idx}>
                          <span style={{ fontSize: 11.5, fontWeight: 800, color: activeModeObj.color, background: '#fff', border: `1px solid ${activeModeObj.color}55`, borderRadius: 999, padding: '2px 8px' }}>{nm}</span>
                          {idx < result.primary.pathNames.length - 1 && <span style={{ color: '#64748b', fontWeight: 800 }}>→</span>}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-3" style={{ gap: 8 }}>
                    <div style={{ background: '#f8fafc', padding: 9, borderRadius: 10, border: '1px solid #e2e8f0', textAlign: 'center' }}>
                      <div className="text-xs muted">Distance</div>
                      <strong style={{ fontSize: 15, color: '#0f172a' }}>{result.primary.totalDistanceKm} km</strong>
                    </div>
                    <div style={{ background: '#f8fafc', padding: 9, borderRadius: 10, border: '1px solid #e2e8f0', textAlign: 'center' }}>
                      <div className="text-xs muted">AI ETA</div>
                      <strong style={{ fontSize: 15, color: activeModeObj.color }}>{fmtHrs(result.etaPrediction?.predictedMinutes || result.primary.totalAiMinutes)}</strong>
                    </div>
                    <div style={{ background: '#f8fafc', padding: 9, borderRadius: 10, border: '1px solid #e2e8f0', textAlign: 'center' }}>
                      <div className="text-xs muted"><Fuel size={11} style={{ verticalAlign: '-1px' }} /> Fuel</div>
                      <strong style={{ fontSize: 13.5, color: '#0f172a' }}>{result.primary.estimatedFuelLiters}L · ₹{estFuelCost.toLocaleString()}</strong>
                    </div>
                  </div>

                  {result.etaPrediction && (
                    <div style={{ background: '#f8fafc', padding: 11, borderRadius: 11, border: '1px solid #e2e8f0' }}>
                      <div className="flex justify-between items-center text-xs" style={{ fontWeight: 800, marginBottom: 7 }}>
                        <span><Clock size={12} style={{ verticalAlign: '-1px', color: activeModeObj.color }} /> AI ETA Factors</span>
                        <span className="badge badge-blue">{result.etaPrediction.confidencePct}% conf</span>
                      </div>
                      <div className="grid" style={{ gap: 6 }}>
                        {result.etaPrediction.breakdown.map((b) => (
                          <div key={b.factor} style={{ fontSize: 11.5 }}>
                            <div className="flex justify-between muted">
                              <span>{b.factor}</span>
                              <strong style={{ color: '#0f172a' }}>{b.minutes}m</strong>
                            </div>
                            <div style={{ height: 4, borderRadius: 999, background: '#e2e8f0', marginTop: 2, overflow: 'hidden' }}>
                              <div style={{ width: `${Math.max(8, Math.round((b.minutes / maxFactorMin) * 100))}%`, height: '100%', background: activeModeObj.color }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {['logistics_manager', 'emergency_team', 'warehouse_manager', 'admin'].includes(user?.role) && (
                    <button className="btn btn-accent btn-sm" onClick={dispatchShipmentFromRoute}>
                      <Truck size={14} /> Dispatch Shipment on This Route
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Right Full Interactive Map + Step-by-Step Table */}
        <div className="grid" style={{ alignContent: 'start', gap: 14 }}>
          <div className="card" style={{ overflow: 'hidden' }}>
            <div className={`card-header gis-hdr gis-hdr-${mapTheme}`}>
              <div style={{ position: 'relative', zIndex: 2, minWidth: 0 }}>
                <div className="card-title gis-hdr-title">
                  <Compass size={17} />
                  <span>Live North Eastern Region GIS Map</span>
                  <span className="gis-hdr-mode-chip">
                    {MAP_THEMES.find((t) => t.id === mapTheme)?.label}
                  </span>
                </div>
                <div className="card-sub gis-hdr-sub">
                  Drag to pan · Click +/- to zoom · Click any hub to set Origin/Destination · Click any corridor to inspect risk factors
                </div>
              </div>
              <div className="gis-hdr-controls">
                <div className="gis-hdr-themes" role="group" aria-label="Switch map theme">
                  {MAP_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`gis-hdr-theme-btn ${mapTheme === t.id ? 'is-active' : ''}`}
                      onClick={() => setMapTheme(t.id)}
                      title={`Switch to ${t.label}`}
                    >
                      <span className="gis-hdr-dot" style={{ background: t.id === 'night' ? '#38bdf8' : t.dot }} />
                      {t.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
                <span className="gis-hdr-live">
                  <i /> <Navigation size={11} /> Live Graph
                </span>
              </div>
            </div>
            <NerMap
              network={network}
              highlightedRoute={result?.primary}
              alternativeRoutes={result?.alternatives || []}
              selectedOrigin={from}
              selectedDestination={to}
              onSelectNode={handleMapNodeClick}
              mapTheme={mapTheme}
              height={545}
            />
          </div>

          {result?.primary?.segments?.length > 0 && (() => {
            const allSegs = result.primary.segments;
            const visibleSegs = allSegs.filter((s) => segFilter === 'all' || s.risk.level === segFilter);
            const activeSeg = allSegs[activeSegIdx] || allSegs[0];
            const cumKm = allSegs.slice(0, activeSegIdx + 1).reduce((a, b) => a + b.distanceKm, 0);
            const pctTrip = Math.round((cumKm / Math.max(1, result.primary.totalDistanceKm)) * 100);
            return (
              <div className="mr-card">
                <div className="mr-head" style={{ background: 'linear-gradient(125deg, #1e1b4b 0%, #3730a3 55%, #0e7490 100%)' }}>
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 800 }}>Step-by-Step Corridor Segments &amp; Risk Telemetry</div>
                    <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                      Click any leg or hit <strong style={{ color: '#67e8f9' }}>Play Trip</strong> to simulate real-time progress across {allSegs.length} segments
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ background: playingTrip ? '#f59e0b' : '#2dd4bf', color: '#041222', fontWeight: 800, border: 'none', borderRadius: 999 }}
                      onClick={() => {
                        if (playingTrip) {
                          setPlayingTrip(false);
                        } else {
                          if (activeSegIdx >= allSegs.length - 1) setActiveSegIdx(0);
                          setPlayingTrip(true);
                        }
                      }}
                    >
                      {playingTrip ? <Pause size={12} /> : <Play size={12} />}
                      {playingTrip ? 'Pause Trip' : 'Play Trip'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ background: '#ffffff', color: '#1e1b4b', fontWeight: 700, borderRadius: 999 }}
                      onClick={exportSegmentsCsv}
                    >
                      <Download size={12} /> Export CSV
                    </button>
                  </div>
                </div>

                {/* Live Active Segment Telemetry Inspector */}
                {activeSeg && (
                  <div className="mr-seg-inspector">
                    <div>
                      <div style={{ fontSize: 10, color: '#67e8f9', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                        ACTIVE LEG {activeSegIdx + 1}/{allSegs.length} · {activeSeg.highway} · {activeSeg.terrain.toUpperCase()}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 800, marginTop: 2 }}>
                        {activeSeg.fromName} → {activeSeg.toName}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 flex-wrap text-xs">
                      <div><span style={{ color: '#94a3b8' }}>Progress</span><div style={{ fontWeight: 800, color: '#5eead4' }}>{cumKm} / {result.primary.totalDistanceKm} km ({pctTrip}%)</div></div>
                      <div><span style={{ color: '#94a3b8' }}>Landslide</span><div style={{ fontWeight: 800, color: activeSeg.risk.landslideRisk >= 70 ? '#fb7185' : '#fde047' }}>{activeSeg.risk.landslideRisk}/100</div></div>
                      <div><span style={{ color: '#94a3b8' }}>Flood</span><div style={{ fontWeight: 800, color: activeSeg.risk.floodRisk >= 70 ? '#fb7185' : '#7dd3fc' }}>{activeSeg.risk.floodRisk}/100</div></div>
                      <div><span style={{ color: '#94a3b8' }}>ETA</span><div style={{ fontWeight: 800 }}>{fmtHrs(activeSeg.aiMinutes)}</div></div>
                    </div>
                  </div>
                )}

                {/* Filter Pills */}
                <div className="flex justify-between items-center flex-wrap gap-2" style={{ padding: '10px 16px', borderBottom: '1px solid #e2e8f0' }}>
                  <div className="flex gap-1 flex-wrap">
                    {[
                      ['all', `All (${allSegs.length})`],
                      ['high', `High (${allSegs.filter((s) => s.risk.level === 'high').length})`],
                      ['moderate', `Moderate (${allSegs.filter((s) => s.risk.level === 'moderate').length})`],
                      ['low', `Low (${allSegs.filter((s) => s.risk.level === 'low').length})`],
                    ].map(([k, lbl]) => (
                      <button key={k} type="button" className={`lab-chip ${segFilter === k ? 'active' : ''}`} onClick={() => setSegFilter(k)}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <div className="text-xs muted">Click row to inspect leg telemetry</div>
                </div>

                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Highway</th>
                        <th>Segment</th>
                        <th>Terrain</th>
                        <th>Dist</th>
                        <th>AI ETA</th>
                        <th>Landslide</th>
                        <th>Flood</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleSegs.map((s) => {
                        const realIdx = allSegs.findIndex((x) => x.edgeId === s.edgeId);
                        const isSel = realIdx === activeSegIdx;
                        const lsCol = s.risk.landslideRisk >= 70 ? '#dc2626' : s.risk.landslideRisk >= 45 ? '#f59e0b' : '#16a34a';
                        const flCol = s.risk.floodRisk >= 70 ? '#dc2626' : s.risk.floodRisk >= 45 ? '#f59e0b' : '#0284c7';
                        return (
                          <tr key={s.edgeId} className={`mr-seg-row ${isSel ? 'active' : ''}`} onClick={() => setActiveSegIdx(realIdx)}>
                            <td className="mono text-xs muted">{realIdx + 1}</td>
                            <td><strong className="mono">{s.highway}</strong></td>
                            <td><strong>{s.fromName}</strong> → {s.toName}</td>
                            <td style={{ textTransform: 'capitalize' }}>{s.terrain}</td>
                            <td>{s.distanceKm} km</td>
                            <td>{fmtHrs(s.aiMinutes)}</td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <strong>{s.risk.landslideRisk}</strong>
                              <span className="mr-risk-bar"><span style={{ width: `${s.risk.landslideRisk}%`, background: lsCol }} /></span>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <strong>{s.risk.floodRisk}</strong>
                              <span className="mr-risk-bar"><span style={{ width: `${s.risk.floodRisk}%`, background: flCol }} /></span>
                            </td>
                            <td>
                              <span className={`badge ${s.risk.level === 'high' ? 'badge-red' : s.risk.level === 'moderate' ? 'badge-amber' : 'badge-green'}`}>
                                {s.risk.level}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {!visibleSegs.length && (
                        <tr><td colSpan="9" className="muted" style={{ textAlign: 'center', padding: 18 }}>No segments match this risk filter.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
