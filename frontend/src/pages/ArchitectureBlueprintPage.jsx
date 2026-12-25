import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  Layers,
  Map as MapIcon,
  Server,
  Sparkles,
  Zap,
} from 'lucide-react';
import { api } from '../services/api';

const MODULES_14 = [
  { id: '01', name: 'Authentication & Authorization', desc: 'Login, registration, RBAC, session & recovery', route: '/login', color: '#4f46e5', bg: '#e0e7ff' },
  { id: '02', name: 'Regional GIS Intelligence', desc: 'Interactive 8-state map, hubs, roads & layers', route: '/map', color: '#0284c7', bg: '#e0f2fe' },
  { id: '03', name: 'Smart Route Optimization', desc: 'A*/Dijkstra shortest, fastest, cost & safe routing', route: '/map', color: '#0f766e', bg: '#ccfbf1' },
  { id: '04', name: 'Logistics & Shipments', desc: 'Creation, allocation, live tracking & POD', route: '/shipments', color: '#ea580c', bg: '#ffedd5' },
  { id: '05', name: 'Fleet & Vehicle Management', desc: 'Registration, docs, GPS & maintenance', route: '/shipments', color: '#d97706', bg: '#fef3c7' },
  { id: '06', name: 'Warehouse & Inventory', desc: 'Capacity, zones, stock ledger & suitability AI', route: '/warehouse', color: '#7c3aed', bg: '#ede9fe' },
  { id: '07', name: 'Accessibility Intelligence', desc: 'Scores, underserved areas & coverage gaps', route: '/accessibility', color: '#059669', bg: '#dcfce7' },
  { id: '08', name: 'AI Prediction & Analytics', desc: 'Risk scoring, ETA, demand & anomaly detection', route: '/risk-ai', color: '#dc2626', bg: '#fee2e2' },
  { id: '09', name: 'Disaster & Emergency Logistics', desc: 'Incidents, safe detours & priority supplies', route: '/emergencies', color: '#e11d48', bg: '#ffe4e6' },
  { id: '10', name: 'Infrastructure Monitoring', desc: 'Projects, bridges, roads & bottlenecks', route: '/gov', color: '#2563eb', bg: '#dbeafe' },
  { id: '11', name: 'Notification & Alert Center', desc: 'Real-time advisories & system announcements', route: '/dashboard', color: '#0891b2', bg: '#cffafe' },
  { id: '12', name: 'Reports & Documentation', desc: 'CSV, GeoJSON & printable PDF exports', route: '/gov', color: '#475569', bg: '#f1f5f9' },
  { id: '13', name: 'Feedback & Complaints', desc: 'Citizen road reports, verification & tracking', route: '/reports', color: '#ca8a04', bg: '#fef9c3' },
  { id: '14', name: 'System Administration', desc: 'Users, org approvals, AI thresholds & audit', route: '/admin', color: '#6366f1', bg: '#e0e7ff' },
];

const ARCH_LAYERS = [
  { id: 'fe', name: 'Presentation Layer (React 18 + Vite)', color: '#0ea5e9', icon: Layers, tech: 'React Router, CSS Variables, SVG GIS Engine, Responsive Bento UI', role: 'Role-specific dashboards, interactive maps, slide-down auth & live charts' },
  { id: 'api', name: 'Application API (Node.js + Express)', color: '#10b981', icon: Server, tech: 'REST API, JWT Auth, RBAC Guards, Optional Guest Mode, Exports', role: 'Unified gateway serving 14 modules, approvals, advisories & CSV/GeoJSON' },
  { id: 'ai', name: 'AI & Routing Engine', color: '#f97316', icon: Cpu, tech: 'A* & Dijkstra, Multi-factor Risk Scoring, ETA, Anomaly & What-If', role: 'Computes optimal routes, landslide/flood risk, hub suitability & chatbot replies' },
  { id: 'gis', name: 'Geospatial / GIS Layer', color: '#8b5cf6', icon: MapIcon, tech: 'WGS84 Coordinates, GeoJSON, State Polygons, Rivers & 35 Highways', role: 'Powers Leaflet/MapLibre-compatible vector rendering & distance math' },
  { id: 'db', name: 'Data Layer (MongoDB / Persistent Store)', color: '#ec4899', icon: Database, tech: 'Schema-ready JSON Store (drop-in MongoDB/PostGIS target)', role: 'Persists users, orgs, shipments, fleet, warehouses, advisories & audit trails' },
];

