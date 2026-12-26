import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  CloudRain,
  Download,
  Flame,
  Info,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingUp,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useLiveRefresh from '../hooks/useLiveRefresh';
import { MultiLineChart } from '../components/Charts';
import '../styles/RiskAiPage.css';

const WEATHER_PRESETS = [
  { id: 'dry', label: 'Dry · 70%', val: 0.7 },
  { id: 'normal', label: 'Normal · 100%', val: 1.0 },
  { id: 'monsoon', label: 'Monsoon · 140%', val: 1.4 },
  { id: 'severe', label: 'Severe · 180%', val: 1.8 },
];

const SKU_LINES = [
  { key: 'food', label: 'Food Grains', color: '#0f766e' },
  { key: 'fuel', label: 'Fuel', color: '#d97706' },
  { key: 'medical', label: 'Medical', color: '#dc2626' },
  { key: 'emergency', label: 'Shelter Kits', color: '#0284c7' },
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

function scoreTone(val) {
  if (val >= 70) return '#dc2626';
  if (val >= 45) return '#d97706';
  return '#059669';
}

function actionAdvice(r) {
  if (r.level === 'blocked') {
    return 'Hold scheduled dispatch on this segment immediately. Reroute priority cargo through the safest available alternate highway and alert depot managers.';
  }
  if (r.compositeRisk >= 70) {
    return 'High landslide/flood risk. Restrict heavy night convoys, stage buffer stock at the nearest upstream warehouse, and check district advisories before departure.';
  }
  if (r.compositeRisk >= 45) {
    return 'Moderate weather watch. Allow extra 20–30% ETA buffer, brief drivers on slope stretches, and monitor rainfall updates every 2 hours.';
  }
  return 'Corridor operating within normal safety limits. Standard dispatch schedules and SLA targets remain active.';
}

export default function RiskAiPage() {
  const { rainfallMultiplier, setRainfallMultiplier } = useAuth();
  const [riskData, setRiskData] = useState(null);
  const [demandData, setDemandData] = useState(null);
  const [anomalyData, setAnomalyData] = useState(null);
  const [stateFilter, setStateFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('compositeRisk');
  const [sortDir, setSortDir] = useState('desc');
  const [visibleLines, setVisibleLines] = useState(['food', 'fuel', 'medical', 'emergency']);
  const [selectedCorridor, setSelectedCorridor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [syncedAt, setSyncedAt] = useState('');

  const loadAll = useCallback(async () => {
    setBusy(true);
    try {
      const [rk, dm, an] = await Promise.all([
        api.getRiskReports(rainfallMultiplier),
        api.getDemandForecast(stateFilter),
        api.getAnomalies(),
      ]);
      setRiskData(rk);
      setDemandData(dm);
      setAnomalyData(an);
      setSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      console.error(err);
    } finally {
      setBusy(false);
    }
  }, [rainfallMultiplier, stateFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useLiveRefresh(loadAll, 20000);

  function toggleLine(key) {
    setVisibleLines((cur) => {
      if (cur.includes(key)) {
        return cur.length === 1 ? cur : cur.filter((k) => k !== key);
      }
      return [...cur, key];
    });
  }

  function handleSort(col) {
    if (sortBy === col) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
  }

  function exportRiskCsv() {
    if (!riskData?.reports?.length) return;
    const header = ['Highway', 'From', 'To', 'State', 'Terrain', 'RainfallMm', 'SlopeDeg', 'Landslide', 'Flood', 'Composite', 'Level'];
    const rows = riskData.reports.map((r) =>
      [r.highway, r.fromName, r.toName, r.state, r.terrain, r.rainfallMm, r.slopeDeg, r.landslideRisk, r.floodRisk, r.compositeRisk, r.level].join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ner-risk-matrix-${Math.round(rainfallMultiplier * 100)}pct.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalCorridors = riskData?.reports?.length || 0;
  const lowCount = useMemo(
    () => (riskData?.reports || []).filter((r) => r.level === 'low').length,
    [riskData]
  );

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (riskData?.reports || []).filter((r) => {
      const okLevel = levelFilter === 'all' || r.level === levelFilter;
      const okState = stateFilter === 'All' || r.state === stateFilter;
      const okQ =
        !q ||
        (r.highway || '').toLowerCase().includes(q) ||
        (r.fromName || '').toLowerCase().includes(q) ||
        (r.toName || '').toLowerCase().includes(q) ||
        (r.state || '').toLowerCase().includes(q) ||
        (r.factors || []).some((f) => f.toLowerCase().includes(q));
      return okLevel && okState && okQ;
    });
    return [...list].sort((a, b) => {
      const diff = Number(a[sortBy] ?? 0) - Number(b[sortBy] ?? 0);
      return sortDir === 'desc' ? -diff : diff;
    });
  }, [riskData, levelFilter, stateFilter, search, sortBy, sortDir]);

  const activeAnomalies = useMemo(
    () => (anomalyData?.anomalies || []).filter((a) => a.isAnomaly),
    [anomalyData]
  );

  const skuPeaks = useMemo(() => {
    const s = demandData?.series || [];
    if (!s.length) return {};
    const peaks = {};
    SKU_LINES.forEach((ln) => {
      peaks[ln.key] = Math.max(...s.map((pt) => Number(pt[ln.key] || 0)));
    });
    return peaks;
  }, [demandData]);

  if (!riskData) {
    return <div className="card card-pad muted">Loading live corridor risk &amp; demand forecast from MongoDB Atlas…</div>;
  }

  return (
    <div className="rk-page">
      {/* 1. Executive 2027 Command Header with Weather Scenario Simulator */}
      <section className="rk-hero">
        <div className="rk-hero-top">
          <div>
            <div className="rk-eyebrow">
              <span className="rk-live-dot" /> Live · 2027 Operations Forecast Desk
            </div>
            <h2>AI Disaster Risk &amp; Demand Intelligence</h2>
            <div className="rk-hero-sub">
              <span>{riskData.model}</span>
              <span>·</span>
              <span>{totalCorridors} highways monitored</span>
              {syncedAt && (
                <>
                  <span>·</span>
                  <span className="mono">Synced {syncedAt}</span>
                </>
              )}
            </div>
          </div>

          <div className="rk-actions">
            <button type="button" className="rk-btn" onClick={loadAll} disabled={busy}>
              <RefreshCw size={13} className={busy ? 'hl-spin' : ''} /> {busy ? 'Refreshing…' : 'Refresh Live'}
            </button>
            <button type="button" className="rk-btn is-primary" onClick={exportRiskCsv}>
              <Download size={13} /> Export Risk CSV
            </button>
          </div>
        </div>

        <div className="rk-scenario-strip">
          <div className="rk-presets">
            <span className="rk-preset-lbl"><CloudRain size={14} /> Weather Scenario:</span>
            {WEATHER_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`rk-preset-btn ${Math.abs(rainfallMultiplier - p.val) < 0.05 ? 'is-active' : ''}`}
                onClick={() => setRainfallMultiplier(p.val)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="rk-slider-wrap">
            <span>Rainfall Stress</span>
            <input
              type="range"
              min="0.6"
              max="1.8"
              step="0.1"
              value={rainfallMultiplier}
              onChange={(e) => setRainfallMultiplier(parseFloat(e.target.value))}
            />
            <span className="mono" style={{ color: '#fde047', minWidth: 42 }}>
              {Math.round(rainfallMultiplier * 100)}%
            </span>
          </div>
        </div>
      </section>

      {/* Model Notice Strip */}
      <div className="disclaimer-banner" style={{ marginBottom: 0 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Advisory Notice:</strong> {riskData.disclaimer}
        </div>
      </div>

      {/* 2. 4 Clickable Filter KPI Cards */}
      <div className="rk-kpi-grid">
        {[
          { key: 'blocked', label: 'Blocked Corridors', val: riskData.summary.blocked, accent: '#dc2626', bg: 'linear-gradient(150deg, #fef2f2, #ffffff)', border: '#fecaca', note: 'Click to filter closures', Icon: AlertOctagon },
          { key: 'high', label: 'High-Risk Watch', val: riskData.summary.high, accent: '#ea580c', bg: 'linear-gradient(150deg, #fff7ed, #ffffff)', border: '#fed7aa', note: 'Score ≥ 70/100', Icon: Flame },
          { key: 'moderate', label: 'Moderate Watch', val: riskData.summary.moderate, accent: '#ca8a04', bg: 'linear-gradient(150deg, #fefce8, #ffffff)', border: '#fef08a', note: 'Score 45–69/100', Icon: AlertTriangle },
          { key: 'low', label: 'Healthy / Open', val: lowCount, accent: '#059669', bg: 'linear-gradient(150deg, #ecfdf5, #ffffff)', border: '#bbf7d0', note: 'Normal operations', Icon: CheckCircle2 },
        ].map((card) => {
          const Icon = card.Icon;
          const pct = totalCorridors ? Math.round((card.val / totalCorridors) * 100) : 0;
          const active = levelFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              className={`rk-kpi-card ${active ? 'is-active' : ''}`}
              style={{ '--rk-accent': card.accent, '--rk-bg': card.bg, '--rk-border': card.border }}
              onClick={() => setLevelFilter((cur) => (cur === card.key ? 'all' : card.key))}
            >
              <div className="rk-kpi-top">
                <span className="rk-kpi-lbl">{card.label}</span>
                <span className="rk-kpi-ico"><Icon size={16} /></span>
              </div>
              <div className="rk-kpi-val">
                {card.val}<small>{pct}% of network</small>
              </div>
              <div className="rk-kpi-bar"><span style={{ width: `${Math.max(4, pct)}%` }} /></div>
              <div className="rk-kpi-foot">
                <span>{card.note}</span>
                <strong>{active ? 'Filtered ✓' : 'Filter →'}</strong>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Demand Forecast + Hot Zones */}
      {demandData && (
        <div className="grid grid-main-side">
          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="card-header rk-head-ocean">
              <div>
                <div className="card-title"><TrendingUp size={16} /> 7-Day Essential Goods Demand Forecast</div>
                <div className="card-sub">{demandData.model} · live metric tons / supply units</div>
              </div>
              <select
                className="select"
                style={{ width: 175, height: 34, fontSize: 12.5, background: '#ffffff', color: '#0f172a' }}
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
              >
                {STATES.map((s) => (
                  <option key={s} value={s}>{s === 'All' ? 'All 8 States' : s}</option>
                ))}
              </select>
            </div>
            <div className="card-pad">
              <div className="rk-line-toggles">
                {SKU_LINES.map((ln) => {
                  const on = visibleLines.includes(ln.key);
                  return (
                    <button
                      key={ln.key}
                      type="button"
                      className={`rk-line-pill ${on ? 'is-on' : ''}`}
                      style={{ '--ln-col': ln.color }}
                      onClick={() => toggleLine(ln.key)}
                    >
                      <span className="rk-line-dot" />
                      {ln.label}
                    </button>
                  );
                })}
              </div>

              <MultiLineChart
                series={demandData.series}
                lines={SKU_LINES.filter((ln) => visibleLines.includes(ln.key))}
              />

              <div className="rk-peak-strip">
                {SKU_LINES.map((ln) => (
                  <div key={ln.key} className="rk-peak-cell" style={{ '--ln-col': ln.color }}>
                    <span>7-Day Peak · {ln.label}</span>
                    <strong>{skuPeaks[ln.key] ?? '—'} units</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="card-header rk-head-amber">
              <div className="card-title"><CloudRain size={16} /> Priority Demand Hot Zones</div>
            </div>
            <div className="card-pad grid" style={{ gap: 10 }}>
              {demandData.hotZones.map((z) => (
                <div key={z.district} className="rk-hot-item">
                  <div className="flex justify-between items-center gap-2">
                    <strong>{z.district}</strong>
                    <span className={`badge ${z.index >= 85 ? 'badge-red' : 'badge-amber'}`}>Index {z.index}</span>
                  </div>
                  <div className="rk-kpi-bar">
                    <span style={{ width: `${Math.min(100, z.index)}%`, background: z.index >= 85 ? '#dc2626' : '#ea580c' }} />
                  </div>
                  <div className="flex justify-between items-center gap-2 text-xs muted">
                    <span>{z.state} · {z.driver}</span>
                    <Link to="/map" style={{ fontWeight: 800, color: '#c2410c', whiteSpace: 'nowrap' }}>Plan →</Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Live Fleet Anomaly Watch */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><Truck size={16} color="#e11d48" /> Live Fleet Anomaly Watch</div>
            <div className="card-sub">
              {anomalyData?.model || 'Real-time vehicle deviation & delay checks'} · {activeAnomalies.length} flagged vehicle{activeAnomalies.length === 1 ? '' : 's'}
            </div>
          </div>
          <Link to="/logistics/fleet" className="btn btn-outline btn-sm">Open Fleet Console <ArrowRight size={13} /></Link>
        </div>
        <div className="card-pad">
          {activeAnomalies.length === 0 ? (
            <div className="rk-anom-card is-ok">
              <strong style={{ color: '#166534' }}>All active vehicles operating within normal corridors.</strong>
            </div>
          ) : (
            <div className="rk-anomaly-strip">
              {activeAnomalies.map((a) => (
                <div key={a.vehicleId} className="rk-anom-card">
                  <div className="flex justify-between items-center gap-2">
                    <strong className="mono">{a.regNo}</strong>
                    <span className="badge badge-red">Score {a.anomalyScore}/100</span>
                  </div>
                  <div className="text-xs muted">{a.driverName} · Shipment {a.shipmentId || 'Standby'}</div>
                  <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11.8, color: '#881337' }}>
                    {(a.reasons || []).slice(0, 2).map((rs) => (
                      <li key={rs}>{rs}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 5. Interactive Sortable Corridor Risk Matrix */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="card-header rk-head-matrix">
          <div>
            <div className="card-title"><ShieldAlert size={16} /> Landslide &amp; Flood Risk Matrix ({filteredReports.length} of {totalCorridors})</div>
            <div className="card-sub">Click any row to open the Corridor Action Inspector drawer</div>
          </div>
          {levelFilter !== 'all' && (
            <button type="button" className="rk-btn" onClick={() => setLevelFilter('all')}>
              Clear Filter ({levelFilter})
            </button>
          )}
        </div>

        <div className="rk-toolbar">
          <div className="rk-search">
            <Search size={14} />
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search highway, town, state, or risk factor..."
            />
          </div>
          <div className="rk-chip-row">
            {[
              ['all', 'All'],
              ['blocked', 'Blocked'],
              ['high', 'High'],
              ['moderate', 'Moderate'],
              ['low', 'Low'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`rk-chip ${levelFilter === k ? 'is-active' : ''}`}
                onClick={() => setLevelFilter(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Highway</th>
                <th>Corridor</th>
                <th className="rk-th-sort" onClick={() => handleSort('rainfallMm')}>Rainfall <ArrowUpDown size={11} /></th>
                <th>Slope / River</th>
                <th className="rk-th-sort" onClick={() => handleSort('landslideRisk')}>Landslide <ArrowUpDown size={11} /></th>
                <th className="rk-th-sort" onClick={() => handleSort('floodRisk')}>Flood <ArrowUpDown size={11} /></th>
                <th className="rk-th-sort" onClick={() => handleSort('compositeRisk')}>Composite <ArrowUpDown size={11} /></th>
                <th>Level</th>
                <th>Primary Risk Factors</th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.length === 0 ? (
                <tr><td colSpan="9" className="muted" style={{ textAlign: 'center', padding: 26 }}>No corridors match the active filters.</td></tr>
              ) : filteredReports.map((r) => (
                <tr key={r.edgeId} className="rk-row-clickable" onClick={() => setSelectedCorridor(r)}>
                  <td><strong className="mono">{r.highway}</strong></td>
                  <td>
                    <strong>{r.fromName} ↔ {r.toName}</strong>
                    <div className="text-xs muted">{r.state} · {r.terrain}</div>
                  </td>
                  <td>{r.rainfallMm} mm</td>
                  <td className="text-xs muted">{r.slopeDeg}° · {r.riverProximityKm} km</td>
                  <td>
                    <strong>{r.landslideRisk}</strong>
                    <div className="rk-mini-bar"><span style={{ width: `${r.landslideRisk}%`, background: scoreTone(r.landslideRisk) }} /></div>
                  </td>
                  <td>
                    <strong>{r.floodRisk}</strong>
                    <div className="rk-mini-bar"><span style={{ width: `${r.floodRisk}%`, background: scoreTone(r.floodRisk) }} /></div>
                  </td>
                  <td>
                    <strong style={{ color: scoreTone(r.compositeRisk) }}>{r.compositeRisk}/100</strong>
                    <div className="rk-mini-bar"><span style={{ width: `${r.compositeRisk}%`, background: scoreTone(r.compositeRisk) }} /></div>
                  </td>
                  <td>
                    <span className={`badge ${r.level === 'blocked' || r.level === 'high' ? 'badge-red' : r.level === 'moderate' ? 'badge-amber' : 'badge-green'}`}>
                      {r.level}
                    </span>
                  </td>
                  <td className="text-xs muted" style={{ maxWidth: 250 }}>
                    {r.factors.length ? r.factors.slice(0, 2).join('; ') : 'Within normal threshold'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Slide-Over Corridor Action Inspector Drawer */}
      {selectedCorridor && (
        <div className="rk-drawer-backdrop" onClick={() => setSelectedCorridor(null)}>
          <div className="rk-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="rk-drawer-head">
              <div>
                <div className="mono" style={{ fontSize: 11.5, color: '#c4b5fd', fontWeight: 700 }}>
                  {selectedCorridor.highway} · {selectedCorridor.edgeId}
                </div>
                <h3 style={{ margin: '4px 0 2px', fontSize: 19, fontWeight: 800 }}>
                  {selectedCorridor.fromName} ↔ {selectedCorridor.toName}
                </h3>
                <div style={{ fontSize: 12.2, opacity: 0.85 }}>
                  {selectedCorridor.state} · {selectedCorridor.terrain} terrain
                </div>
              </div>
              <button
                type="button"
                className="rk-btn"
                style={{ padding: '6px 8px' }}
                onClick={() => setSelectedCorridor(null)}
                aria-label="Close corridor inspector"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rk-drawer-body">
              <div className="flex justify-between items-center">
                <span className={`badge ${selectedCorridor.level === 'blocked' || selectedCorridor.level === 'high' ? 'badge-red' : selectedCorridor.level === 'moderate' ? 'badge-amber' : 'badge-green'}`} style={{ fontSize: 12, padding: '4px 10px' }}>
                  Status: {selectedCorridor.level.toUpperCase()}
                </span>
                <span style={{ fontSize: 12.2, fontWeight: 700, color: '#475569' }}>
                  <Activity size={13} style={{ verticalAlign: '-2px' }} /> Confidence {selectedCorridor.confidence ?? 80}%
                </span>
              </div>

              <div className="rk-stat-grid">
                <div className="rk-stat-box"><span>Composite Risk</span><strong style={{ color: scoreTone(selectedCorridor.compositeRisk) }}>{selectedCorridor.compositeRisk}/100</strong></div>
                <div className="rk-stat-box"><span>Rainfall</span><strong>{selectedCorridor.rainfallMm} mm</strong></div>
                <div className="rk-stat-box"><span>Landslide Risk</span><strong style={{ color: scoreTone(selectedCorridor.landslideRisk) }}>{selectedCorridor.landslideRisk}/100</strong></div>
                <div className="rk-stat-box"><span>Flood Risk</span><strong style={{ color: scoreTone(selectedCorridor.floodRisk) }}>{selectedCorridor.floodRisk}/100</strong></div>
                <div className="rk-stat-box"><span>Terrain Slope</span><strong>{selectedCorridor.slopeDeg}°</strong></div>
                <div className="rk-stat-box"><span>River Distance</span><strong>{selectedCorridor.riverProximityKm} km</strong></div>
              </div>

              <div className="rk-action-box">
                <strong style={{ display: 'block', marginBottom: 4 }}>Recommended Operations Action</strong>
                {actionAdvice(selectedCorridor)}
              </div>

              <div>
                <strong style={{ fontSize: 13, color: '#0f172a' }}>Detected Risk Factors</strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12.8, color: '#475569', display: 'grid', gap: 5 }}>
                  {selectedCorridor.factors.length ? selectedCorridor.factors.map((f) => (
                    <li key={f}>{f}</li>
                  )) : <li>No elevated risk flags at current rainfall level.</li>}
                </ul>
              </div>
            </div>

            <div className="rk-drawer-foot">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedCorridor(null)}>Close</button>
              <Link to="/map" className="btn btn-primary btn-sm" style={{ background: '#2e236c' }}>
                Open in GIS Route Studio <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
