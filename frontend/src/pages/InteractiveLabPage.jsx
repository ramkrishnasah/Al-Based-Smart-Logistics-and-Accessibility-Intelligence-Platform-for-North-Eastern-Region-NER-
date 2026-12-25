import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  Calendar,
  Check,
  CloudRain,
  Copy,
  Download,
  Flame,
  Fuel,
  Hospital,
  Image as ImageIcon,
  MapPin,
  Package,
  RotateCcw,
  Route,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BarChart } from '../components/Charts';
import AiCommandMap from '../components/AiCommandMap';

export default function InteractiveLabPage() {
  const { user, openAuthDrawer } = useAuth();
  const [network, setNetwork] = useState(null);
  const [overview, setOverview] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [simulating, setSimulating] = useState(false);
  const [accessList, setAccessList] = useState([]);
  const [risks, setRisks] = useState([]);

  // 1. Map click state
  const [clickedState, setClickedState] = useState('Assam');

  // 2. Route planner
  const [from, setFrom] = useState('GHY');
  const [to, setTo] = useState('SIL');
  const [routeMode, setRouteMode] = useState('balanced'); // safest | balanced | fastest | shortest
  const [routeRes, setRouteRes] = useState(null);

  // 3. Weather layer
  const [weatherLayer, setWeatherLayer] = useState('rainfall'); // rainfall | flood | both
  const [rainLevel, setRainLevel] = useState(1.2);

  // 4. Risk heatmap
  const [riskType, setRiskType] = useState('composite'); // composite | landslide | flood
  const [selectedRiskEdge, setSelectedRiskEdge] = useState(null);

  // 5. Village search
  const [villageQuery, setVillageQuery] = useState('Mangan');

  // 6. Report road issue w/ drag-drop image upload & ticket history
  const [issueLoc, setIssueLoc] = useState('SH-310 near Mangan KM 45');
  const [issueCat, setIssueCat] = useState('landslide'); // landslide | flood | bridge | pothole
  const [issueSev, setIssueSev] = useState('high'); // low | high | critical
  const [issueDesc, setIssueDesc] = useState('');
  const [issueImage, setIssueImage] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [issueMsg, setIssueMsg] = useState('');
  const [submittedTickets, setSubmittedTickets] = useState([]);

  // 7. Inline Multi-Turn AI Chatbot
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { role: 'bot', text: 'Namaste! Ask me about **blocked roads**, **low accessibility villages**, **hospitals**, or **safe routes** across NER.' },
  ]);
  const [chatBusy, setChatBusy] = useState(false);

  // 8. Delivery tracking
  const [trackId, setTrackId] = useState('SHP-101');
  const [tracked, setTracked] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  // 9. Emergency mode
  const [emergencyMode, setEmergencyMode] = useState(false);

  // 10. Analytics filters (State + Date range)
  const [anaState, setAnaState] = useState('All');
  const [dateRange, setDateRange] = useState('7d'); // 7d | 30d | 90d

  useEffect(() => {
    Promise.all([
      api.getGisNetwork(rainLevel),
      api.getOverview(rainLevel),
      api.getAccessibility('All'),
      api.getRiskReports(rainLevel),
      api.getShipments('?status=all'),
      api.getFleet(),
    ]).then(([net, ov, acc, rk, shp, flt]) => {
      setNetwork(net);
      setOverview(ov);
      setAccessList(acc.locations || []);
      setRisks(rk.reports || []);
      setShipments(shp.shipments || []);
      setVehicles(flt.vehicles || []);
    }).catch(console.error);
  }, [rainLevel]);

  async function handleSimulateTick() {
    if (!user) {
      openAuthDrawer('login');
      return;
    }
    setSimulating(true);
    try {
      await api.simulateFleetTick();
      const [flt, net, shp] = await Promise.all([
        api.getFleet(),
        api.getGisNetwork(rainLevel),
        api.getShipments('?status=all'),
      ]);
      setVehicles(flt.vehicles || []);
      setNetwork(net);
      setShipments(shp.shipments || []);
    } catch (e) {
      console.error(e);
    } finally {
      setSimulating(false);
    }
  }

  useEffect(() => {
    if (from && to && from !== to) {
      api.optimizeRoute({ from, to, mode: emergencyMode ? 'safest' : routeMode, rainfallMultiplier: rainLevel }).then(setRouteRes).catch(() => {});
    }
  }, [from, to, emergencyMode, routeMode, rainLevel]);

  useEffect(() => {
    handleTrack('SHP-101');
    askBot('Show blocked roads', true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleTrack(override) {
    const code = (override ?? trackId).trim();
    if (!code) return;
    if (override) setTrackId(override);
    try {
      const res = await api.trackShipment(code);
      setTracked(res.shipment);
    } catch {
      setTracked(null);
    }
  }

  function copyTrackingCode(code) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1600);
  }

  async function askBot(override, silentInit = false) {
    const q = (override ?? chatInput).trim();
    if (!q) return;
    if (!silentInit) {
      setChatMessages((prev) => [...prev, { role: 'user', text: q }]);
      setChatInput('');
    }
    setChatBusy(true);
    try {
      const res = await api.chat(q);
      setChatMessages((prev) => (silentInit ? [{ role: 'user', text: q }, { role: 'bot', text: res.reply }] : [...prev, { role: 'bot', text: res.reply }]));
    } catch (e) {
      setChatMessages((prev) => [...prev, { role: 'bot', text: e.message }]);
    } finally {
      setChatBusy(false);
    }
  }

  function loadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setIssueImage({ name: file.name, url: reader.result });
    reader.readAsDataURL(file);
  }

  function handleImageSelect(e) {
    loadImageFile(e.target.files?.[0]);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragOver(false);
    loadImageFile(e.dataTransfer?.files?.[0]);
  }

  async function submitIssue(e) {
    e.preventDefault();
    if (!issueDesc.trim()) return;
    if (!user) {
      setIssueMsg('Please sign in to save this report directly to MongoDB Atlas.');
      openAuthDrawer('login');
      return;
    }
    try {
      const res = await api.createReport({
        edgeId: 'E03',
        location: issueLoc,
        state: clickedState,
        type: issueCat,
        severity: issueSev,
        description: `${issueDesc}${issueImage ? ` [Photo attached: ${issueImage.name}]` : ''}`,
      });
      const saved = res.report || {};
      setIssueMsg(`Saved ${saved.id || 'report'} directly to MongoDB Atlas!`);
      setSubmittedTickets((prev) => [
        { id: saved.id || 'SAVED', loc: saved.location || issueLoc, cat: saved.type || issueCat, sev: saved.severity || issueSev, hasPhoto: Boolean(issueImage), status: 'In MongoDB' },
        ...prev.slice(0, 3),
      ]);
      setIssueDesc('');
      setIssueImage(null);
    } catch (error) {
      setIssueMsg(error.message || 'Could not save report right now.');
    }
  }

  const stateData = useMemo(() => {
    return (overview?.stateSummary || []).find((s) => s.state === clickedState) || null;
  }, [overview, clickedState]);

  const matchingVillages = useMemo(() => {
    const q = villageQuery.trim().toLowerCase();
    return accessList
      .filter((v) => !q || v.name.toLowerCase().includes(q) || v.state.toLowerCase().includes(q))
      .slice(0, 4);
  }, [accessList, villageQuery]);

  const dateMult = dateRange === '7d' ? 1 : dateRange === '30d' ? 3.8 : 10.5;
  const chartRows = useMemo(() => {
    const src = (overview?.stateSummary || []).filter((s) => anaState === 'All' || s.state === anaState);
    return src.map((s) => ({
      label: s.state.replace(' Pradesh', ''),
      value: Math.round((s.shipments * 12 + s.avgAccessibility * 0.6) * dateMult),
    }));
  }, [overview, anaState, dateMult]);

  const nodes = network?.nodes || [];

  return (
    <div
      className="grid"
      style={{
        gap: 18,
        padding: emergencyMode ? 14 : 0,
        borderRadius: 18,
        background: emergencyMode ? 'rgba(220, 38, 38, 0.06)' : 'transparent',
        border: emergencyMode ? '2px dashed #dc2626' : 'none',
        transition: 'all 0.25s ease',
      }}
    >
      {/* Header + 9. Emergency Mode Toggle */}
      <div
        className="card card-pad"
        style={{
          background: emergencyMode
            ? 'linear-gradient(125deg, #7f1d1d 0%, #dc2626 60%, #ea580c 100%)'
            : 'linear-gradient(125deg, #0b1426 0%, #1459b8 55%, #0f766e 100%)',
          color: '#fff',
          border: 'none',
          padding: '20px 24px',
        }}
      >
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div>
            <div className="text-xs" style={{ color: '#a5f3fc', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              <Sparkles size={13} style={{ verticalAlign: '-2px' }} /> All 10 Interactive Features — Click, Select, Filter & Test
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>
              {emergencyMode ? 'EMERGENCY PRIORITY MODE ACTIVE' : 'Interactive NER SmartLogistics Lab'}
            </h2>
            <p style={{ color: '#e2e8f0', fontSize: 13, marginTop: 3 }}>
              {emergencyMode
                ? 'Priority routing locked to Safest corridors, critical supplies elevated & alerts highlighted.'
                : 'Hands-on playground demonstrating every interactive capability in one unified view.'}
            </p>
          </div>
          <button
            type="button"
            className="btn"
            style={{
              background: emergencyMode ? '#ffffff' : '#dc2626',
              color: emergencyMode ? '#b91c1c' : '#ffffff',
              fontWeight: 800,
              padding: '11px 20px',
              borderRadius: 999,
            }}
            onClick={() => setEmergencyMode((m) => !m)}
          >
            <AlertTriangle size={16} />
            {emergencyMode ? 'Exit Emergency Mode' : 'Activate Emergency Mode'}
          </button>
        </div>
      </div>

      {/* 1. HD Full-Width Interactive NER AI Logistics Command Center Map */}
      <div className="card">
        <div className="card-header flex-wrap gap-2">
          <div>
            <div className="card-title">1. Interactive NER Map (Click a State)</div>
            <div className="card-sub">HD live vector GIS command center — click any state, road, hub, depot or truck · zoom &amp; pan enabled</div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {(overview?.stateSummary || []).map((st) => {
              const active = clickedState === st.state;
              return (
                <button
                  key={st.state}
                  type="button"
                  className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '4px 10px', fontSize: 11.5 }}
                  onClick={() => setClickedState(st.state)}
                >
                  {st.state}
                </button>
              );
            })}
          </div>
        </div>
        <div className="card-pad" style={{ padding: 14 }}>
          <AiCommandMap
            network={network}
            overview={overview}
            shipments={shipments}
            vehicles={vehicles}
            rainLevel={rainLevel}
            weatherLayer={weatherLayer}
            riskType={riskType}
            emergencyMode={emergencyMode}
            clickedState={clickedState}
            onSelectState={setClickedState}
            highlightedRoute={routeRes?.primary}
            onSimulateTick={handleSimulateTick}
            simulating={simulating}
          />

          {stateData && (
            <div className="grid grid-4" style={{ gap: 10, marginTop: 12 }}>
              <div style={{ padding: 10, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center' }}><div className="text-xs muted">Selected State</div><strong style={{ color: '#0f766e' }}>{clickedState}</strong></div>
              <div style={{ padding: 10, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center' }}><div className="text-xs muted">Accessibility Score</div><strong>{stateData.avgAccessibility}/100</strong></div>
              <div style={{ padding: 10, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center' }}><div className="text-xs muted">Composite Risk / Blocked</div><strong>{stateData.avgRisk} · {stateData.blockedRoads} blocked</strong></div>
              <div style={{ padding: 10, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center' }}><div className="text-xs muted">Active Shipments</div><strong>{stateData.shipments}</strong></div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Smart Route Planner + 3. Weather Layer + 4. Risk Heatmap */}
      <div className="grid grid-3" style={{ gap: 16, alignItems: 'stretch' }}>
        {/* 2. Route Planner */}
        <div className="lab-card">
          <div className="lab-head" style={{ background: 'linear-gradient(125deg, #0f766e 0%, #10b981 100%)' }}>
            <div className="lab-head-title">
              <span className="lab-head-ico"><Route size={15} /></span>
              2. Route Planner
            </div>
            <span className="lab-head-badge">{emergencyMode ? 'SAFE LOCK' : routeMode}</span>
          </div>
          <div className="lab-body">
            <div className="flex items-center gap-2">
              <select className="select" style={{ flex: 1 }} value={from} onChange={(e) => setFrom(e.target.value)}>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>
              <button
                type="button"
                title="Swap Origin & Destination"
                onClick={() => { setFrom(to); setTo(from); }}
                style={{ width: 34, height: 34, borderRadius: 10, border: '1px solid #99f6e4', background: '#f0fdfa', color: '#0f766e', display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0 }}
              >
                <ArrowLeftRight size={14} />
              </button>
              <select className="select" style={{ flex: 1 }} value={to} onChange={(e) => setTo(e.target.value)}>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>
            </div>

            <div className="flex gap-1 flex-wrap">
              {[['safest', 'Safest'], ['balanced', 'Balanced'], ['fastest', 'Fastest'], ['shortest', 'Shortest']].map(([k, lbl]) => (
                <button key={k} type="button" className={`lab-chip ${routeMode === k ? 'active' : ''}`} style={{ flex: 1, textAlign: 'center' }} onClick={() => setRouteMode(k)}>
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex gap-1 flex-wrap items-center">
              <span className="text-xs muted">Quick:</span>
              {[['GHY', 'SIL', 'GHY→SIL'], ['SLG', 'GTK', 'SLG→GTK'], ['TEZ', 'TAW', 'TEZ→TAW']].map(([a, b, lbl]) => (
                <button key={lbl} type="button" className="lab-chip" style={{ fontSize: 10.5, padding: '2px 8px' }} onClick={() => { setFrom(a); setTo(b); }}>
                  {lbl}
                </button>
              ))}
            </div>

            {routeRes?.primary ? (
              <div style={{ padding: 11, borderRadius: 12, background: emergencyMode ? '#fef2f2' : 'linear-gradient(145deg, #f0fdfa, #ecfdf5)', border: `1px solid ${emergencyMode ? '#fecaca' : '#99f6e4'}` }}>
                <div className="flex items-center flex-wrap gap-1" style={{ fontSize: 12, fontWeight: 800, color: emergencyMode ? '#b91c1c' : '#0f766e' }}>
                  {routeRes.primary.pathNames.map((nm, idx) => (
                    <React.Fragment key={nm + idx}>
                      <span style={{ background: '#ffffff', border: '1px solid currentColor', borderRadius: 999, padding: '1px 7px', fontSize: 11 }}>{nm}</span>
                      {idx < routeRes.primary.pathNames.length - 1 && <span>→</span>}
                    </React.Fragment>
                  ))}
                </div>
                <div className="flex justify-between flex-wrap gap-2 text-xs" style={{ marginTop: 8, color: '#334155' }}>
                  <span><strong>{routeRes.primary.totalDistanceKm} km</strong> · ~{(routeRes.primary.totalAiMinutes / 60).toFixed(1)}h</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Fuel size={12} color="#0f766e" /> ~{Math.round(routeRes.primary.totalDistanceKm / 4.2)}L · <strong>₹{Math.round((routeRes.primary.totalDistanceKm / 4.2) * 96).toLocaleString()}</strong>
                  </span>
                </div>
              </div>
            ) : (
              <div className="alert-banner text-xs">{routeRes?.alert || 'Choose two hubs'}</div>
            )}
          </div>
        </div>

        {/* 3. Weather Layer Toggle */}
        <div className="lab-card">
          <div className="lab-head" style={{ background: 'linear-gradient(125deg, #0369a1 0%, #06b6d4 100%)' }}>
            <div className="lab-head-title">
              <span className="lab-head-ico"><CloudRain size={15} /></span>
              3. Weather Layer Toggle
            </div>
            <span className="lab-head-badge">{rainLevel >= 1.5 ? 'EXTREME' : rainLevel >= 1.2 ? 'HEAVY' : rainLevel >= 0.9 ? 'MOD' : 'CLEAR'}</span>
          </div>
          <div className="lab-body">
            {(() => {
              const pct = Math.round(((rainLevel - 0.6) / 1.2) * 100);
              const alertCnt = risks.filter((r) => (weatherLayer === 'flood' ? r.floodRisk >= 60 : r.landslideRisk >= 60)).length;
              const gc = 2 * Math.PI * 26;
              return (
                <>
                  <div className="flex items-center gap-3" style={{ padding: 10, borderRadius: 12, background: 'linear-gradient(145deg, #f0f9ff, #ecfeff)', border: '1px solid #bae6fd' }}>
                    <svg width="64" height="64" viewBox="0 0 64 64" style={{ flexShrink: 0 }}>
                      <circle cx="32" cy="32" r="26" fill="none" stroke="#e0f2fe" strokeWidth="7" />
                      <circle
                        cx="32" cy="32" r="26" fill="none"
                        stroke={rainLevel >= 1.5 ? '#dc2626' : rainLevel >= 1.2 ? '#f59e0b' : '#0284c7'}
                        strokeWidth="7" strokeLinecap="round"
                        strokeDasharray={gc} strokeDashoffset={gc * (1 - pct / 100)}
                        transform="rotate(-90 32 32)"
                      />
                      <text x="32" y="36" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0c4a6e">{Math.round(rainLevel * 100)}%</text>
                    </svg>
                    <div style={{ fontSize: 12, color: '#0c4a6e' }}>
                      <div style={{ fontWeight: 800 }}>{alertCnt} Warning Corridors</div>
                      <div className="text-xs muted">Layer: <strong>{weatherLayer}</strong> synced live to map</div>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    {[['rainfall', 'Rainfall'], ['flood', 'Flood'], ['both', 'Both']].map(([k, lbl]) => (
                      <button key={k} type="button" className={`lab-chip ${weatherLayer === k ? 'active' : ''}`} style={{ flex: 1, textAlign: 'center' }} onClick={() => setWeatherLayer(k)}>{lbl}</button>
                    ))}
                  </div>

                  <input type="range" min="0.6" max="1.8" step="0.1" value={rainLevel} onChange={(e) => setRainLevel(parseFloat(e.target.value))} style={{ width: '100%', accentColor: '#0284c7' }} />

                  <div className="flex gap-1 flex-wrap">
                    {[[0.6, '☀ Dry 60%'], [1.0, '🌦 Normal 100%'], [1.7, '⛈ Cloudburst 170%']].map(([val, lbl]) => (
                      <button key={lbl} type="button" className={`lab-chip ${Math.abs(rainLevel - val) < 0.05 ? 'active' : ''}`} style={{ flex: 1, fontSize: 10.5, textAlign: 'center' }} onClick={() => setRainLevel(val)}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* 4. Risk Heatmap */}
        <div className="lab-card">
          <div className="lab-head" style={{ background: 'linear-gradient(125deg, #be123c 0%, #ea580c 100%)' }}>
            <div className="lab-head-title">
              <span className="lab-head-ico"><Flame size={15} /></span>
              4. Risk Heatmap
            </div>
            <select
              className="select"
              style={{ width: 112, padding: '3px 7px', fontSize: 11.5, background: 'rgba(255,255,255,0.94)', border: 'none', color: '#881337', fontWeight: 700 }}
              value={riskType}
              onChange={(e) => setRiskType(e.target.value)}
            >
              <option value="composite">Composite</option>
              <option value="landslide">Landslide</option>
              <option value="flood">Flood</option>
            </select>
          </div>
          <div className="lab-body">
            {(() => {
              const subset = risks.slice(0, 12);
              const scoreOf = (r) => (riskType === 'landslide' ? r.landslideRisk : riskType === 'flood' ? r.floodRisk : r.compositeRisk);
              const highC = subset.filter((r) => scoreOf(r) >= 70).length;
              const modC = subset.filter((r) => scoreOf(r) >= 45 && scoreOf(r) < 70).length;
              const lowC = subset.filter((r) => scoreOf(r) < 45).length;
              const tot = Math.max(1, subset.length);
              const activeRisk = risks.find((r) => r.edgeId === selectedRiskEdge) || subset[0];
              return (
                <>
                  {/* Stacked severity bar */}
                  <div>
                    <div style={{ display: 'flex', height: 8, borderRadius: 999, overflow: 'hidden', gap: 2 }}>
                      <div style={{ width: `${(highC / tot) * 100}%`, background: '#dc2626' }} />
                      <div style={{ width: `${(modC / tot) * 100}%`, background: '#f59e0b' }} />
                      <div style={{ width: `${(lowC / tot) * 100}%`, background: '#16a34a' }} />
                    </div>
                    <div className="flex justify-between text-xs muted" style={{ marginTop: 4 }}>
                      <span style={{ color: '#dc2626', fontWeight: 700 }}>High {highC}</span>
                      <span style={{ color: '#d97706', fontWeight: 700 }}>Mod {modC}</span>
                      <span style={{ color: '#16a34a', fontWeight: 700 }}>Low {lowC}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {subset.map((r) => {
                      const score = scoreOf(r);
                      const bg = score >= 70 ? '#dc2626' : score >= 45 ? '#f59e0b' : '#16a34a';
                      const sel = activeRisk?.edgeId === r.edgeId;
                      return (
                        <button
                          key={r.edgeId}
                          type="button"
                          onClick={() => setSelectedRiskEdge(r.edgeId)}
                          style={{
                            border: sel ? '2px solid #0f172a' : '2px solid transparent',
                            background: bg, color: '#fff', padding: '4px 8px',
                            borderRadius: 8, fontSize: 10.8, fontWeight: 800, cursor: 'pointer',
                          }}
                        >
                          {r.highway} · {score}
                        </button>
                      );
                    })}
                  </div>

                  {activeRisk && (
                    <div style={{ padding: '8px 10px', borderRadius: 10, background: '#fff1f2', border: '1px solid #fecdd3', fontSize: 11.5 }}>
                      <strong style={{ color: '#9f1239' }}>{activeRisk.highway}: {activeRisk.fromName} ↔ {activeRisk.toName}</strong>
                      <div className="text-xs muted" style={{ marginTop: 2 }}>
                        Landslide <strong>{activeRisk.landslideRisk}</strong> · Flood <strong>{activeRisk.floodRisk}</strong> · Slope {activeRisk.slopeDeg}°
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </div>

      {/* 5. Village Search + 6. Report Road Issue w/ Drag-Drop Image Upload */}
      <div className="grid grid-2">
        <div className="lab-card">
          <div className="lab-head" style={{ background: 'linear-gradient(125deg, #047857 0%, #65a30d 100%)' }}>
            <div className="lab-head-title">
              <span className="lab-head-ico"><Search size={15} /></span>
              5. Village &amp; District Search
            </div>
            <span className="lab-head-badge">{matchingVillages.length} Found</span>
          </div>
          <div className="lab-body">
            <div style={{ position: 'relative' }}>
              <Search size={14} color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input className="input" style={{ paddingLeft: 32 }} placeholder="Search village (e.g. Mangan, Tawang, Haflong, Ziro)…" value={villageQuery} onChange={(e) => setVillageQuery(e.target.value)} />
            </div>

            <div className="flex gap-1 flex-wrap">
              {['Mangan', 'Tawang', 'Haflong', 'Ziro', 'Cherrapunji'].map((q) => (
                <button key={q} type="button" className={`lab-chip ${villageQuery.toLowerCase() === q.toLowerCase() ? 'active' : ''}`} onClick={() => setVillageQuery(q)}>
                  <MapPin size={10} style={{ verticalAlign: '-1px', marginRight: 3 }} />{q}
                </button>
              ))}
            </div>

            <div className="grid" style={{ gap: 8 }}>
              {matchingVillages.map((v) => {
                const col = v.overallScore < 45 ? '#dc2626' : v.overallScore < 65 ? '#d97706' : '#059669';
                const rc = 2 * Math.PI * 19;
                return (
                  <div key={v.nodeId} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: 10, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <svg width="46" height="46" viewBox="0 0 46 46" style={{ flexShrink: 0 }}>
                      <circle cx="23" cy="23" r="19" fill="none" stroke="#e2e8f0" strokeWidth="4.5" />
                      <circle cx="23" cy="23" r="19" fill="none" stroke={col} strokeWidth="4.5" strokeLinecap="round" strokeDasharray={rc} strokeDashoffset={rc * (1 - v.overallScore / 100)} transform="rotate(-90 23 23)" />
                      <text x="23" y="27" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={col}>{v.overallScore}</text>
                    </svg>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>{v.name} <span className="muted text-xs" style={{ fontWeight: 500 }}>({v.state})</span></div>
                      <div className="text-xs muted" style={{ marginTop: 2, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <span>Roads {v.openRoads}/{v.totalRoads}</span>
                        <span><Hospital size={11} style={{ verticalAlign: '-1px' }} /> {v.hospitals}</span>
                        <span>Depot {v.nearestWarehouse?.distanceKm} km</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ fontSize: 11, padding: '4px 9px', borderColor: '#059669', color: '#047857' }}
                      onClick={() => { setTo(v.nodeId); setClickedState(v.state); }}
                    >
                      Route →
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lab-card">
          <div className="lab-head" style={{ background: 'linear-gradient(125deg, #9d174d 0%, #e11d48 100%)' }}>
            <div className="lab-head-title">
              <span className="lab-head-ico"><ShieldAlert size={15} /></span>
              6. Report Road Issue (Drag &amp; Drop Photo)
            </div>
            <span className="lab-head-badge">{issueSev}</span>
          </div>
          <form onSubmit={submitIssue} className="lab-body">
            <div className="flex gap-1 flex-wrap items-center">
              {[['landslide', '⛰ Landslide'], ['flood', '🌊 Flood'], ['bridge', '🌉 Bridge'], ['pothole', '⚠ Damage']].map(([k, lbl]) => (
                <button key={k} type="button" className={`lab-chip ${issueCat === k ? 'active' : ''}`} onClick={() => setIssueCat(k)}>{lbl}</button>
              ))}
              <select className="select" style={{ width: 96, padding: '3px 7px', fontSize: 11, marginLeft: 'auto' }} value={issueSev} onChange={(e) => setIssueSev(e.target.value)}>
                <option value="low">Low</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <input className="input" required value={issueLoc} onChange={(e) => setIssueLoc(e.target.value)} placeholder="Road location / landmark" />
            <textarea className="textarea" style={{ minHeight: 58 }} required value={issueDesc} onChange={(e) => setIssueDesc(e.target.value)} placeholder="Describe blockage, landslide, or damage…" />

            <label
              className={`lab-dropzone ${isDragOver ? 'is-over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
            >
              <input type="file" accept="image/*" onChange={handleImageSelect} style={{ display: 'none' }} />
              {issueImage ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <img src={issueImage.url} alt="Upload preview" style={{ width: 48, height: 34, objectFit: 'cover', borderRadius: 6, border: '1px solid #fda4af' }} />
                    <span className="text-xs" style={{ fontWeight: 700 }}><ImageIcon size={12} style={{ verticalAlign: '-2px' }} /> {issueImage.name}</span>
                  </div>
                  <button type="button" onClick={(e) => { e.preventDefault(); setIssueImage(null); }} style={{ border: 'none', background: 'transparent', color: '#be123c', cursor: 'pointer' }}><X size={15} /></button>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <Upload size={15} />
                  <span><strong>Click or drag &amp; drop</strong> road photo here</span>
                </div>
              )}
            </label>

            <button className="btn btn-danger btn-sm" type="submit">Submit Report for Verification</button>
            {issueMsg && <div className="text-xs" style={{ color: '#15803d', fontWeight: 700 }}>{issueMsg}</div>}
            {submittedTickets.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {submittedTickets.map((t) => (
                  <span key={t.id} className="badge badge-amber">{t.id} · {t.cat} · {t.status}</span>
                ))}
              </div>
            )}
          </form>
        </div>
      </div>

      {/* 7. Multi-Turn AI Chatbot + 8. Live Milestone Delivery Tracking */}
      <div className="grid grid-2">
        <div className="lab-card">
          <div className="lab-head" style={{ background: 'linear-gradient(125deg, #3730a3 0%, #7c3aed 100%)' }}>
            <div className="lab-head-title">
              <span className="lab-head-ico"><Bot size={15} /></span>
              7. AI Chatbot (Multi-Turn Live Demo)
            </div>
            <button
              type="button"
              title="Clear Chat History"
              onClick={() => setChatMessages([{ role: 'bot', text: 'Chat cleared! Ask about **blocked roads**, **routes**, or **accessibility**.' }])}
              style={{ border: 'none', background: 'rgba(255,255,255,0.2)', color: '#fff', borderRadius: 999, padding: '3px 9px', fontSize: 10.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <Trash2 size={11} /> Clear
            </button>
          </div>
          <div className="lab-body">
            <div className="flex gap-1 flex-wrap">
              {['Show blocked roads', 'Low accessibility villages', 'Safe route Guwahati to Silchar'].map((q) => (
                <button key={q} type="button" className="lab-chip" onClick={() => askBot(q)}>{q}</button>
              ))}
            </div>

            <div className="lab-chat-stream">
              {chatMessages.map((m, i) => (
                <div key={i} className={`lab-msg ${m.role}`}>
                  {m.text.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
                    part.startsWith('**') && part.endsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : <span key={j}>{part}</span>
                  )}
                </div>
              ))}
              {chatBusy && <div className="lab-msg bot muted">AI is analyzing live NER graph…</div>}
            </div>

            <div className="flex gap-2">
              <input className="input" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Ask anything about NER logistics…" onKeyDown={(e) => e.key === 'Enter' && askBot()} />
              <button type="button" className="btn btn-primary" disabled={chatBusy} onClick={() => askBot()}><Send size={14} /></button>
            </div>
          </div>
        </div>

        <div className="lab-card">
          <div className="lab-head" style={{ background: 'linear-gradient(125deg, #0284c7 0%, #0f766e 100%)' }}>
            <div className="lab-head-title">
              <span className="lab-head-ico"><Package size={15} /></span>
              8. Delivery Tracking (Milestone Stepper)
            </div>
            <span className="lab-head-badge">{tracked ? `${tracked.progressPct}%` : 'SEARCH'}</span>
          </div>
          <div className="lab-body">
            <div className="flex gap-2">
              <input className="input mono" value={trackId} onChange={(e) => setTrackId(e.target.value)} placeholder="SHP-101, SHP-102, SHP-103" onKeyDown={(e) => e.key === 'Enter' && handleTrack()} />
              <button type="button" className="btn btn-primary" onClick={() => handleTrack()}>Track</button>
            </div>

            <div className="flex gap-1 flex-wrap items-center">
              <span className="text-xs muted">Quick IDs:</span>
              {['SHP-101', 'SHP-102', 'SHP-103'].map((id) => (
                <button key={id} type="button" className={`lab-chip mono ${trackId.toUpperCase() === id ? 'active' : ''}`} onClick={() => handleTrack(id)}>{id}</button>
              ))}
            </div>

            {tracked ? (
              <div style={{ padding: 13, borderRadius: 13, background: 'linear-gradient(150deg, #f0f9ff, #f0fdfa)', border: '1px solid #99f6e4' }}>
                <div className="flex justify-between items-start gap-2 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2">
                      <strong style={{ fontSize: 13.5, color: '#0f172a' }}>{tracked.title}</strong>
                      <button
                        type="button"
                        onClick={() => copyTrackingCode(tracked.id)}
                        style={{ border: 'none', background: '#e0f2fe', color: '#0369a1', borderRadius: 999, padding: '2px 7px', fontSize: 10, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                      >
                        {copiedId ? <Check size={10} /> : <Copy size={10} />}
                        {copiedId ? 'Copied!' : tracked.id}
                      </button>
                    </div>
                    <div className="text-xs muted" style={{ marginTop: 3 }}>
                      <Truck size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                      {tracked.routePathNames.join(' → ')} · {tracked.customerName}
                    </div>
                  </div>
                  <span className="badge badge-blue" style={{ textTransform: 'uppercase' }}>{tracked.status.replace('_', ' ')}</span>
                </div>

                <div className="progress-track" style={{ marginTop: 10, height: 7 }}>
                  <div className="progress-fill" style={{ width: `${tracked.progressPct}%`, background: 'linear-gradient(90deg, #0284c7, #10b981)' }} />
                </div>

                <div className="lab-stepper">
                  {[
                    { lbl: 'Booked', done: tracked.progressPct >= 5 },
                    { lbl: 'Dispatched', done: tracked.progressPct >= 25 },
                    { lbl: 'In Transit', done: tracked.progressPct >= 45 },
                    { lbl: 'Delivered', done: tracked.status === 'delivered' || tracked.progressPct >= 100 },
                  ].map((st, idx) => (
                    <div key={st.lbl} className={`lab-step ${st.done ? 'done' : ''}`}>
                      <div className="lab-step-dot">{st.done ? <Check size={11} /> : idx + 1}</div>
                      {st.lbl}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-xs muted">Try SHP-101, SHP-102, or SHP-103.</div>
            )}
          </div>
        </div>
      </div>

      {/* 10. Analytics Filters (State + Date Range) — Attractive Intelligence Studio */}
      {(() => {
        const STATE_LIST = ['All', 'Assam', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim'];
        const BAR_PALETTE = ['#6d28d9', '#0891b2', '#059669', '#ea580c', '#db2777', '#2563eb', '#ca8a04', '#4f46e5'];
        const filteredSummaries = (overview?.stateSummary || []).filter((s) => anaState === 'All' || s.state === anaState);
        const totalVol = chartRows.reduce((acc, r) => acc + r.value, 0);
        const avgAcc = filteredSummaries.length
          ? Math.round(filteredSummaries.reduce((acc, s) => acc + s.avgAccessibility, 0) / filteredSummaries.length)
          : 0;
        const blockedTotal = filteredSummaries.reduce((acc, s) => acc + (s.blockedRoads || 0), 0);
        const rankedStates = [...filteredSummaries]
          .map((s) => ({
            ...s,
            metric: Math.round((s.shipments * 12 + s.avgAccessibility * 0.6) * dateMult),
          }))
          .sort((a, b) => b.metric - a.metric);
        const topState = rankedStates[0] || null;
        const maxMetric = Math.max(1, ...rankedStates.map((r) => r.metric));
        const rangeLabel = dateRange === '7d' ? 'Last 7 Days' : dateRange === '30d' ? 'Last 30 Days' : 'Quarterly (90d)';

        function exportAnalyticsCsv() {
          const header = 'State,Timeframe,AnalyticsVolume,AvgAccessibility,AvgRisk,BlockedRoads,Shipments\n';
          const body = rankedStates
            .map((r) => `"${r.state}","${rangeLabel}",${r.metric},${r.avgAccessibility},${r.avgRisk},${r.blockedRoads},${r.shipments}`)
            .join('\n');
          const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `ner-analytics-${anaState.toLowerCase().replace(/\s+/g, '-')}-${dateRange}.csv`;
          a.click();
          URL.revokeObjectURL(url);
        }

        return (
          <div className="ana-shell">
            {/* Rich Gradient Header Banner */}
            <div className="ana-banner">
              <div className="flex items-center gap-3">
                <div style={{ width: 42, height: 42, borderRadius: 13, background: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.28)', display: 'grid', placeItems: 'center' }}>
                  <BarChart3 size={21} color="#67e8f9" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong style={{ fontSize: 17, letterSpacing: '-0.02em' }}>10. Analytics Filters (State &amp; Date Range)</strong>
                    <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 999, background: 'rgba(34,197,94,0.22)', border: '1px solid rgba(74,222,128,0.5)', color: '#86efac' }}>
                      ● LIVE
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#e0e7ff', marginTop: 2 }}>
                    Showing <strong style={{ color: '#fde047' }}>{anaState === 'All' ? 'All 8 NER States' : anaState}</strong> · <strong>{rangeLabel}</strong> — updates chart, KPIs &amp; state leaderboard immediately
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: 'rgba(255,255,255,0.15)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 999 }}
                  onClick={() => { setAnaState('All'); setDateRange('7d'); }}
                >
                  <RotateCcw size={13} /> Reset
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: '#ffffff', color: '#1e1b4b', fontWeight: 700, borderRadius: 999 }}
                  onClick={exportAnalyticsCsv}
                >
                  <Download size={13} /> Export CSV
                </button>
                <Link
                  to="/emergency/dashboard"
                  className="btn btn-sm"
                  style={{ background: 'linear-gradient(90deg, #06b6d4, #10b981)', color: '#031122', fontWeight: 800, border: 'none', borderRadius: 999 }}
                >
                  Emergency Ops <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            {/* Interactive State Pill Strip + Date Range Segmented Toggle */}
            <div className="ana-filter-bar">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs" style={{ fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>State:</span>
                {STATE_LIST.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`ana-state-chip ${anaState === st ? 'active' : ''}`}
                    onClick={() => setAnaState(st)}
                  >
                    {st === 'All' ? 'All 8 States' : st.replace(' Pradesh', '')}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Calendar size={14} color="#6d28d9" />
                <div className="tabs" style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 999, padding: 3 }}>
                  {[['7d', '7 Days'], ['30d', '30 Days'], ['90d', 'Quarter']].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      className={`tab-btn ${dateRange === k ? 'active' : ''}`}
                      style={
                        dateRange === k
                          ? { borderRadius: 999, background: 'linear-gradient(135deg, #6d28d9, #0891b2)', color: '#fff', padding: '5px 12px', fontSize: 12 }
                          : { borderRadius: 999, padding: '5px 12px', fontSize: 12 }
                      }
                      onClick={() => setDateRange(k)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 Dynamic Summary KPI Tiles */}
            <div className="ana-kpis">
              <div className="ana-kpi" style={{ '--ak-col': '#5b21b6', '--ak-grad': 'linear-gradient(90deg, #6d28d9, #a855f7)', '--ak-border': '#ddd6fe', '--ak-glow': 'rgba(109,40,217,0.22)', '--ak-bg': 'linear-gradient(150deg, #f5f3ff, #ffffff 68%)' }}>
                <div className="ana-kpi-lbl">Analytics Volume</div>
                <div className="ana-kpi-val">{totalVol.toLocaleString()}</div>
                <div className="ana-kpi-sub">{rangeLabel} cumulative index</div>
              </div>

              <div className="ana-kpi" style={{ '--ak-col': '#059669', '--ak-grad': 'linear-gradient(90deg, #059669, #10b981)', '--ak-border': '#bbf7d0', '--ak-glow': 'rgba(16,185,129,0.22)', '--ak-bg': 'linear-gradient(150deg, #ecfdf5, #ffffff 68%)' }}>
                <div className="ana-kpi-lbl">Top State</div>
                <div className="ana-kpi-val" style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Award size={18} color="#059669" /> {topState ? topState.state.replace(' Pradesh', '') : '—'}
                </div>
                <div className="ana-kpi-sub">{topState ? `Index ${topState.metric.toLocaleString()} · ${topState.shipments} shipments` : 'No data'}</div>
              </div>

              <div className="ana-kpi" style={{ '--ak-col': '#0369a1', '--ak-grad': 'linear-gradient(90deg, #0284c7, #06b6d4)', '--ak-border': '#bae6fd', '--ak-glow': 'rgba(2,132,199,0.22)', '--ak-bg': 'linear-gradient(150deg, #f0f9ff, #ffffff 68%)' }}>
                <div className="ana-kpi-lbl">Avg Accessibility</div>
                <div className="ana-kpi-val">{avgAcc}<span style={{ fontSize: 14, color: '#64748b' }}>/100</span></div>
                <div className="ana-kpi-sub">{filteredSummaries.length} state(s) in filter</div>
              </div>

              <div className="ana-kpi" style={{ '--ak-col': '#be123c', '--ak-grad': 'linear-gradient(90deg, #e11d48, #f97316)', '--ak-border': '#fecdd3', '--ak-glow': 'rgba(225,29,72,0.20)', '--ak-bg': 'linear-gradient(150deg, #fff1f2, #ffffff 68%)' }}>
                <div className="ana-kpi-lbl">Blocked Corridors</div>
                <div className="ana-kpi-val">{blockedTotal}</div>
                <div className="ana-kpi-sub">Active disruptions monitored</div>
              </div>
            </div>

            {/* Chart + Interactive State Leaderboard */}
            <div className="ana-body-grid">
              <div className="ana-panel">
                <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 10 }}>
                  <div>
                    <strong style={{ fontSize: 13.5, color: '#0f172a' }}>State Activity Comparison</strong>
                    <div className="text-xs muted">Click any bar to filter by that state · {rangeLabel}</div>
                  </div>
                  <span className="badge badge-purple">{anaState === 'All' ? '8 States' : anaState}</span>
                </div>
                <BarChart
                  data={chartRows}
                  maxVal={Math.max(80, ...chartRows.map((r) => r.value)) + 15}
                  activeLabel={anaState === 'All' ? null : anaState.replace(' Pradesh', '')}
                  onBarClick={(d) => {
                    const match = STATE_LIST.find((s) => s.replace(' Pradesh', '') === d.label);
                    if (match) setAnaState((cur) => (cur === match ? 'All' : match));
                  }}
                  color={(d, i) => BAR_PALETTE[i % BAR_PALETTE.length]}
                />
              </div>

              <div className="ana-panel" style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 330, overflowY: 'auto' }}>
                <div className="flex justify-between items-center" style={{ marginBottom: 2 }}>
                  <strong style={{ fontSize: 13.5, color: '#0f172a' }}>State Ranking Leaderboard</strong>
                  <span className="text-xs muted">{rankedStates.length} ranked</span>
                </div>
                {rankedStates.map((r, i) => {
                  const pct = Math.max(8, Math.round((r.metric / maxMetric) * 100));
                  const col = BAR_PALETTE[i % BAR_PALETTE.length];
                  const active = anaState === r.state;
                  return (
                    <button
                      key={r.state}
                      type="button"
                      className={`ana-rank-row ${active ? 'active' : ''}`}
                      onClick={() => setAnaState((cur) => (cur === r.state ? 'All' : r.state))}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-2" style={{ minWidth: 0 }}>
                          <span className="ana-rank-badge" style={{ background: col }}>#{i + 1}</span>
                          <strong style={{ fontSize: 12.5, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.state}</strong>
                        </div>
                        <span className="mono" style={{ fontSize: 12, fontWeight: 800, color: col }}>{r.metric.toLocaleString()}</span>
                      </div>
                      <div style={{ height: 5, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: col, transition: 'width 0.35s ease' }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
