import React, { useMemo, useRef, useState } from 'react';
import { Crosshair, Minus, Plus, X } from 'lucide-react';

// Bounding box covering Sikkim -> Arunachal Pradesh -> Tripura/Mizoram
const MIN_LAT = 21.75;
const MAX_LAT = 29.45;
const MIN_LNG = 87.85;
const MAX_LNG = 97.60;
const VIEW_W = 1000;
const VIEW_H = 620;

function project(lat, lng) {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * VIEW_W;
  const y = VIEW_H - ((lat - MIN_LAT) / (MAX_LAT - MIN_LAT)) * VIEW_H;
  return [x, y];
}

function edgeColor(edge) {
  const level = edge.risk?.level || edge.status;
  if (edge.status === 'blocked' || level === 'blocked') return '#dc2626';
  if (level === 'high' || edge.status === 'high_risk') return '#ea580c';
  if (level === 'moderate' || edge.status === 'moderate') return '#d97706';
  return '#16a34a';
}

export default function NerMap({
  network,
  highlightedRoute = null,
  alternativeRoutes = [],
  onSelectNode = null,
  selectedOrigin = null,
  selectedDestination = null,
  height = 520,
  compact = false,
  mapTheme = 'atlas', // atlas | night | topo
}) {
  const themeBg =
    mapTheme === 'night'
      ? 'linear-gradient(180deg, #071224 0%, #0d1f36 100%)'
      : mapTheme === 'topo'
      ? 'linear-gradient(180deg, #edf7f1 0%, #e1f2ea 100%)'
      : 'linear-gradient(180deg, #eff6ff 0%, #f0fdfa 100%)';
  const gridStroke = mapTheme === 'night' ? '#334155' : '#cbd5e1';
  const labelFill = mapTheme === 'night' ? '#f8fafc' : '#0f172a';
  const labelStroke = mapTheme === 'night' ? '#0b1526' : '#ffffff';
  const [layers, setLayers] = useState({
    states: true,
    rivers: true,
    highways: true,
    vehicles: true,
    facilities: !compact,
    warehouses: !compact,
    emergencies: true,
    riskRings: true,
  });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState(null);
  const [inspected, setInspected] = useState(null);
  const svgRef = useRef(null);

  const nodeMap = useMemo(() => {
    const m = {};
    (network?.nodes || []).forEach((n) => {
      const [x, y] = project(n.lat, n.lng);
      m[n.id] = { ...n, x, y };
    });
    return m;
  }, [network]);

  const activeEdgeKeys = useMemo(() => {
    const set = new Set();
    if (highlightedRoute?.segments) {
      highlightedRoute.segments.forEach((s) => set.add(s.edgeId));
    }
    return set;
  }, [highlightedRoute]);

  const altEdgeKeys = useMemo(() => {
    const set = new Set();
    alternativeRoutes.forEach((r) => {
      r?.segments?.forEach((s) => {
        if (!activeEdgeKeys.has(s.edgeId)) set.add(s.edgeId);
      });
    });
    return set;
  }, [alternativeRoutes, activeEdgeKeys]);

  function toggleLayer(key) {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleMouseDown(e) {
    if (e.target.closest('[data-interactive]')) return;
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  }
  function handleMouseMove(e) {
    if (!dragStart) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  }
  function handleMouseUp() {
    setDragStart(null);
  }
  function resetView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  if (!network) {
    return (
      <div className="ner-map-wrap" style={{ height, display: 'grid', placeItems: 'center', color: '#64748b' }}>
        Loading North Eastern Region GIS layers…
      </div>
    );
  }

  return (
    <div
      className="ner-map-wrap"
      style={{ height, cursor: dragStart ? 'grabbing' : 'grab', background: themeBg }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Layer Toggles */}
      <div className="ner-map-layers" data-interactive="true">
        {[
          ['states', 'States'],
          ['rivers', 'Rivers'],
          ['highways', 'Highways'],
          ['vehicles', 'Live GPS'],
          ['riskRings', 'Risk Zones'],
          ['warehouses', 'Warehouses'],
          ['facilities', 'Hospitals'],
          ['emergencies', 'Emergencies'],
        ].map(([k, label]) => (
          <button
            key={k}
            className={`layer-chip ${layers[k] ? 'active' : ''}`}
            onClick={() => toggleLayer(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Zoom Controls */}
      <div className="ner-map-controls" data-interactive="true">
        <button className="btn btn-outline btn-icon btn-sm" onClick={() => setZoom((z) => Math.min(2.8, +(z + 0.25).toFixed(2)))} title="Zoom in">
          <Plus size={15} />
        </button>
        <button className="btn btn-outline btn-icon btn-sm" onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.25).toFixed(2)))} title="Zoom out">
          <Minus size={15} />
        </button>
        <button className="btn btn-outline btn-icon btn-sm" onClick={resetView} title="Reset map view">
          <Crosshair size={15} />
        </button>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <g transform={`translate(${VIEW_W / 2 + pan.x}, ${VIEW_H / 2 + pan.y}) scale(${zoom}) translate(${-VIEW_W / 2}, ${-VIEW_H / 2})`}>
          {/* Graticule grid */}
          {[22, 24, 26, 28].map((lat) => {
            const [, y] = project(lat, MIN_LNG);
            return (
              <g key={`lat-${lat}`}>
                <line x1={0} y1={y} x2={VIEW_W} y2={y} stroke={gridStroke} strokeOpacity="0.4" strokeDasharray="4 6" />
                <text x={8} y={y - 4} fontSize="10" fill={mapTheme === 'night' ? '#94a3b8' : '#64748b'} opacity="0.8">{lat}°N</text>
              </g>
            );
          })}
          {[89, 91, 93, 95, 97].map((lng) => {
            const [x] = project(MIN_LAT, lng);
            return (
              <g key={`lng-${lng}`}>
                <line x1={x} y1={0} x2={x} y2={VIEW_H} stroke={gridStroke} strokeOpacity="0.4" strokeDasharray="4 6" />
                <text x={x + 4} y={VIEW_H - 8} fontSize="10" fill={mapTheme === 'night' ? '#94a3b8' : '#64748b'} opacity="0.8">{lng}°E</text>
              </g>
            );
          })}

          {/* State Polygons */}
          {layers.states &&
            network.statePolygons.map((st) => {
              const pts = st.coords.map(([la, ln]) => project(la, ln).join(',')).join(' ');
              const cx = st.coords.reduce((s, c) => s + project(c[0], c[1])[0], 0) / st.coords.length;
              const cy = st.coords.reduce((s, c) => s + project(c[0], c[1])[1], 0) / st.coords.length;
              return (
                <g key={st.name}>
                  <polygon
                    points={pts}
                    fill={mapTheme === 'night' ? '#162944' : st.color}
                    fillOpacity={mapTheme === 'night' ? 0.72 : 0.58}
                    stroke={mapTheme === 'night' ? '#38bdf8' : '#64748b'}
                    strokeWidth="1.2"
                    strokeOpacity={mapTheme === 'night' ? 0.35 : 0.45}
                  />
                  <text
                    x={cx}
                    y={cy}
                    textAnchor="middle"
                    fontSize={st.name.length > 10 ? 11 : 12.5}
                    fontWeight="800"
                    fill={mapTheme === 'night' ? '#7dd3fc' : '#334155'}
                    opacity={mapTheme === 'night' ? 0.42 : 0.48}
                    style={{ letterSpacing: '0.06em', textTransform: 'uppercase', pointerEvents: 'none' }}
                  >
                    {st.name}
                  </text>
                </g>
              );
            })}

          {/* Rivers */}
          {layers.rivers &&
            network.rivers.map((r) => {
              const d = r.coords
                .map(([la, ln], i) => {
                  const [x, y] = project(la, ln);
                  return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                })
                .join(' ');
              return (
                <path key={r.name} d={d} fill="none" stroke="#38bdf8" strokeWidth="3.2" strokeOpacity="0.5" strokeLinecap="round" strokeLinejoin="round">
                  <title>{r.name}</title>
                </path>
              );
            })}

          {/* Highway Edges */}
          {layers.highways &&
            network.edges.map((edge) => {
              const a = nodeMap[edge.from];
              const b = nodeMap[edge.to];
              if (!a || !b) return null;
              const isSelected = activeEdgeKeys.has(edge.id);
              const isAlt = altEdgeKeys.has(edge.id);
              const color = edgeColor(edge);
              const isBlocked = edge.status === 'blocked';
              const isHigh = edge.risk?.level === 'high';
              return (
                <g
                  key={edge.id}
                  data-interactive="true"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setInspected({ kind: 'edge', data: edge, fromName: a.name, toName: b.name })}
                >
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="14" />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={isAlt ? '#6366f1' : color}
                    strokeWidth={isSelected ? 5.5 : isAlt ? 3.5 : isBlocked ? 3.5 : 2.3}
                    strokeOpacity={highlightedRoute && !isSelected && !isAlt ? 0.32 : isBlocked ? 0.95 : 0.78}
                    strokeDasharray={isBlocked ? '7 4' : isHigh ? '5 4' : undefined}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

          {/* Active Optimized Route Flow Overlay */}
          {highlightedRoute?.segments?.map((seg) => {
            const a = nodeMap[seg.from];
            const b = nodeMap[seg.to];
            if (!a || !b) return null;
            return (
              <g key={`opt-${seg.edgeId}`} style={{ pointerEvents: 'none' }}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#0f766e" strokeWidth="7" strokeOpacity="0.28" strokeLinecap="round" />
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#0d9488" strokeWidth="4.2" strokeLinecap="round" />
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#ccfbf1" strokeWidth="2" strokeDasharray="8 6" className="route-flow" strokeLinecap="round" />
              </g>
            );
          })}

          {/* Risk Zone Halos */}
          {layers.riskRings &&
            network.edges
              .filter((e) => e.status === 'blocked' || e.risk?.level === 'high')
              .map((edge) => {
                const a = nodeMap[edge.from];
                const b = nodeMap[edge.to];
                if (!a || !b) return null;
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                return (
                  <g key={`risk-${edge.id}`} style={{ pointerEvents: 'none' }}>
                    <circle cx={mx} cy={my} r={edge.status === 'blocked' ? 14 : 10} fill={edge.status === 'blocked' ? '#ef4444' : '#f97316'} fillOpacity="0.18" />
                    <circle cx={mx} cy={my} r="4.5" fill={edge.status === 'blocked' ? '#dc2626' : '#ea580c'} stroke="#fff" strokeWidth="1.2" />
                  </g>
                );
              })}

          {/* Emergency Pulse Rings */}
          {layers.emergencies &&
            (network.emergencies || []).map((em) => {
              const n = nodeMap[em.nodeId];
              if (!n) return null;
              return (
                <g key={em.id} style={{ pointerEvents: 'none' }}>
                  <circle cx={n.x} cy={n.y} r="8" fill="none" stroke="#dc2626" strokeWidth="2.2" className="pulse-ring" />
                </g>
              );
            })}

          {/* Warehouses */}
          {layers.warehouses &&
            (network.warehouses || []).map((w) => {
              if (w.lat == null) return null;
              const [x, y] = project(w.lat, w.lng);
              return (
                <g
                  key={w.id}
                  data-interactive="true"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setInspected({ kind: 'warehouse', data: w })}
                >
                  <rect x={x + 6} y={y + 4} width="10" height="10" rx="2" fill="#7c3aed" stroke="#fff" strokeWidth="1.3">
                    <title>{w.name}</title>
                  </rect>
                </g>
              );
            })}

          {/* Essential Facilities */}
          {layers.facilities &&
            (network.facilities || []).map((f) => {
              const [x, y] = project(f.lat, f.lng);
              const col = f.type === 'hospital' ? '#ef4444' : f.type === 'shelter' ? '#0284c7' : '#65a30d';
              return (
                <g
                  key={f.id}
                  data-interactive="true"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setInspected({ kind: 'facility', data: f })}
                >
                  <circle cx={x - 10} cy={y - 7} r="4" fill={col} stroke="#fff" strokeWidth="1.1">
                    <title>{`${f.name} (${f.type})`}</title>
                  </circle>
                </g>
              );
            })}

          {/* City / District / Village Nodes */}
          {network.nodes.map((node) => {
            const p = nodeMap[node.id];
            const isOrigin = selectedOrigin === node.id;
            const isDest = selectedDestination === node.id;
            const inRoute = highlightedRoute?.path?.includes(node.id);
            const r = isOrigin || isDest ? 8.5 : node.type === 'major_hub' || node.type === 'gateway' ? 6.5 : node.type === 'capital' ? 5.8 : 4.5;
            const fill = isOrigin ? '#0f766e' : isDest ? '#0284c7' : node.accessibilityScore < 45 ? '#dc2626' : node.isRemote ? '#d97706' : '#0f172a';
            return (
              <g
                key={node.id}
                data-interactive="true"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  setInspected({ kind: 'node', data: node });
                  if (onSelectNode) onSelectNode(node);
                }}
              >
                {(isOrigin || isDest || inRoute) && (
                  <circle cx={p.x} cy={p.y} r={r + 4} fill={isDest ? '#0284c7' : '#0f766e'} fillOpacity="0.22" />
                )}
                <circle cx={p.x} cy={p.y} r={r} fill={fill} stroke="#ffffff" strokeWidth="1.8" />
                <text
                  x={p.x}
                  y={p.y - r - 4}
                  textAnchor="middle"
                  fontSize={node.type === 'major_hub' || node.type === 'capital' || isOrigin || isDest ? 10.5 : 9.2}
                  fontWeight={isOrigin || isDest || node.type === 'major_hub' ? 800 : 600}
                  fill={labelFill}
                  style={{ paintOrder: 'stroke', stroke: labelStroke, strokeWidth: 3 }}
                >
                  {node.name}
                </text>
              </g>
            );
          })}

          {/* Live GPS Vehicles */}
          {layers.vehicles &&
            (network.vehicles || [])
              .filter((v) => v.status !== 'available')
              .map((v) => {
                const [x, y] = project(v.lat, v.lng);
                const isAlert = v.deviationKm >= 4 || v.idleMins >= 40;
                return (
                  <g
                    key={v.id}
                    data-interactive="true"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setInspected({ kind: 'vehicle', data: v })}
                  >
                    {isAlert && <circle cx={x} cy={y} r="10" fill="#f59e0b" fillOpacity="0.32" />}
                    <rect x={x - 7} y={y - 7} width="14" height="14" rx="4" fill={isAlert ? '#d97706' : '#0284c7'} stroke="#fff" strokeWidth="1.6" />
                    <text x={x} y={y + 3.5} textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">
                      T
                    </text>
                  </g>
                );
              })}
        </g>
      </svg>

      {/* Legend */}
      <div className="ner-map-legend">
        <span className="legend-item"><span className="legend-line" style={{ background: '#16a34a' }} /> Clear</span>
        <span className="legend-item"><span className="legend-line" style={{ background: '#d97706' }} /> Moderate Risk</span>
        <span className="legend-item"><span className="legend-line" style={{ background: '#ea580c' }} /> High Risk</span>
        <span className="legend-item"><span className="legend-line" style={{ background: '#dc2626' }} /> Blocked</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: '#0284c7', borderRadius: 3 }} /> GPS Truck</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: '#7c3aed', borderRadius: 2 }} /> Warehouse</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: '#ef4444' }} /> Hospital</span>
      </div>

      {/* Inspector Card */}
      {inspected && (
        <div className="ner-map-inspector" data-interactive="true">
          <div className="flex justify-between items-center" style={{ marginBottom: 6 }}>
            <span className="badge badge-blue">{inspected.kind}</span>
            <button className="btn btn-ghost btn-sm" style={{ padding: 2 }} onClick={() => setInspected(null)}>
              <X size={14} />
            </button>
          </div>
          {inspected.kind === 'node' && (
            <>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{inspected.data.name}</div>
              <div className="muted text-xs" style={{ marginBottom: 6 }}>{inspected.data.state} · {inspected.data.terrain} ({inspected.data.elevation}m)</div>
              <div>Accessibility Score: <strong>{inspected.data.accessibilityScore}/100</strong> ({inspected.data.accessibilityTier})</div>
              <div>Population: <strong>{inspected.data.population.toLocaleString()}</strong></div>
              <div>Facilities: {inspected.data.hospitals} hospitals · {inspected.data.schools} schools · {inspected.data.markets} markets</div>
            </>
          )}
          {inspected.kind === 'edge' && (
            <>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{inspected.data.highway}</div>
              <div className="muted text-xs" style={{ marginBottom: 6 }}>{inspected.fromName} ↔ {inspected.toName}</div>
              <div>Status: <span className={`badge ${inspected.data.status === 'blocked' ? 'badge-red' : inspected.data.risk?.level === 'high' ? 'badge-amber' : 'badge-green'}`}>{inspected.data.status}</span></div>
              <div style={{ marginTop: 6 }}>Distance: <strong>{inspected.data.distanceKm} km</strong> · Slope: <strong>{inspected.data.slopeDeg}°</strong></div>
              <div>Rainfall: <strong>{inspected.data.risk?.rainfallMm ?? inspected.data.rainfallMm} mm</strong></div>
              <div>AI Risk: <strong>{inspected.data.risk?.compositeRisk}/100</strong> (Landslide {inspected.data.risk?.landslideRisk} · Flood {inspected.data.risk?.floodRisk})</div>
            </>
          )}
          {inspected.kind === 'vehicle' && (
            <>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{inspected.data.regNo} ({inspected.data.id})</div>
              <div className="muted text-xs" style={{ marginBottom: 6 }}>{inspected.data.driverName} · {inspected.data.type}</div>
              <div>Speed: <strong>{inspected.data.speedKmh} km/h</strong> · Fuel: <strong>{inspected.data.fuelPct}%</strong></div>
              <div>Shipment: <strong>{inspected.data.shipmentId || 'Idle'}</strong></div>
              <div className="mono text-xs muted" style={{ marginTop: 4 }}>{inspected.data.lat.toFixed(3)}°N, {inspected.data.lng.toFixed(3)}°E</div>
            </>
          )}
          {inspected.kind === 'facility' && (
            <>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{inspected.data.name}</div>
              <div className="muted text-xs">{inspected.data.type.toUpperCase()} · {inspected.data.state}</div>
              <div style={{ marginTop: 4 }}>Capacity: <strong>{inspected.data.capacity}</strong></div>
            </>
          )}
          {inspected.kind === 'warehouse' && (
            <>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{inspected.data.name}</div>
              <div className="muted text-xs">{inspected.data.state} · {inspected.data.itemCount} stocked SKUs</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