const USE_CASES = [
  { id: 'UC-01', title: 'User Authentication', actor: 'All Registered Users', out: 'JWT session & role-specific dashboard' },
  { id: 'UC-02', title: 'Shipment Creation & Tracking', actor: 'Logistics Operator', out: 'Shipment ID, route & live milestone tracking' },
  { id: 'UC-03', title: 'AI-Based Route Optimization', actor: 'Logistics Operator / Driver', out: 'Ranked optimal & alternative routes' },
  { id: 'UC-04', title: 'Regional Accessibility Analysis', actor: 'Gov Admin / Analyst', out: 'District accessibility scores & reports' },
  { id: 'UC-05', title: 'Emergency Logistics Management', actor: 'Emergency Officer', out: 'Safe corridors, depot match & dispatch plan' },
  { id: 'UC-06', title: 'Warehouse Management', actor: 'Warehouse Manager', out: 'Live storage capacity, SKUs & ledger' },
  { id: 'UC-07', title: 'Infrastructure Gap Detection', actor: 'Infrastructure Planner', out: 'Underserved hub & gap prioritization report' },
  { id: 'UC-08', title: 'Citizen Complaint Submission', actor: 'Citizen / Public User', out: 'Road complaint report & status tracking' },
  { id: 'UC-09', title: 'Logistics Demand Forecasting', actor: 'Data Analyst', out: '7-day category demand forecast curves' },
  { id: 'UC-10', title: 'Government Performance Monitoring', actor: 'Central / State Admin', out: 'State & district comparison reports' },
  { id: 'UC-11', title: 'Road Condition Reporting', actor: 'Driver / Citizen / District Officer', out: 'Verified blockage alert updating live routes' },
  { id: 'UC-12', title: 'Logistics Hub Suitability Analysis', actor: 'Planner / Analyst', out: 'Ranked potential new warehouse locations' },
];

