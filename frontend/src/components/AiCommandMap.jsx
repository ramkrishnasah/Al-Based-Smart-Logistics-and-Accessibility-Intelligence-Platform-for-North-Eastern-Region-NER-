import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CloudRain,
  Cpu,
  Crosshair,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';

const MIN_LAT = 21.75;
const MAX_LAT = 29.45;
const MIN_LNG = 87.85;
const MAX_LNG = 97.60;
const VW = 960;
const VH = 560;

function project(lat, lng) {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * VW;
  const y = VH - ((lat - MIN_LAT) / (MAX_LAT - MIN_LAT)) * VH;
  return [x, y];
}

export default function AiCommandMap({
  network,
  overview,
  shipments = [],
  vehicles = [],
  rainLevel = 1,
  weatherLayer = 'rainfall',
  riskType = 'composite',
  emergencyMode = false,
  clickedState = 'Assam',
  onSelectState,
  highlightedRoute = null,
  onSimulateTick,
  simulating = false,
}) {
  const [zoom, setZoom] = useState(1.12);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [vehSearch, setVehSearch] = useState('');
  const [selectedVehId, setSelectedVehId] = useState(null);
  const [inspected, setInspected] = useState(null);
  const [showLabels, setShowLabels] = useState(true);
  const mapBoxRef = useRef(null);

  // Non-passive native wheel listener so scroll-zoom never emits console warnings
  useEffect(() => {
    const el = mapBoxRef.current;
    if (!el) return undefined;
    const handleWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.14 : -0.14;
      setZoom((z) => Math.max(0.85, Math.min(2.8, +(z + delta).toFixed(2))));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const nodeMap = useMemo(() => {
    const m = {};
    (network?.nodes || []).forEach((n) => {
      const [x, y] = project(n.lat, n.lng);
      m[n.id] = { ...n, x, y };
    });
    return m;
  }, [network]);

  const activeEdgeSet = useMemo(() => {
    const s = new Set();
    highlightedRoute?.segments?.forEach((seg) => s.add(seg.edgeId));
    return s;
  }, [highlightedRoute]);

  const filteredVehicles = useMemo(() => {
    const q = vehSearch.trim().toLowerCase();
    return vehicles.filter(
      (v) =>
        !q ||
        v.id.toLowerCase().includes(q) ||
        (v.regNo || '').toLowerCase().includes(q) ||
        (v.driverName || '').toLowerCase().includes(q) ||
        (v.status || '').toLowerCase().includes(q)
    );
  }, [vehicles, vehSearch]);

  const statusCounts = useMemo(() => {
    const inTransit = shipments.filter((s) => s.status === 'in_transit').length;
    const delayed = shipments.filter((s) => s.status === 'delayed').length;
    const delivered = shipments.filter((s) => s.status === 'delivered').length;
    const pending = shipments.filter((s) => s.status === 'pending').length;
    const total = Math.max(shipments.length, 1);
    return { inTransit, delayed, delivered, pending, total: shipments.length, denom: total };
  }, [shipments]);

  const kpis = overview?.kpis || {};
  const totalKm = useMemo(() => (network?.edges || []).reduce((s, e) => s + (e.distanceKm || 0), 0), [network]);
  const activeStateInfo = (overview?.stateSummary || []).find((s) => s.state === clickedState);
  const totalRoads = Math.max(1, kpis.totalRoads || (network?.edges || []).length || 35);
  const blockedRoads = kpis.blockedRoads ?? (network?.edges || []).filter((e) => e.status === 'blocked').length;
  const pctClear = Math.max(0, Math.min(100, Math.round(((totalRoads - blockedRoads) / totalRoads) * 100)));
  const effPct = Math.max(0, Math.min(100, Math.round(pctClear * 0.6 + (kpis.avgAccessScore || 66) * 0.4)));

  // Proportional stacked donut segments
  const R = 32;
  const C = 2 * Math.PI * R;
  const segs = [
    { key: 'inTransit', val: statusCounts.inTransit, color: '#38bdf8' },
    { key: 'delivered', val: statusCounts.delivered, color: '#22c55e' },
    { key: 'delayed', val: statusCounts.delayed, color: '#f59e0b' },
    { key: 'pending', val: statusCounts.pending, color: '#818cf8' },
  ];
  let accOffset = 0;
  const donutArcs = segs.map((seg) => {
    const len = (seg.val / statusCounts.denom) * C;
    const arc = { ...seg, dasharray: `${len} ${C}`, dashoffset: -accOffset };
    accOffset += len;
    return arc;
  });

  // Gauge arc for Fleet Efficiency
  const GR = 31;
  const GC = 2 * Math.PI * GR;
  const gaugeOffset = GC * (1 - effPct / 100);

  // Sparkline points derived smoothly from live state summaries
  const sparkData = useMemo(() => {
    const list = overview?.stateSummary || [];
    if (!list.length) return [32, 48, 44, 62, 58, 76, 84, 79];
    return list.map((s) => Math.max(18, Math.min(96, Math.round(s.avgAccessibility * 0.8 + s.shipments * 4))));
  }, [overview]);
  const sparkPts = sparkData
    .map((v, i) => {
      const x = (i / Math.max(1, sparkData.length - 1)) * 204 + 6;
      const y = 64 - (v / 100) * 50;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const sparkArea = `6,64 ${sparkPts} 210,64`;

  function onMouseDown(e) {
    if (e.target.closest('[data-hd-interactive]')) return;
    setDrag({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  }
  function onMouseMove(e) {
    if (!drag) return;
    setPan({ x: e.clientX - drag.x, y: e.clientY - drag.y });
  }
  function onMouseUp() { setDrag(null); }
  function resetView() { setZoom(1.12); setPan({ x: 0, y: 0 }); }

  function focusVehicle(v) {
    setSelectedVehId(v.id);
    setInspected({ kind: 'vehicle', title: v.regNo, v });
    const [vx, vy] = project(v.lat, v.lng);
    const nextZoom = Math.max(zoom, 1.45);
    setZoom(nextZoom);
    setPan({ x: (VW / 2 - vx) * nextZoom * 0.65, y: (VH / 2 - vy) * nextZoom * 0.65 });
  }

  function edgeScore(edge) {
    if (!edge.risk) return 20;
    if (riskType === 'landslide') return edge.risk.landslideRisk ?? edge.risk.compositeRisk;
    if (riskType === 'flood') return edge.risk.floodRisk ?? edge.risk.compositeRisk;
    return edge.risk.compositeRisk;
  }

  function edgeColor(edge, isRoute) {
    if (isRoute) return emergencyMode ? '#fb7185' : '#2dd4bf';
    if (edge.status === 'blocked') return '#ef4444';
    const sc = edgeScore(edge);
    if (sc >= 70) return '#f97316';
    if (sc >= 45) return '#fbbf24';
    return '#38bdf8';
  }

  return (
    <div
      className={`ai-cmd-shell ${fullscreen ? 'is-fullscreen' : ''}`}
      style={{
        borderColor: emergencyMode ? 'rgba(248, 113, 113, 0.6)' : undefined,
      }}
    >
      {/* Top HUD Bar */}
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div style={{ fontSize: 15.5, fontWeight: 800, letterSpacing: '0.04em' }}>
            LOGISTICS COMMAND CENTER
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 10px',
              borderRadius: 999,
              background: emergencyMode ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.16)',
              border: `1px solid ${emergencyMode ? 'rgba(248, 113, 113, 0.6)' : 'rgba(74, 222, 128, 0.5)'}`,
              color: emergencyMode ? '#fca5a5' : '#86efac',
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: '0.06em',
            }}
          >
            <span className="ai-cmd-live-dot" style={{ background: emergencyMode ? '#ef4444' : '#22c55e' }} />
            {emergencyMode ? 'EMERGENCY' : 'LIVE'}
          </span>
        </div>

        {/* AI Optimization Status Banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: '6px 14px',
            borderRadius: 12,
            background: 'rgba(6, 20, 42, 0.92)',
            border: '1px solid rgba(56, 189, 248, 0.50)',
            fontSize: 11.5,
            boxShadow: '0 4px 16px rgba(2, 6, 23, 0.35)',
          }}
        >
          <div style={{ width: 24, height: 24, borderRadius: 7, background: 'rgba(14,165,233,0.32)', display: 'grid', placeItems: 'center', color: '#7dd3fc' }}>
            <Cpu size={14} />
          </div>
          <div>
            <div style={{ fontWeight: 800, color: '#7dd3fc', fontSize: 11, letterSpacing: '0.04em' }}>AI OPTIMIZATION ACTIVE</div>
            <div style={{ fontSize: 10.5, color: '#e2e8f0' }}>
              Layer: <strong style={{ color: '#ffffff' }}>{weatherLayer}</strong> · Risk: <strong style={{ color: '#ffffff' }}>{riskType}</strong> · Zoom <strong className="mono" style={{ color: '#5eead4' }}>{Math.round(zoom * 100)}%</strong>
            </div>
          </div>
        </div>

        {/* Weather + Simulate GPS + Fullscreen */}
        <div className="flex items-center gap-2 flex-wrap">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 11px',
              borderRadius: 10,
              background: 'rgba(6, 20, 42, 0.92)',
              border: '1px solid rgba(148,163,184,0.32)',
              fontSize: 12,
            }}
          >
            <CloudRain size={14} color="#38bdf8" />
            <strong>{Math.round(28 - rainLevel * 5)}°C</strong>
            <span style={{ color: '#94a3b8' }}>Rain {Math.round(rainLevel * 100)}%</span>
          </div>

          {onSimulateTick && (
            <button
              type="button"
              onClick={onSimulateTick}
              disabled={simulating}
              title="Move active GPS vehicles along NER corridors"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 11px',
                borderRadius: 10,
                border: '1px solid rgba(45, 212, 191, 0.45)',
                background: 'rgba(20, 184, 166, 0.18)',
                color: '#99f6e4',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: simulating ? 'wait' : 'pointer',
              }}
            >
              <RefreshCw size={13} className={simulating ? 'spin' : undefined} />
              {simulating ? 'Moving…' : 'Simulate GPS'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            title={fullscreen ? 'Exit Fullscreen HD' : 'Expand Fullscreen HD'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 12px',
              borderRadius: 10,
              border: '1px solid rgba(56, 189, 248, 0.5)',
              background: fullscreen ? 'rgba(56, 189, 248, 0.28)' : 'rgba(14, 165, 233, 0.20)',
              color: '#e0f2fe',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {fullscreen ? 'Exit HD' : 'HD Fullscreen'}
          </button>
        </div>
      </div>

      {/* Main 3-Column Command Center Grid */}
      <div className="ai-cmd-grid">
        {/* LEFT COLUMN: Real-Time Overview + Delivery Status Donut + AI Insights */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="ai-cmd-panel">
            <div style={{ fontSize: 11, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.06em', marginBottom: 2 }}>
              REAL-TIME OVERVIEW
            </div>
            <div style={{ fontSize: 10.5, color: '#94a3b8', marginBottom: 9 }}>
              Live North East India corridor telemetry
            </div>
            <div className="grid grid-2" style={{ gap: 7 }}>
              <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(56,189,248,0.14)', borderRadius: 9, padding: '8px 9px' }}>
                <div style={{ fontSize: 9.5, color: '#94a3b8', textTransform: 'uppercase' }}>Deliveries</div>
                <strong style={{ fontSize: 17, color: '#f8fafc' }}>{statusCounts.total}</strong>
                <div style={{ fontSize: 9.5, color: '#4ade80' }}>+live feed</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(56,189,248,0.14)', borderRadius: 9, padding: '8px 9px' }}>
                <div style={{ fontSize: 9.5, color: '#94a3b8', textTransform: 'uppercase' }}>Open Roads</div>
                <strong style={{ fontSize: 17, color: '#4ade80' }}>{pctClear}%</strong>
                <div style={{ fontSize: 9.5, color: '#94a3b8' }}>{blockedRoads} blocked</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(56,189,248,0.14)', borderRadius: 9, padding: '8px 9px' }}>
                <div style={{ fontSize: 9.5, color: '#94a3b8', textTransform: 'uppercase' }}>Fleet</div>
                <strong style={{ fontSize: 17, color: '#38bdf8' }}>{vehicles.length || kpis.activeVehicles || 0}</strong>
                <div style={{ fontSize: 9.5, color: '#7dd3fc' }}>{vehicles.filter((v) => v.status === 'in_transit').length} moving</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(56,189,248,0.14)', borderRadius: 9, padding: '8px 9px' }}>
                <div style={{ fontSize: 9.5, color: '#94a3b8', textTransform: 'uppercase' }}>Network</div>
                <strong style={{ fontSize: 15, color: '#fbbf24' }}>{totalKm.toLocaleString()}</strong>
                <div style={{ fontSize: 9.5, color: '#94a3b8' }}>km mapped</div>
              </div>
            </div>
          </div>

          <div className="ai-cmd-panel">
            <div style={{ fontSize: 11, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.06em', marginBottom: 8 }}>
              DELIVERY STATUS
            </div>
            <div className="flex items-center gap-3">
              <svg width="82" height="82" viewBox="0 0 82 82" style={{ flexShrink: 0 }}>
                <circle cx="41" cy="41" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
                {donutArcs.map((arc) => (
                  <circle
                    key={arc.key}
                    cx="41"
                    cy="41"
                    r={R}
                    fill="none"
                    stroke={arc.color}
                    strokeWidth="9"
                    strokeDasharray={arc.dasharray}
                    strokeDashoffset={arc.dashoffset}
                    transform="rotate(-90 41 41)"
                  />
                ))}
                <text x="41" y="40" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="800">
                  {statusCounts.total}
                </text>
                <text x="41" y="52" textAnchor="middle" fill="#94a3b8" fontSize="8">
                  Total
                </text>
              </svg>
              <div style={{ display: 'grid', gap: 4, flex: 1, fontSize: 11 }}>
                <div className="flex justify-between"><span style={{ color: '#38bdf8' }}>● Transit</span><strong>{statusCounts.inTransit}</strong></div>
                <div className="flex justify-between"><span style={{ color: '#4ade80' }}>● Done</span><strong>{statusCounts.delivered}</strong></div>
                <div className="flex justify-between"><span style={{ color: '#fbbf24' }}>● Delay</span><strong>{statusCounts.delayed}</strong></div>
                <div className="flex justify-between"><span style={{ color: '#a5b4fc' }}>● Queue</span><strong>{statusCounts.pending}</strong></div>
              </div>
            </div>
          </div>

          <div className="ai-cmd-panel" style={{ marginTop: 'auto' }}>
            <div className="flex items-center gap-1" style={{ fontSize: 11, fontWeight: 800, color: '#5eead4', letterSpacing: '0.06em', marginBottom: 6 }}>
              <Sparkles size={12} /> AI INSIGHTS
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', lineHeight: 1.45 }}>
              {highlightedRoute ? (
                <>
                  Active optimal path: <strong style={{ color: '#5eead4' }}>{highlightedRoute.totalDistanceKm} km</strong> · ETA{' '}
                  <strong>~{(highlightedRoute.totalAiMinutes / 60).toFixed(1)}h</strong> · Risk <strong>{highlightedRoute.avgRisk}/100</strong>.
                </>
              ) : (
                <>
                  Evaluating <strong>{totalRoads} corridors</strong> across 8 NER states with detours around <strong>{blockedRoads} blocked</strong> links.
                </>
              )}
            </div>
            <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 6, lineHeight: 1.35 }}>
              Probabilistic AI risk indicators — verify closures via field reports.
            </div>
            <Link
              to="/map"
              className="btn btn-sm"
              style={{
                marginTop: 9,
                width: '100%',
                background: 'linear-gradient(90deg, #0ea5e9, #14b8a6)',
                color: '#041222',
                fontWeight: 800,
                border: 'none',
              }}
            >
              Open Route Studio <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* CENTER: HD Crisp Working Vector GIS Map */}
        <div
          ref={mapBoxRef}
          style={{
            position: 'relative',
            borderRadius: 16,
            border: '1px solid rgba(56, 189, 248, 0.34)',
            background:
              'radial-gradient(circle at 48% 45%, rgba(14, 165, 233, 0.20) 0%, rgba(7, 22, 46, 0.96) 52%, #030916 100%)',
            minHeight: fullscreen ? 540 : 470,
            overflow: 'hidden',
            cursor: drag ? 'grabbing' : 'grab',
            userSelect: 'none',
            boxShadow: 'inset 0 0 60px rgba(2, 132, 199, 0.16)',
          }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          {/* Map Top-Left Active Corridor Chip */}
          <div
            data-hd-interactive="true"
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              zIndex: 5,
              display: 'flex',
              gap: 6,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <button
              type="button"
              onClick={() => setShowLabels((s) => !s)}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                border: '1px solid rgba(56, 189, 248, 0.42)',
                background: showLabels ? 'rgba(14, 165, 233, 0.25)' : 'rgba(6, 17, 34, 0.85)',
                color: '#e0f2fe',
                fontSize: 10.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {showLabels ? 'Labels: ON' : 'Labels: OFF'}
            </button>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                background: 'rgba(6, 17, 34, 0.82)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                color: '#94a3b8',
                fontSize: 10.5,
              }}
            >
              Scroll / Drag to zoom &amp; pan
            </span>
          </div>

          {/* Map Zoom Controls */}
          <div data-hd-interactive="true" style={{ position: 'absolute', top: 10, right: 10, display: 'flex', flexDirection: 'column', gap: 5, zIndex: 5 }}>
            <button type="button" title="Zoom In" onClick={() => setZoom((z) => Math.min(2.8, +(z + 0.22).toFixed(2)))} style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(10,24,46,0.92)', border: '1px solid rgba(56,189,248,0.45)', color: '#e0f2fe', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><Plus size={14} /></button>
            <button type="button" title="Zoom Out" onClick={() => setZoom((z) => Math.max(0.85, +(z - 0.22).toFixed(2)))} style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(10,24,46,0.92)', border: '1px solid rgba(56,189,248,0.45)', color: '#e0f2fe', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><Minus size={14} /></button>
            <button type="button" title="Reset View" onClick={resetView} style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(10,24,46,0.92)', border: '1px solid rgba(56,189,248,0.45)', color: '#e0f2fe', cursor: 'pointer', display: 'grid', placeItems: 'center' }}><Crosshair size={14} /></button>
          </div>

          <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet" style={{ width: '100%', height: '100%', display: 'block' }}>
            <defs>
              <filter id="hdCyanGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <radialGradient id="aiCoreHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
                <stop offset="55%" stopColor="#0284c7" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
              </radialGradient>
              <pattern id="hdMicroGrid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(56,189,248,0.06)" strokeWidth="0.8" />
              </pattern>
            </defs>

            {/* Background Tech Grid */}
            <rect width={VW} height={VH} fill="url(#hdMicroGrid)" />

            <g transform={`translate(${VW / 2 + pan.x}, ${VH / 2 + pan.y}) scale(${zoom}) translate(${-VW / 2}, ${-VH / 2})`}>
              {/* Concentric Radar Rings centered around Guwahati */}
              {nodeMap.GHY && (
                <g style={{ pointerEvents: 'none' }}>
                  <circle cx={nodeMap.GHY.x} cy={nodeMap.GHY.y} r="185" fill="url(#aiCoreHalo)" />
                  {[110, 210, 320].map((r) => (
                    <circle key={r} cx={nodeMap.GHY.x} cy={nodeMap.GHY.y} r={r} fill="none" stroke="#38bdf8" strokeOpacity="0.11" strokeDasharray="4 8" />
                  ))}
                </g>
              )}

              {/* Subtle Lat/Lng Coordinate Lines */}
              {[22, 24, 26, 28].map((lat) => {
                const [, y] = project(lat, MIN_LNG);
                return <line key={lat} x1={0} y1={y} x2={VW} y2={y} stroke="#38bdf8" strokeOpacity="0.09" strokeDasharray="3 7" />;
              })}
              {[89, 91, 93, 95, 97].map((lng) => {
                const [x] = project(MIN_LAT, lng);
                return <line key={lng} x1={x} y1={0} x2={x} y2={VH} stroke="#38bdf8" strokeOpacity="0.09" strokeDasharray="3 7" />;
              })}

              {/* Rainfall / Flood Atmospheric Halo when Weather Active */}
              {rainLevel >= 1.1 && (network?.edges || []).map((edge) => {
                const a = nodeMap[edge.from];
                const b = nodeMap[edge.to];
                if (!a || !b) return null;
                const show = weatherLayer === 'flood' ? (edge.risk?.floodRisk || 0) >= 58 : (edge.risk?.landslideRisk || 0) >= 58;
                if (!show) return null;
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                return (
                  <circle
                    key={`wx-${edge.id}`}
                    cx={mx}
                    cy={my}
                    r={18 + rainLevel * 10}
                    fill={weatherLayer === 'flood' ? '#0ea5e9' : '#f97316'}
                    fillOpacity={Math.min(0.24, (rainLevel - 0.6) * 0.16)}
                    style={{ pointerEvents: 'none' }}
                  />
                );
              })}

              {/* 8 Interactive Glowing States */}
              {(network?.statePolygons || []).map((st) => {
                const pts = st.coords.map(([la, ln]) => project(la, ln).join(',')).join(' ');
                const cx = st.coords.reduce((s, c) => s + project(c[0], c[1])[0], 0) / st.coords.length;
                const cy = st.coords.reduce((s, c) => s + project(c[0], c[1])[1], 0) / st.coords.length;
                const isSel = clickedState === st.name;
                return (
                  <g
                    key={st.name}
                    data-hd-interactive="true"
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      onSelectState && onSelectState(st.name);
                      const info = (overview?.stateSummary || []).find((x) => x.state === st.name);
                      setInspected({ kind: 'state', title: st.name, info });
                    }}
                  >
                    <polygon
                      points={pts}
                      fill={isSel ? 'rgba(14, 165, 233, 0.28)' : 'rgba(10, 32, 62, 0.68)'}
                      stroke={isSel ? '#7dd3fc' : 'rgba(56, 189, 248, 0.48)'}
                      strokeWidth={isSel ? 2.4 : 1.15}
                      filter={isSel ? 'url(#hdCyanGlow)' : undefined}
                    />
                    {showLabels && (
                      <text
                        x={cx}
                        y={cy}
                        textAnchor="middle"
                        fontSize={st.name.length > 10 ? 9.5 : 11}
                        fontWeight="800"
                        fill={isSel ? '#e0f2fe' : 'rgba(186, 230, 253, 0.45)'}
                        style={{ letterSpacing: '0.09em', textTransform: 'uppercase', pointerEvents: 'none' }}
                      >
                        {st.name}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Rivers (Subtle Luminous Blue) */}
              {(network?.rivers || []).map((riv) => {
                const d = riv.coords
                  .map(([la, ln], i) => {
                    const [x, y] = project(la, ln);
                    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ');
                return <path key={riv.name} d={d} fill="none" stroke="#0ea5e9" strokeOpacity="0.28" strokeWidth="2.5" strokeLinecap="round" style={{ pointerEvents: 'none' }} />;
              })}

              {/* Dual-Glow Highway Network */}
              {(network?.edges || []).map((edge) => {
                const a = nodeMap[edge.from];
                const b = nodeMap[edge.to];
                if (!a || !b) return null;
                const isRoute = activeEdgeSet.has(edge.id);
                const stroke = edgeColor(edge, isRoute);
                return (
                  <g
                    key={edge.id}
                    data-hd-interactive="true"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setInspected({ kind: 'road', title: edge.highway, edge, from: a.name, to: b.name })}
                  >
                    {/* Wide hit area */}
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="14" />
                    {/* Outer luminous neon halo */}
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={stroke}
                      strokeWidth={isRoute ? 9 : edge.status === 'blocked' ? 6.5 : 4.6}
                      strokeOpacity={isRoute ? 0.34 : 0.16}
                      strokeLinecap="round"
                    />
                    {/* Razor-sharp inner highway core */}
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={stroke}
                      strokeWidth={isRoute ? 4.2 : edge.status === 'blocked' ? 2.8 : 1.9}
                      strokeOpacity={isRoute ? 1 : 0.92}
                      strokeDasharray={edge.status === 'blocked' ? '6 4' : isRoute ? '9 5' : undefined}
                      className={isRoute ? 'route-flow' : undefined}
                      filter={isRoute || edge.status === 'blocked' ? 'url(#hdCyanGlow)' : undefined}
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

              {/* Central AI Hub Beacon (Guwahati) — Clickable */}
              {nodeMap.GHY && (
                <g
                  data-hd-interactive="true"
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    onSelectState && onSelectState('Assam');
                    setInspected({ kind: 'hub', title: `${nodeMap.GHY.name} (AI Hub)`, hub: nodeMap.GHY });
                  }}
                >
                  <circle cx={nodeMap.GHY.x} cy={nodeMap.GHY.y} r="19" fill="#0ea5e9" fillOpacity="0.25" className="pulse-ring" />
                  <rect x={nodeMap.GHY.x - 14} y={nodeMap.GHY.y - 14} width="28" height="28" rx="7" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.9" filter="url(#hdCyanGlow)" />
                  <text x={nodeMap.GHY.x} y={nodeMap.GHY.y + 4.5} textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="900">AI</text>
                </g>
              )}

              {/* Hub / City Nodes */}
              {(network?.nodes || []).map((n) => {
                const p = nodeMap[n.id];
                if (!p || n.id === 'GHY') return null;
                const isBig = n.type === 'capital' || n.type === 'major_hub';
                return (
                  <g
                    key={n.id}
                    data-hd-interactive="true"
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      onSelectState && onSelectState(n.state);
                      setInspected({ kind: 'hub', title: n.name, hub: n });
                    }}
                  >
                    <circle cx={p.x} cy={p.y} r={isBig ? 7.5 : 4.8} fill="#38bdf8" fillOpacity="0.22" />
                    <circle cx={p.x} cy={p.y} r={isBig ? 4.8 : 3.2} fill="#bae6fd" stroke="#061224" strokeWidth="1.4" />
                    {showLabels && (
                      <text
                        x={p.x}
                        y={p.y - 8}
                        textAnchor="middle"
                        fontSize={isBig ? '10' : '8.8'}
                        fontWeight="700"
                        fill="#e0f2fe"
                        style={{ paintOrder: 'stroke', stroke: '#040b18', strokeWidth: 3.2 }}
                      >
                        {n.name}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Warehouse Markers */}
              {(network?.warehouses || []).map((w) => {
                if (w.lat == null || w.lng == null) return null;
                const [x, y] = project(w.lat, w.lng);
                return (
                  <g
                    key={w.id}
                    data-hd-interactive="true"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setInspected({ kind: 'warehouse', title: w.name, w })}
                  >
                    <rect x={x + 6} y={y - 5} width="10" height="10" rx="2" fill="#8b5cf6" stroke="#f5f3ff" strokeWidth="1.2" />
                  </g>
                );
              })}

              {/* Live Working GPS Vehicles */}
              {vehicles.filter((v) => v.status !== 'available').map((v) => {
                const [x, y] = project(v.lat, v.lng);
                const isSel = selectedVehId === v.id;
                return (
                  <g
                    key={v.id}
                    data-hd-interactive="true"
                    style={{ cursor: 'pointer' }}
                    onClick={() => focusVehicle(v)}
                  >
                    {isSel && <circle cx={x} cy={y} r="15" fill="#f59e0b" fillOpacity="0.32" className="pulse-ring" />}
                    <rect
                      x={x - 9}
                      y={y - 9}
                      width="18"
                      height="18"
                      rx="5"
                      fill={isSel ? '#f59e0b' : '#22c55e'}
                      stroke="#ffffff"
                      strokeWidth="1.7"
                      filter="url(#hdCyanGlow)"
                    />
                    <text x={x} y={y + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#041222">T</text>
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Non-overlapping Bottom Bar: Inspector Chip + Color Legend */}
          <div
            style={{
              position: 'absolute',
              left: 10,
              right: 10,
              bottom: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: 8,
              flexWrap: 'wrap',
              pointerEvents: 'none',
              zIndex: 5,
            }}
          >
            <div
              data-hd-interactive="true"
              style={{
                pointerEvents: 'auto',
                background: 'rgba(4, 14, 30, 0.94)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                borderRadius: 10,
                padding: '7px 11px',
                fontSize: 11,
                maxWidth: 'min(340px, 100%)',
              }}
            >
              {inspected ? (
                <div>
                  <div className="flex justify-between items-center gap-3">
                    <strong style={{ color: '#7dd3fc' }}>{inspected.title}</strong>
                    <button type="button" onClick={() => setInspected(null)} style={{ border: 'none', background: 'transparent', color: '#94a3b8', cursor: 'pointer', padding: 0 }}><X size={13} /></button>
                  </div>
                  {inspected.kind === 'state' && inspected.info && (
                    <div style={{ color: '#e2e8f0', marginTop: 2 }}>
                      Access <strong>{inspected.info.avgAccessibility}/100</strong> · Risk <strong>{inspected.info.avgRisk}</strong> · {inspected.info.blockedRoads} blocked · {inspected.info.shipments} shipments
                    </div>
                  )}
                  {inspected.kind === 'road' && (
                    <div style={{ color: '#e2e8f0', marginTop: 2 }}>
                      {inspected.from} ↔ {inspected.to} · <strong>{inspected.edge.status}</strong> · {riskType} risk <strong>{edgeScore(inspected.edge)}/100</strong>
                    </div>
                  )}
                  {inspected.kind === 'hub' && (
                    <div style={{ color: '#e2e8f0', marginTop: 2 }}>
                      {inspected.hub.state} · Access <strong>{inspected.hub.accessibilityScore}/100</strong> · {inspected.hub.terrain}
                    </div>
                  )}
                  {inspected.kind === 'warehouse' && (
                    <div style={{ color: '#e2e8f0', marginTop: 2 }}>
                      {inspected.w.state} Depot · {inspected.w.itemCount} SKU lines stocked
                    </div>
                  )}
                  {inspected.kind === 'vehicle' && (
                    <div style={{ color: '#e2e8f0', marginTop: 2 }}>
                      {inspected.v.driverName} · <strong>{inspected.v.speedKmh} km/h</strong> · Fuel {inspected.v.fuelPct}%
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ color: '#cbd5e1' }}>
                  <Navigation size={11} color="#38bdf8" style={{ verticalAlign: '-1px', marginRight: 5 }} />
                  <strong style={{ color: '#7dd3fc' }}>{clickedState}</strong>
                  {activeStateInfo
                    ? ` · Access ${activeStateInfo.avgAccessibility}/100 · Risk ${activeStateInfo.avgRisk}`
                    : ' · Click any state, road, hub or truck'}
                </div>
              )}
            </div>

            <div
              style={{
                pointerEvents: 'auto',
                display: 'flex',
                gap: 8,
                flexWrap: 'wrap',
                background: 'rgba(4, 14, 30, 0.92)',
                border: '1px solid rgba(56, 189, 248, 0.30)',
                borderRadius: 999,
                padding: '4px 10px',
                fontSize: 10,
                color: '#cbd5e1',
              }}
            >
              <span><span style={{ color: '#38bdf8' }}>━</span> Clear</span>
              <span><span style={{ color: '#fbbf24' }}>━</span> Mod</span>
              <span><span style={{ color: '#f97316' }}>━</span> High</span>
              <span><span style={{ color: '#ef4444' }}>┄</span> Blocked</span>
              <span><span style={{ color: '#8b5cf6' }}>■</span> Depot</span>
              <span><span style={{ color: '#22c55e' }}>■</span> Truck</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Vehicle Tracking + Performance Metrics + Fleet Efficiency */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="ai-cmd-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div className="flex justify-between items-center" style={{ marginBottom: 7 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.06em' }}>VEHICLE TRACKING</span>
              <span style={{ fontSize: 10.5, color: '#94a3b8' }}>{filteredVehicles.length} units</span>
            </div>
            <div style={{ position: 'relative', marginBottom: 8 }}>
              <Search size={12} color="#94a3b8" style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                value={vehSearch}
                onChange={(e) => setVehSearch(e.target.value)}
                placeholder="Search vehicle ID / driver"
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(56,189,248,0.24)',
                  borderRadius: 8,
                  padding: '5px 8px 5px 27px',
                  fontSize: 11.5,
                  color: '#f8fafc',
                  outline: 'none',
                }}
              />
            </div>
            <div className="ai-cmd-scroll" style={{ display: 'grid', gap: 6, maxHeight: fullscreen ? 290 : 196, overflowY: 'auto', paddingRight: 2 }}>
              {filteredVehicles.map((v) => {
                const isSel = selectedVehId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => focusVehicle(v)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 8px',
                      borderRadius: 9,
                      border: `1px solid ${isSel ? '#f59e0b' : 'rgba(56,189,248,0.14)'}`,
                      background: isSel ? 'rgba(245, 158, 11, 0.16)' : 'rgba(255,255,255,0.04)',
                      color: '#f8fafc',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ width: 25, height: 25, borderRadius: 7, background: isSel ? '#d97706' : '#0284c7', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <Truck size={12} />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="mono" style={{ fontSize: 10.8, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.regNo}</div>
                      <div style={{ fontSize: 9.8, color: '#94a3b8' }}>{v.status.replace('_', ' ')} · {v.driverName?.split(' ')[0] || 'Crew'}</div>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: 10.2, whiteSpace: 'nowrap' }}>
                      <strong style={{ color: v.speedKmh > 0 ? '#4ade80' : '#fbbf24' }}>{v.speedKmh}</strong>
                      <div style={{ fontSize: 8.8, color: '#94a3b8' }}>km/h</div>
                    </div>
                  </button>
                );
              })}
              {!filteredVehicles.length && (
                <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', padding: 14 }}>No matching vehicles</div>
              )}
            </div>
          </div>

          {/* Performance Metrics Sparkline */}
          <div className="ai-cmd-panel">
            <div className="flex justify-between items-center" style={{ marginBottom: 4 }}>
              <span className="flex items-center gap-1" style={{ fontSize: 10.5, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.06em' }}>
                <Activity size={12} /> PERFORMANCE METRICS
              </span>
              <span style={{ fontSize: 9.5, color: '#94a3b8' }}>8 States</span>
            </div>
            <svg viewBox="0 0 216 70" style={{ width: '100%', height: 66, display: 'block' }}>
              <defs>
                <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[18, 36, 54].map((y) => (
                <line key={y} x1="6" y1={y} x2="210" y2={y} stroke="rgba(148,163,184,0.14)" strokeDasharray="3 4" />
              ))}
              <polygon points={sparkArea} fill="url(#sparkFill)" />
              <polyline points={sparkPts} fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* Fleet Efficiency Circular Gauge */}
          <div className="ai-cmd-panel">
            <div style={{ fontSize: 10.5, fontWeight: 800, color: '#7dd3fc', letterSpacing: '0.06em', marginBottom: 6 }}>
              FLEET EFFICIENCY
            </div>
            <div className="flex items-center gap-3">
              <svg width="78" height="78" viewBox="0 0 78 78" style={{ flexShrink: 0 }}>
                <defs>
                  <linearGradient id="effGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2dd4bf" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>
                <circle cx="39" cy="39" r={GR} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="7" />
                <circle
                  cx="39"
                  cy="39"
                  r={GR}
                  fill="none"
                  stroke="url(#effGrad)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={GC}
                  strokeDashoffset={gaugeOffset}
                  transform="rotate(-90 39 39)"
                />
                <text x="39" y="38" textAnchor="middle" fill="#5eead4" fontSize="15.5" fontWeight="800">
                  {effPct}%
                </text>
                <text x="39" y="49" textAnchor="middle" fill="#94a3b8" fontSize="8">
                  {effPct >= 75 ? 'Optimal' : 'Good'}
                </text>
              </svg>
              <div style={{ fontSize: 11, color: '#cbd5e1', display: 'grid', gap: 3 }}>
                <div>Open Links: <strong style={{ color: '#4ade80' }}>{pctClear}%</strong></div>
                <div>Avg Access: <strong style={{ color: '#38bdf8' }}>{kpis.avgAccessScore || 66}/100</strong></div>
                <div>Alerts: <strong style={{ color: '#f87171' }}>{blockedRoads} blocked</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
