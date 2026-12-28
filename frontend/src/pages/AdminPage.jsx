import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Mail,
  Megaphone,
  Radio,
  RefreshCw,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Truck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { api, apiUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [dash, setDash] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [forecastState, setForecastState] = useState('All');
  const [form, setForm] = useState({ name: '', email: '', role: 'logistics_manager', state: 'Assam' });
  const [annForm, setAnnForm] = useState({ title: '', message: '', type: 'info' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [istClock, setIstClock] = useState(() => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  const [apiLatency, setApiLatency] = useState(null);
  const [pinging, setPinging] = useState(false);

  useEffect(() => {
    const t = setInterval(() => {
      setIstClock(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const pingApi = useCallback(async () => {
    setPinging(true);
    const t0 = performance.now();
    try {
      await api.getHealth();
      setApiLatency(Math.max(1, Math.round(performance.now() - t0)));
    } catch {
      setApiLatency(null);
    } finally {
      setPinging(false);
    }
  }, []);

  const load = useCallback(async () => {
    setErr('');
    try {
      const [d, fc] = await Promise.all([
        api.getAdminDashboard(),
        api.getDemandForecast(forecastState),
      ]);
      setDash(d);
      setForecast(fc);
    } catch (error) {
      setErr(error.message);
    }
  }, [forecastState]);

  useEffect(() => {
    load();
    pingApi();
  }, [load, pingApi]);

  async function addUser(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.createUser(form);
      setMsg(`Created user ${form.email} in MongoDB Atlas.`);
      setForm({ name: '', email: '', role: 'logistics_manager', state: 'Assam' });
      load();
    } catch (error) {
      setErr(error.message);
    }
  }

  async function toggleActive(u) {
    await api.updateUser(u.id, { active: !u.active });
    load();
  }

  async function changeRole(u, role) {
    await api.updateUser(u.id, { role });
    load();
  }

  async function removeUser(u) {
    try {
      await api.deleteUser(u.id);
      setMsg(`Deleted user ${u.email} from MongoDB Atlas.`);
      load();
    } catch (error) {
      setErr(error.message);
    }
  }

  async function setOrgStatus(id, status) {
    await api.updateOrganization(id, status);
    setMsg(`Updated organization status to ${status} in MongoDB Atlas.`);
    load();
  }

  async function toggleModule(modKey, curVal) {
    await api.updateSettings({ modules: { [modKey]: !curVal } });
    setMsg(`Persisted module "${modKey}" ${!curVal ? 'ON' : 'OFF'} in MongoDB Atlas.`);
    load();
  }

  async function updateThreshold(val) {
    await api.updateSettings({ aiRiskThreshold: Number(val) });
    load();
  }

  async function sendAnnouncement(e) {
    e.preventDefault();
    await api.announce(annForm);
    setMsg(`Published announcement "${annForm.title}" to MongoDB Atlas.`);
    setAnnForm({ title: '', message: '', type: 'info' });
    load();
  }

  async function handleReset() {
    await api.resetDemo();
    setMsg('Reset MongoDB Atlas collections back to initial seed dataset.');
    load();
  }

  const forecastChart = useMemo(() => {
    const rows = forecast?.series || forecast?.dailyForecast || forecast?.forecast || [];
    if (!rows.length) return null;
    const vals = rows.map((r) =>
      r.predictedDemand ?? r.shipments ?? r.value ?? ((Number(r.medical) || 0) + (Number(r.food) || 0) + (Number(r.emergency) || 0) + (Number(r.fuel) || 0))
    );
    const maxV = Math.max(...vals, 1) * 1.15;
    const w = 440;
    const h = 120;
    const pts = rows.map((r, i) => {
      const x = 28 + (i / Math.max(1, rows.length - 1)) * (w - 56);
      const y = h - 22 - (vals[i] / maxV) * (h - 38);
      return { x, y, v: vals[i], lbl: r.day || r.label || `D+${i + 1}` };
    });
    const line = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area = `${pts[0].x.toFixed(1)},${h - 22} ${line} ${pts[pts.length - 1].x.toFixed(1)},${h - 22}`;
    return { pts, line, area, w, h };
  }, [forecast]);

  if (err && !dash) {
    return <div className="alert-banner">{err}</div>;
  }

  if (!dash) {
    return <div className="card card-pad muted">Loading live MongoDB Atlas Admin Panel…</div>;
  }

  const { widgets: w, database, subscriptions = [], contactMessages = [], careerApplications = [], users, roleMeta, organizations, failedLogins, platformSettings, auditLogs } = dash;
  const colEntries = Object.entries(database?.collectionCounts || {});
  const totalDocs = colEntries.reduce((s, [, c]) => s + Number(c || 0), 0);
  const securityScore = Math.max(76, 98 - Math.min(18, (failedLogins?.length || 0) * 2));
  const secR = 26;
  const secC = 2 * Math.PI * secR;

  const kpiCards = [
    { label: 'Total Registered Users', val: w.totalUsers, meta: 'Live from MongoDB users', icon: Users, grad: 'linear-gradient(135deg, #4f46e5, #818cf8)', border: '#c7d2fe', glow: 'rgba(79,70,229,0.22)', bg: 'linear-gradient(150deg, #eef2ff, #ffffff 68%)' },
    { label: 'States & GIS Nodes', val: `${w.activeStates} / ${w.totalDistricts}`, meta: 'Live from gis_nodes', icon: Activity, grad: 'linear-gradient(135deg, #059669, #10b981)', border: '#bbf7d0', glow: 'rgba(16,185,129,0.22)', bg: 'linear-gradient(150deg, #ecfdf5, #ffffff 68%)' },
    { label: 'Logistics Companies', val: w.totalCompanies, meta: `${w.approvedCompanies} approved · ${w.pendingApprovals} pending`, icon: Building2, grad: 'linear-gradient(135deg, #d97706, #f59e0b)', border: '#fde68a', glow: 'rgba(217,119,6,0.22)', bg: 'linear-gradient(150deg, #fffbeb, #ffffff 68%)' },
    { label: 'Vehicles & Warehouses', val: `${w.totalVehicles} / ${w.totalWarehouses}`, meta: 'Live fleet & depots', icon: Truck, grad: 'linear-gradient(135deg, #0284c7, #38bdf8)', border: '#bae6fd', glow: 'rgba(2,132,199,0.22)', bg: 'linear-gradient(150deg, #f0f9ff, #ffffff 68%)' },
    { label: 'Active Shipments', val: w.activeShipments, meta: 'Tracked in MongoDB shipments', icon: Server, grad: 'linear-gradient(135deg, #0f766e, #14b8a6)', border: '#99f6e4', glow: 'rgba(15,118,110,0.22)', bg: 'linear-gradient(150deg, #f0fdfa, #ffffff 68%)' },
    { label: 'Route Accessibility', val: `${w.routeAccessPct}%`, meta: `${w.clearRoads} clear · ${w.blockedRoads} blocked / ${w.totalRoads}`, icon: CheckCircle2, grad: 'linear-gradient(135deg, #16a34a, #84cc16)', border: '#d9f99d', glow: 'rgba(22,163,74,0.22)', bg: 'linear-gradient(150deg, #f7fee7, #ffffff 68%)' },
    { label: 'High-Risk Corridors', val: w.aiHighRiskCount, meta: `Avg composite risk ${w.aiAvgRisk}/100`, icon: ShieldAlert, grad: 'linear-gradient(135deg, #e11d48, #f43f5e)', border: '#fecdd3', glow: 'rgba(225,29,72,0.22)', bg: 'linear-gradient(150deg, #fff1f2, #ffffff 68%)' },
    { label: 'Pending Approvals', val: w.pendingApprovals, meta: 'Click to review queue →', icon: Building2, onClick: () => setTab('orgs'), grad: 'linear-gradient(135deg, #ea580c, #fb923c)', border: '#fed7aa', glow: 'rgba(234,88,12,0.22)', bg: 'linear-gradient(150deg, #fff7ed, #ffffff 68%)' },
    { label: 'MongoDB Atlas Status', val: database?.connected ? `${totalDocs} docs` : 'Offline', meta: `${database?.dbName || 'ner_logistics'} · Ping ${apiLatency ?? '—'}ms`, icon: Database, badge: database?.connected ? 'CONNECTED' : 'FALLBACK', grad: 'linear-gradient(135deg, #7c3aed, #a855f7)', border: '#ddd6fe', glow: 'rgba(124,58,237,0.22)', bg: 'linear-gradient(150deg, #f5f3ff, #ffffff 68%)' },
  ];

  return (
    <div className="grid" style={{ gap: 16 }}>
      {/* Admin-Only Command Header */}
      <div className="sa-hero">
        <div className="flex justify-between items-center flex-wrap gap-4" style={{ position: 'relative', zIndex: 1 }}>
          <div>
            <div className="sa-eyebrow">
              <span className="ai-cmd-live-dot" />
              Administrator Only &bull; {database?.connected ? `MongoDB Atlas Connected (${database.dbName})` : 'Local Fallback'}
            </div>
            <h2 style={{ fontSize: 23, fontWeight: 700, letterSpacing: '-0.02em' }}>
              System Administration Console
            </h2>
            <div className="text-xs mono" style={{ color: '#cbd5e1', marginTop: 3 }}>
              Signed in: {user?.email} &middot; IST {istClock} &middot; Uptime {w.uptimeSec}s
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="sa-health-chip">
              <strong style={{ color: '#4ade80' }}>{colEntries.length}</strong>
              <span>Collections</span>
            </div>
            <div className="sa-health-chip">
              <strong className="mono" style={{ color: '#7dd3fc' }}>{apiLatency ? `${apiLatency}ms` : 'OK'}</strong>
              <span>Live API</span>
            </div>
            <div className="sa-health-chip">
              <strong style={{ color: '#c084fc' }}>{securityScore}/100</strong>
              <span>Security</span>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(148,163,184,0.18)' }}>
          <div className="tabs" style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 999, padding: 3 }}>
            {[
              ['overview', 'Overview & Atlas'],
              ['users', `Users & Roles (${users.length})`],
              ['orgs', `Approvals (${w.pendingApprovals})`],
              ['contacts', `Contact Inbox (${contactMessages.length})`],
              ['subs', `Subscribers (${subscriptions.length})`],
              ['ai', 'Modules & Settings'],
              ['security', 'Security & Audit'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`tab-btn ${tab === k ? 'active' : ''}`}
                style={
                  tab === k
                    ? { background: 'linear-gradient(135deg, #0ea5e9, #10b981)', color: '#031122', borderRadius: 999, fontWeight: 700, padding: '6px 12px' }
                    : { color: '#e2e8f0', borderRadius: 999, padding: '6px 12px' }
                }
                onClick={() => setTab(k)}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex gap-2 flex-wrap">
            <button type="button" onClick={() => { load(); pingApi(); }} disabled={pinging} className="btn btn-sm" style={{ background: 'rgba(14,165,233,0.22)', color: '#e0f2fe', border: '1px solid rgba(56,189,248,0.45)', borderRadius: 999 }}>
              <Radio size={13} /> {pinging ? 'Checking…' : 'Refresh Live'}
            </button>
            <a className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', border: '1px solid rgba(255,255,255,0.22)', borderRadius: 999 }} href={apiUrl('/admin/export/geojson')} download>
              <Download size={13} /> GeoJSON
            </a>
            <button type="button" className="btn btn-sm" style={{ background: '#ffffff', color: '#0f172a', fontWeight: 700, borderRadius: 999 }} onClick={handleReset}>
              <RefreshCw size={13} /> Reset DB
            </button>
          </div>
        </div>
      </div>

      {msg && <div style={{ padding: '10px 14px', borderRadius: 9, background: '#dcfce7', color: '#15803d', fontSize: 13, fontWeight: 600 }}>{msg}</div>}
      {err && <div className="alert-banner">{err}</div>}

      {/* Overview: 9 Live MongoDB KPIs + Live Demand Forecast + Atlas Collection Monitor */}
      {tab === 'overview' && (
        <>
          <div className="grid grid-3" style={{ gap: 14 }}>
            {kpiCards.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.label}
                  className="sa-kpi"
                  onClick={c.onClick}
                  style={{ '--sa-grad': c.grad, '--sa-border': c.border, '--sa-glow': c.glow, '--sa-bg': c.bg, cursor: c.onClick ? 'pointer' : 'default' }}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div style={{ minWidth: 0 }}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: '#475569' }}>{c.label}</span>
                        {c.badge && <span className={`badge ${database?.connected ? 'badge-green' : 'badge-amber'}`} style={{ fontSize: 9.5 }}>{c.badge}</span>}
                      </div>
                      <div style={{ fontSize: 27, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em', marginTop: 6, lineHeight: 1.05 }}>{c.val}</div>
                    </div>
                    <div className="sa-kpi-ico"><Icon size={18} /></div>
                  </div>
                  <div className="text-xs muted" style={{ marginTop: 8, fontWeight: 500 }}>{c.meta}</div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-main-side" style={{ gap: 16 }}>
            {/* Real Backend Demand Forecast Chart */}
            <div className="sa-dark-card">
              <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(56,189,248,0.18)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 14.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
                    <TrendingUp size={16} color="#38bdf8" /> Live 7-Day Demand Forecast (API)
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>Computed server-side from MongoDB Atlas shipments &amp; blocked roads</div>
                </div>
                <select className="select" style={{ width: 155, padding: '4px 8px', fontSize: 12 }} value={forecastState} onChange={(e) => setForecastState(e.target.value)}>
                  {['All', 'Assam', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div style={{ padding: '14px 18px 16px' }}>
                {forecastChart ? (
                  <svg viewBox={`0 0 ${forecastChart.w} ${forecastChart.h}`} style={{ width: '100%', height: 155, display: 'block' }}>
                    <defs>
                      <linearGradient id="saLiveFc" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#0f766e" stopOpacity="0.03" />
                      </linearGradient>
                    </defs>
                    {[28, 60, 92].map((y) => (
                      <line key={y} x1="20" y1={y} x2={forecastChart.w - 20} y2={y} stroke="rgba(148,163,184,0.14)" strokeDasharray="3 5" />
                    ))}
                    <polygon points={forecastChart.area} fill="url(#saLiveFc)" />
                    <polyline points={forecastChart.line} fill="none" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                    {forecastChart.pts.map((p) => (
                      <g key={p.lbl}>
                        <circle cx={p.x} cy={p.y} r="4.5" fill="#5eead4" stroke="#061224" strokeWidth="1.8" />
                        <text x={p.x} y={p.y - 9} textAnchor="middle" fill="#e0f2fe" fontSize="9.5" fontWeight="700">{p.v}</text>
                        <text x={p.x} y={forecastChart.h - 4} textAnchor="middle" fill="#94a3b8" fontSize="9.5">{p.lbl}</text>
                      </g>
                    ))}
                  </svg>
                ) : (
                  <div className="muted text-sm" style={{ padding: 24, textAlign: 'center' }}>Loading demand forecast…</div>
                )}

                <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(148,163,184,0.16)', fontSize: 12 }}>
                  <span style={{ color: '#cbd5e1' }}>{forecast?.model || 'Live backend demand estimator'}</span>
                  <span style={{ padding: '3px 9px', borderRadius: 999, background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(52,211,153,0.45)', color: '#6ee7b7', fontWeight: 700, fontSize: 11 }}>
                    State: {forecastState}
                  </span>
                </div>
              </div>
            </div>

            {/* Live MongoDB Atlas Collections Monitor */}
            <div className="sa-dark-card">
              <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(56,189,248,0.18)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Database size={15} color="#5eead4" /> MongoDB Atlas Live
                </div>
                <span style={{ fontSize: 10, fontWeight: 800, color: database?.connected ? '#4ade80' : '#fbbf24' }}>
                  {database?.connected ? '● ONLINE' : 'OFFLINE'}
                </span>
              </div>

              <div style={{ padding: 14, display: 'grid', gap: 8 }}>
                <div className="flex items-center gap-3" style={{ padding: '8px 10px', borderRadius: 12, background: 'rgba(14,165,233,0.12)', border: '1px solid rgba(56,189,248,0.26)' }}>
                  <svg width="58" height="58" viewBox="0 0 64 64" style={{ flexShrink: 0 }}>
                    <circle cx="32" cy="32" r={secR} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" />
                    <circle cx="32" cy="32" r={secR} fill="none" stroke="#34d399" strokeWidth="6" strokeLinecap="round" strokeDasharray={secC} strokeDashoffset={secC * (1 - securityScore / 100)} transform="rotate(-90 32 32)" />
                    <text x="32" y="36" textAnchor="middle" fill="#6ee7b7" fontSize="13.5" fontWeight="800">{securityScore}</text>
                  </svg>
                  <div style={{ fontSize: 11.5 }}>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}><ShieldCheck size={13} color="#34d399" /> {database?.dbName || 'ner_logistics'}</div>
                    <div style={{ color: '#94a3b8', marginTop: 2 }}>{totalDocs} live docs · API {apiLatency ?? '—'}ms</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, maxHeight: 165, overflowY: 'auto' }}>
                  {colEntries.map(([name, count]) => (
                    <div key={name} className="sa-feature-row" style={{ padding: '6px 9px' }}>
                      <span className="mono" style={{ fontSize: 10.5, color: '#cbd5e1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                      <strong className="mono" style={{ fontSize: 11.5, color: '#5eead4' }}>{count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ borderRadius: 18, overflow: 'hidden' }}>
            <div className="card-header" style={{ background: 'linear-gradient(90deg, #eff6ff, #f0fdfa)' }}>
              <div className="card-title"><Megaphone size={16} color="#0284c7" /> Publish System Announcement (Saved to MongoDB)</div>
            </div>
            <form onSubmit={sendAnnouncement} className="card-pad grid grid-3" style={{ gap: 10, alignItems: 'end' }}>
              <div className="field">
                <label>Headline</label>
                <input className="input" required placeholder="e.g. Scheduled Maintenance Window" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} />
              </div>
              <div className="field">
                <label>Message</label>
                <input className="input" required placeholder="Notice for regional teams and drivers" value={annForm.message} onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })} />
              </div>
              <div className="flex gap-2">
                <select className="select" style={{ width: 110 }} value={annForm.type} onChange={(e) => setAnnForm({ ...annForm, type: e.target.value })}>
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="danger">Alert</option>
                </select>
                <button className="btn btn-primary" type="submit" style={{ flex: 1 }}>Publish</button>
              </div>
            </form>
          </div>
        </>
      )}

      {/* Users & Roles CRUD */}
      {tab === 'users' && (
        <div className="grid grid-main-side">
          <div className="card">
            <div className="card-header">
              <div className="card-title"><Users size={16} color="#4f46e5" /> Users &amp; Role Management (MongoDB)</div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Name &amp; Email</th><th>State</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong><div className="text-xs muted">{u.email}</div></td>
                      <td>{u.state}</td>
                      <td>
                        <select className="select" style={{ padding: '4px 8px', fontSize: 12 }} value={u.role} onChange={(e) => changeRole(u, e.target.value)}>
                          {Object.entries(roleMeta).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                        </select>
                      </td>
                      <td><span className={`badge ${u.active ? 'badge-green' : 'badge-red'}`}>{u.active ? 'Active' : 'Suspended'}</span></td>
                      <td>
                        <div className="flex gap-2">
                          {u.id !== user?.id && (
                            <>
                              <button className="btn btn-outline btn-sm" onClick={() => toggleActive(u)}>{u.active ? 'Suspend' : 'Activate'}</button>
                              <button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => removeUser(u)} title="Delete user"><Trash2 size={14} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ alignSelf: 'start' }}>
            <div className="card-header"><div className="card-title"><UserPlus size={16} color="#0f766e" /> Add Platform User</div></div>
            <form onSubmit={addUser} className="card-pad grid" style={{ gap: 10 }}>
              <div className="field"><label>Full Name</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="field"><label>Email</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="field"><label>Role</label><select className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{Object.entries(roleMeta).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
              <div className="field"><label>State</label><select className="select" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>{['Assam', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim'].map((s) => <option key={s}>{s}</option>)}</select></div>
              <button className="btn btn-primary" type="submit">Register User</button>
            </form>
          </div>
        </div>
      )}

      {/* Organization Approvals */}
      {tab === 'orgs' && (
        <div className="card">
          <div className="card-header">
            <div className="card-title"><Building2 size={16} color="#d97706" /> Logistics Companies &amp; Agencies Approval Queue</div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Organization</th><th>Type</th><th>State</th><th>Fleet</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {organizations.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.name}</strong><div className="text-xs muted">{o.contact}</div></td>
                    <td>{o.type}</td>
                    <td>{o.state}</td>
                    <td>{o.fleetSize} vehicles</td>
                    <td><span className={`badge ${o.status === 'approved' ? 'badge-green' : o.status === 'rejected' ? 'badge-red' : 'badge-amber'}`}>{o.status}</span></td>
                    <td>
                      <div className="flex gap-2">
                        {o.status !== 'approved' && (
                          <button className="btn btn-primary btn-sm" onClick={() => setOrgStatus(o.id, 'approved')}><CheckCircle2 size={13} /> Approve</button>
                        )}
                        {o.status !== 'rejected' && (
                          <button className="btn btn-outline btn-sm" onClick={() => setOrgStatus(o.id, 'rejected')}><XCircle size={13} /> Reject</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contact Inquiries from Active Contact Card & Contact Page (MongoDB Atlas) */}
      {tab === 'contacts' && (
        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title"><Mail size={16} color="#0f766e" /> Contact Card &amp; Helpdesk Messages (MongoDB Atlas)</div>
              <span className="badge badge-green">{contactMessages.length} Stored</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>ID</th><th>Sender</th><th>State / Topic</th><th>Message</th><th>Status</th><th>Received</th></tr>
                </thead>
                <tbody>
                  {contactMessages.length === 0 ? (
                    <tr><td colSpan="6" className="muted" style={{ textAlign: 'center', padding: 20 }}>No contact messages yet. Submit the navbar Contact card or Contact page to save directly to MongoDB Atlas.</td></tr>
                  ) : (
                    contactMessages.map((m) => (
                      <tr key={m.id}>
                        <td className="mono text-xs muted">{m.id}</td>
                        <td>
                          <strong>{m.name}</strong>
                          <div className="text-xs muted">{m.email}{m.phone ? ` · ${m.phone}` : ''}</div>
                        </td>
                        <td>
                          <span className="badge badge-blue">{m.state}</span>
                          <div className="text-xs muted" style={{ marginTop: 3 }}>{m.topic}</div>
                        </td>
                        <td style={{ maxWidth: 280, fontSize: 12.5 }}>{m.message}</td>
                        <td>
                          <select
                            className="select"
                            style={{ fontSize: 11.5, padding: '4px 8px', height: 30 }}
                            value={m.status || 'received'}
                            onChange={async (e) => {
                              await api.updateContactMessage(m.id, e.target.value);
                              load();
                            }}
                          >
                            <option value="received">received</option>
                            <option value="in_review">in_review</option>
                            <option value="resolved">resolved</option>
                          </select>
                        </td>
                        <td className="text-xs muted">{m.createdAt ? new Date(m.createdAt).toLocaleString('en-IN') : '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title"><Users size={16} color="#6d28d9" /> Career Applications (MongoDB Atlas)</div>
              <span className="badge badge-blue">{careerApplications.length} Stored</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>ID</th><th>Applicant</th><th>Role</th><th>State / Exp</th><th>Submitted</th></tr></thead>
                <tbody>
                  {careerApplications.length === 0 ? (
                    <tr><td colSpan="5" className="muted" style={{ textAlign: 'center', padding: 18 }}>No career applications yet.</td></tr>
                  ) : (
                    careerApplications.map((a) => (
                      <tr key={a.id}>
                        <td className="mono text-xs muted">{a.id}</td>
                        <td><strong>{a.name}</strong><div className="text-xs muted">{a.email}</div></td>
                        <td><strong>{a.roleTitle}</strong><div className="text-xs muted">{a.roleId}</div></td>
                        <td>{a.state} · {a.experience}</td>
                        <td className="text-xs muted">{a.createdAt ? new Date(a.createdAt).toLocaleString('en-IN') : '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Advisory Subscriptions from Footer Newsletter (MongoDB Atlas) */}
      {tab === 'subs' && (
        <div className="card">
          <div className="card-header">
            <div className="card-title"><Mail size={16} color="#0284c7" /> Road Advisory Subscribers (MongoDB Atlas)</div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Email</th><th>Source</th><th>Subscribed At</th></tr></thead>
              <tbody>
                {subscriptions.length === 0 ? (
                  <tr><td colSpan="4" className="muted" style={{ textAlign: 'center', padding: 20 }}>No subscribers yet. Submit an email in the website footer to save it directly to MongoDB Atlas.</td></tr>
                ) : (
                  subscriptions.map((s) => (
                    <tr key={s.id}>
                      <td className="mono text-xs muted">{s.id}</td>
                      <td><strong>{s.email}</strong></td>
                      <td><span className="badge badge-blue">{s.source || 'footer'}</span></td>
                      <td className="text-xs muted">{s.createdAt ? new Date(s.createdAt).toLocaleString('en-IN') : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Persisted Platform Settings & Application Module Toggles */}
      {tab === 'ai' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header"><div className="card-title"><Settings size={16} color="#4f46e5" /> Risk Threshold Configuration (Persisted)</div></div>
            <div className="card-pad grid" style={{ gap: 14 }}>
              <div className="field">
                <label>High-Risk Landslide / Flood Alert Threshold: <strong>{platformSettings.aiRiskThreshold}/100</strong></label>
                <input type="range" min="45" max="90" value={platformSettings.aiRiskThreshold} onChange={(e) => updateThreshold(e.target.value)} style={{ accentColor: '#4f46e5' }} />
              </div>
              <div className="text-xs muted">
                Anomaly Deviation Trigger: <strong>{platformSettings.anomalyDeviationKm} km</strong> &middot; Auto-Reroute: <strong>{platformSettings.autoRerouteEnabled ? 'Enabled' : 'Disabled'}</strong>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><div className="card-title"><Cpu size={16} color="#0f766e" /> Enable / Disable Modules (MongoDB Atlas)</div></div>
            <div className="card-pad grid" style={{ gap: 9 }}>
              {Object.entries(platformSettings.modules || {}).map(([key, enabled]) => (
                <div key={key} className="flex justify-between items-center" style={{ padding: '8px 11px', borderRadius: 9, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <strong style={{ fontSize: 13, textTransform: 'capitalize' }}>{key.replace(/([A-Z])/g, ' $1')}</strong>
                  <button className={`btn btn-sm ${enabled ? 'btn-primary' : 'btn-outline'}`} onClick={() => toggleModule(key, enabled)}>
                    {enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Security Failed Logins & Audit Logs */}
      {tab === 'security' && (
        <div className="grid grid-main-side">
          <div className="card">
            <div className="card-header"><div className="card-title"><Server size={16} /> System Audit Trail (MongoDB)</div></div>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>ID</th><th>Actor</th><th>Action</th><th>Details</th></tr></thead>
                <tbody>
                  {auditLogs.map((a) => (
                    <tr key={a.id}>
                      <td className="mono text-xs muted">{a.id}</td>
                      <td><strong>{a.actor}</strong></td>
                      <td><span className="badge badge-slate">{a.action}</span></td>
                      <td className="text-xs muted">{a.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ alignSelf: 'start' }}>
            <div className="card-header"><div className="card-title"><ShieldAlert size={16} color="#dc2626" /> Failed Login &amp; Threat Monitor</div></div>
            <div className="card-pad grid" style={{ gap: 10 }}>
              {failedLogins.map((f) => (
                <div key={f.id} style={{ padding: 10, borderRadius: 9, background: '#fef2f2', border: '1px solid #fecaca', fontSize: 12.5 }}>
                  <div className="flex justify-between items-center">
                    <strong className="mono">{f.ip}</strong>
                    <span className={`badge ${f.risk === 'high' ? 'badge-red' : 'badge-amber'}`}>{f.risk}</span>
                  </div>
                  <div className="text-xs muted" style={{ marginTop: 3 }}>{f.email} &middot; {f.reason}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