export default function ArchitectureBlueprintPage() {
  const [nodes, setNodes] = useState([]);
  const [whatIfNode, setWhatIfNode] = useState('TAW');
  const [whatIf, setWhatIf] = useState(null);
  const [suitability, setSuitability] = useState([]);
  const [activeLayer, setActiveLayer] = useState('ai');
  const [openUc, setOpenUc] = useState('UC-01');
  const [weights, setWeights] = useState({ d: 20, t: 25, c: 15, a: 20, r: 20 });

  useEffect(() => {
    api.getGisNetwork(1).then((g) => setNodes(g.nodes || [])).catch(() => {});
    api.getHubSuitability().then((r) => setSuitability(r.ranked || [])).catch(() => {});
  }, []);

  useEffect(() => {
    api.getWhatIf(whatIfNode).then(setWhatIf).catch(() => {});
  }, [whatIfNode]);

  const totalW = weights.d + weights.t + weights.c + weights.a + weights.r;
  const activeLayerObj = ARCH_LAYERS.find((l) => l.id === activeLayer) || ARCH_LAYERS[0];

  return (
    <div className="grid" style={{ gap: 20 }}>
      {/* Colorful Web-Dev Gradient Hero */}
      <div
        className="card card-pad"
        style={{
          background: 'linear-gradient(125deg, #1e1b4b 0%, #4338ca 42%, #0f766e 82%, #ea580c 100%)',
          color: '#ffffff',
          border: 'none',
          padding: '24px 26px',
        }}
      >
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div style={{ maxWidth: 740 }}>
            <div className="flex items-center gap-2 text-xs" style={{ color: '#a5f3fc', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              <Sparkles size={14} /> Role 9 Analyst Studio · Section 4–8 Architecture
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 800, marginTop: 6, letterSpacing: '-0.025em' }}>
              MERN + AI + GIS Architecture & What-If Simulator
            </h2>
            <p style={{ color: '#e0e7ff', fontSize: 13.5, marginTop: 6 }}>
              Explore all 14 application modules, test interactive route-scoring weights, simulate new logistics hubs with
              live <strong>What-If Analysis</strong>, inspect the 5-layer system stack, and browse SRS use cases UC-01–UC-12.
            </p>
          </div>
          <div className="flex gap-2">
            <div className="hero-stat" style={{ minWidth: 86, textAlign: 'center' }}><strong>14</strong><span>Modules</span></div>
            <div className="hero-stat" style={{ minWidth: 86, textAlign: 'center' }}><strong>12</strong><span>SRS UCs</span></div>
            <div className="hero-stat" style={{ minWidth: 86, textAlign: 'center' }}><strong>5</strong><span>Tech Layers</span></div>
          </div>
        </div>
      </div>

      {/* Special Feature: Interactive What-If Regional Hub Simulator */}
      <div className="card">
        <div className="card-header flex-wrap">
          <div>
            <div className="card-title"><Zap size={16} color="#ea580c" /> Special Feature — Interactive “What-If” Logistics Hub Simulator</div>
            <div className="card-sub">“What would happen to regional accessibility if a new logistics hub were built near a selected district?”</div>
          </div>
          <select className="select" style={{ width: 250 }} value={whatIfNode} onChange={(e) => setWhatIfNode(e.target.value)}>
            {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
          </select>
        </div>

        {whatIf && (
          <div className="card-pad grid" style={{ gap: 14 }}>
            <div className="grid grid-4">
              <div className="kpi-card" style={{ borderTop: '3px solid #dc2626' }}>
                <div className="kpi-label">Before Hub ({whatIf.target.name})</div>
                <div className="kpi-value">{whatIf.before.nodeScore}<span style={{ fontSize: 14, color: '#64748b' }}>/100</span></div>
                <div className="kpi-meta">Nearest depot: {whatIf.before.nearestDepotKm} km</div>
              </div>
              <div className="kpi-card" style={{ borderTop: '3px solid #16a34a' }}>
                <div className="kpi-label">After New Hub</div>
                <div className="kpi-value" style={{ color: '#16a34a' }}>{whatIf.after.nodeScore}<span style={{ fontSize: 14, color: '#64748b' }}>/100</span></div>
                <div className="kpi-meta">+{whatIf.delta.scoreGain} pts · Depot ~{whatIf.after.nearestDepotKm} km</div>
              </div>
              <div className="kpi-card" style={{ borderTop: '3px solid #4f46e5' }}>
                <div className="kpi-label">Travel-Time Saved</div>
                <div className="kpi-value" style={{ color: '#4f46e5' }}>{whatIf.delta.travelHoursSaved}h</div>
                <div className="kpi-meta">Per emergency supply trip</div>
              </div>
              <div className="kpi-card" style={{ borderTop: '3px solid #ea580c' }}>
                <div className="kpi-label">Regional Avg Impact</div>
                <div className="kpi-value">{whatIf.before.regionalAvg} → {whatIf.after.regionalAvg}</div>
                <div className="kpi-meta">~{whatIf.delta.populationServed.toLocaleString()} served</div>
              </div>
            </div>

            {whatIf.impactedNeighbors?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <strong className="text-xs muted" style={{ alignSelf: 'center' }}>Impacted Neighbors:</strong>
                {whatIf.impactedNeighbors.map((nb) => (
                  <span key={nb.name} className="badge badge-teal" style={{ textTransform: 'none', fontSize: 12 }}>
                    {nb.name}: {nb.before} → {nb.after}/100
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive 5-Layer MERN + AI + GIS Architecture */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><Layers size={16} color="#4f46e5" /> 8. Interactive MERN + AI + GIS System Architecture</div>
            <div className="card-sub">Click any layer below to inspect its stack & responsibilities</div>
          </div>
        </div>
        <div className="card-pad grid" style={{ gap: 12 }}>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
            {ARCH_LAYERS.map((layer) => {
              const Icon = layer.icon;
              const active = activeLayer === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setActiveLayer(layer.id)}
                  style={{
                    textAlign: 'left',
                    padding: 14,
                    borderRadius: 14,
                    border: `2px solid ${active ? layer.color : '#e2e8f0'}`,
                    background: active ? `${layer.color}12` : '#ffffff',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ width: 34, height: 34, borderRadius: 9, background: layer.color, color: '#fff', display: 'grid', placeItems: 'center', marginBottom: 8 }}>
                    <Icon size={17} />
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{layer.name}</div>
                </button>
              );
            })}
          </div>
          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              borderRight: '1px solid #e2e8f0',
              borderBottom: '1px solid #e2e8f0',
              borderLeft: `4px solid ${activeLayerObj.color}`,
            }}
          >
            <strong style={{ fontSize: 14, color: activeLayerObj.color }}>{activeLayerObj.name}</strong>
            <div className="text-sm" style={{ marginTop: 4 }}><strong>Tech Stack:</strong> {activeLayerObj.tech}</div>
            <div className="text-sm muted" style={{ marginTop: 2 }}><strong>Role:</strong> {activeLayerObj.role}</div>
          </div>
        </div>
      </div>

      {/* Live AI Route Scoring Weight Sandbox + Hub Suitability Ranking */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><Cpu size={16} color="#0f766e" /> AI Route Scoring Model Sandbox</div>
              <div className="card-sub mono">S = w_d·D + w_t·T + w_c·C + w_a·A + w_r·R (Total weight: {totalW}%)</div>
            </div>
          </div>
          <div className="card-pad grid" style={{ gap: 10 }}>
            {[
              ['d', 'Distance Weight (w_d)', '#0284c7'],
              ['t', 'Travel-Time Weight (w_t)', '#4f46e5'],
              ['c', 'Transport Cost Weight (w_c)', '#ea580c'],
              ['a', 'Accessibility Penalty (w_a)', '#059669'],
              ['r', 'Risk Penalty (w_r)', '#dc2626'],
            ].map(([k, label, col]) => (
              <div key={k}>
                <div className="flex justify-between text-xs" style={{ marginBottom: 3 }}>
                  <strong>{label}</strong>
                  <span className="mono">{weights[k]}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="50"
                  value={weights[k]}
                  onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) })}
                  style={{ width: '100%', accentColor: col }}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><Sparkles size={16} color="#7c3aed" /> AI Warehouse Location Suitability (Top 6)</div>
              <div className="card-sub">Multi-criteria score: distance gap, access gap, population & connectivity</div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Location</th><th>State</th><th>Gap (km)</th><th>Score</th><th>Status</th></tr></thead>
              <tbody>
                {suitability.slice(0, 6).map((h) => (
                  <tr key={h.nodeId}>
                    <td><strong>{h.name}</strong></td>
                    <td className="text-xs muted">{h.state}</td>
                    <td>{h.nearestDepotKm} km</td>
                    <td><strong>{h.suitabilityScore}/100</strong></td>
                    <td><span className={`badge ${h.suitabilityScore >= 60 ? 'badge-purple' : 'badge-amber'}`}>{h.recommendation}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* All 14 Application Modules */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">4. All 14 Functional Application Modules</div>
            <div className="card-sub">Every module is interactive and linked straight into the live platform</div>
          </div>
        </div>
        <div className="card-pad grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {MODULES_14.map((m) => (
            <Link
              key={m.id}
              to={m.route}
              style={{
                padding: 14,
                borderRadius: 14,
                background: m.bg,
                border: `1px solid ${m.color}30`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 8,
                color: '#0f172a',
              }}
            >
              <div>
                <span className="mono text-xs" style={{ fontWeight: 800, color: m.color }}>MODULE {m.id}</span>
                <div style={{ fontSize: 14.5, fontWeight: 800, marginTop: 2 }}>{m.name}</div>
                <div className="text-xs" style={{ color: '#334155', marginTop: 3 }}>{m.desc}</div>
              </div>
              <span className="text-xs" style={{ fontWeight: 700, color: m.color, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                Open <ArrowRight size={12} />
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* 12 SRS Use Cases Accordion */}
      <div className="card">
        <div className="card-header"><div className="card-title">7. Complete SRS Use Cases (UC-01 – UC-12)</div></div>
        <div className="card-pad grid" style={{ gap: 8 }}>
          {USE_CASES.map((uc) => {
            const open = openUc === uc.id;
            return (
              <div key={uc.id} style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setOpenUc(open ? '' : uc.id)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    background: open ? '#eef2ff' : '#fff',
                    border: 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span><strong className="mono" style={{ color: '#4f46e5', marginRight: 8 }}>{uc.id}</strong><strong>{uc.title}</strong></span>
                  {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
                {open && (
                  <div style={{ padding: '10px 14px', fontSize: 13, background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                    <strong>Actor:</strong> {uc.actor} &nbsp;·&nbsp; <strong>Output:</strong> {uc.out}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
