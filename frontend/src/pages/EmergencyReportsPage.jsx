import React, { useMemo, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  Download,
  MountainSnow,
  Plus,
  RefreshCw,
  ShieldCheck,
  Siren,
  Users,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../services/api';
import useLiveRefresh from '../hooks/useLiveRefresh';
import { useAuth } from '../context/AuthContext';

function getEmergencyVisual(em, idx) {
  const t = `${em.title} ${em.state}`.toLowerCase();
  if (t.includes('mangan') || t.includes('sikkim')) {
    return {
      theme: 'theme-crimson',
      anim: 'em-slide-right',
      dirLabel: 'Priority Rescue',
      icon: Waves,
    };
  }
  if (t.includes('haflong') || t.includes('dima hasao')) {
    return {
      theme: 'theme-violet',
      anim: 'em-slide-left',
      dirLabel: 'Detour Active',
      icon: Zap,
    };
  }
  if (t.includes('tawang') || t.includes('rainfall')) {
    return {
      theme: 'theme-amber',
      anim: 'em-slide-down',
      dirLabel: 'Weather Watch',
      icon: MountainSnow,
    };
  }
  const fallbackAnims = ['em-slide-right', 'em-slide-left', 'em-slide-down'];
  return {
    theme: 'theme-teal',
    anim: fallbackAnims[idx % fallbackAnims.length],
    dirLabel: 'Active Alert',
    icon: CloudRain,
  };
}

export function EmergenciesPage() {
  const { user } = useAuth();
  const [emergencies, setEmergencies] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [form, setForm] = useState({ title: '', nodeId: 'MGN', severity: 'critical', affectedPopulation: 5000, prioritySupplies: 'Medicines, Dry Rations', notes: '' });
  const [msg, setMsg] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // all | active | critical | resolved
  const [affectedOpen, setAffectedOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState('');

  async function load() {
    setRefreshing(true);
    try {
      const [e, g] = await Promise.all([api.getEmergencies(), api.getGisNetwork(1)]);
      setEmergencies(e.emergencies || []);
      setNodes(g.nodes || []);
      setLastSynced(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  useLiveRefresh(() => { load().catch(() => {}); }, 20000);

  const canManage = ['emergency_team', 'gov_authority', 'admin'].includes(user?.role);

  async function create(e) {
    e.preventDefault();
    await api.createEmergency(form);
    setMsg('Emergency alert broadcast and safe corridor calculated.');
    setForm({ ...form, title: '', notes: '' });
    load();
  }

  async function setStatus(id, status) {
    await api.updateEmergency(id, { status });
    setMsg(`Incident ${id} marked as ${status}.`);
    load();
  }

  function exportCsv() {
    if (!emergencies.length) return;
    const header = ['ID', 'Title', 'State', 'Severity', 'Status', 'AffectedPopulation', 'AssignedTeam', 'SafeCorridor'];
    const rows = emergencies.map((e) => [
      e.id,
      `"${String(e.title || '').replace(/"/g, '""')}"`,
      e.state,
      e.severity,
      e.status,
      e.affectedPopulation || 0,
      `"${String(e.assignedTeam || '').replace(/"/g, '""')}"`,
      `"${(e.safeCorridor || []).join(' -> ')}"`,
    ].join(','));
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ner-emergencies-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalAffected = emergencies.reduce((s, e) => s + Number(e.affectedPopulation || 0), 0);
  const criticalCount = emergencies.filter((e) => e.severity === 'critical').length;
  const activeCount = emergencies.filter((e) => e.status !== 'resolved').length;

  const visibleEmergencies = useMemo(() => {
    if (filterMode === 'active') return emergencies.filter((e) => e.status !== 'resolved');
    if (filterMode === 'critical') return emergencies.filter((e) => e.severity === 'critical');
    if (filterMode === 'resolved') return emergencies.filter((e) => e.status === 'resolved');
    return emergencies;
  }, [emergencies, filterMode]);

  return (
    <div className="grid" style={{ gap: 16 }}>
      {/* Clean Interactive Emergency Ops Command Banner */}
      <div className="em-banner" style={{ position: 'relative', overflow: 'hidden' }}>
        <div>
          <div className="flex items-center gap-2 text-xs" style={{ color: '#fda4af', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
            <Siren size={14} /> Live Disaster Response &amp; Rescue Command
          </div>
          <h2 style={{ fontSize: 21, fontWeight: 800, marginTop: 3 }}>Emergency Response &amp; Rescue Logistics</h2>
          <div className="text-xs" style={{ color: '#cbd5e1', marginTop: 3 }}>
            Click any live metric card to filter incidents or inspect affected population{lastSynced ? ` · Synced ${lastSynced}` : ''}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            className="em-stat-pill"
            onClick={() => setFilterMode((m) => (m === 'active' ? 'all' : 'active'))}
            style={{
              cursor: 'pointer',
              border: filterMode === 'active' ? '2px solid #5eead4' : undefined,
              background: filterMode === 'active' ? 'rgba(20,184,166,0.28)' : undefined,
            }}
            title="Click to filter Active Alerts"
          >
            <strong>{activeCount}</strong>
            <span>Active Alerts {filterMode === 'active' ? '✓' : ''}</span>
          </button>

          <button
            type="button"
            className="em-stat-pill"
            onClick={() => setFilterMode((m) => (m === 'critical' ? 'all' : 'critical'))}
            style={{
              cursor: 'pointer',
              border: filterMode === 'critical' ? '2px solid #fb7185' : undefined,
              background: filterMode === 'critical' ? 'rgba(225,29,72,0.32)' : undefined,
            }}
            title="Click to filter Critical Alerts"
          >
            <strong style={{ color: '#fda4af' }}>{criticalCount}</strong>
            <span>Critical {filterMode === 'critical' ? '✓' : ''}</span>
          </button>

          <button
            type="button"
            className="em-stat-pill"
            onClick={() => setAffectedOpen(true)}
            style={{ cursor: 'pointer' }}
            title="Click to open Affected Population Breakdown"
          >
            <strong style={{ color: '#fde047' }}>~{totalAffected.toLocaleString()}</strong>
            <span>Affected →</span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.14)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.28)', fontWeight: 700, borderRadius: 999 }}
            onClick={() => load().catch(() => {})}
            disabled={refreshing}
          >
            <RefreshCw size={13} className={refreshing ? 'hl-spin' : ''} /> {refreshing ? 'Syncing…' : 'Refresh'}
          </button>

          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#ffffff', color: '#0f172a', fontWeight: 700, borderRadius: 999 }}
            onClick={exportCsv}
          >
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      {filterMode !== 'all' && (
        <div className="flex items-center justify-between" style={{ padding: '8px 14px', borderRadius: 10, background: '#f1f5f9', border: '1px solid #cbd5e1', fontSize: 12.5 }}>
          <span>Showing <strong>{visibleEmergencies.length}</strong> incident{visibleEmergencies.length === 1 ? '' : 's'} filtered by <strong>{filterMode}</strong>.</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setFilterMode('all')}>Show All ({emergencies.length})</button>
        </div>
      )}

      {msg && <div style={{ padding: '10px 14px', borderRadius: 9, background: '#dcfce7', color: '#15803d', fontSize: 13, fontWeight: 600 }}>{msg}</div>}

      <div className="grid grid-main-side">
        <div className="em-list-clip">
          {visibleEmergencies.length === 0 ? (
            <div className="card card-pad muted" style={{ textAlign: 'center' }}>No emergency alerts match this filter.</div>
          ) : visibleEmergencies.map((em, idx) => {
            const vis = getEmergencyVisual(em, idx);
            const Icon = vis.icon;
            return (
              <div key={em.id} className={`em-card ${vis.theme} ${vis.anim}`}>
                <div className="em-sheen" aria-hidden="true" />
                <div className="flex justify-between items-start flex-wrap gap-3" style={{ position: 'relative', zIndex: 1 }}>
                  <div className="flex items-start gap-3" style={{ minWidth: 0, flex: 1 }}>
                    <div className="em-icon-badge">
                      <Icon size={20} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="mono text-xs" style={{ fontWeight: 700, color: 'var(--em-accent)' }}>{em.id} · {em.state}</span>
                        <span className="em-dir-pill">{vis.dirLabel}</span>
                      </div>
                      <h3 style={{ fontSize: 17, fontWeight: 800, marginTop: 4, color: '#0f172a', letterSpacing: '-0.02em' }}>{em.title}</h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="em-sev-pill">{em.severity}</span>
                    <span className={`badge ${em.status === 'resolved' ? 'badge-green' : 'badge-blue'}`} style={{ textTransform: 'uppercase', fontSize: 10.5 }}>{em.status}</span>
                  </div>
                </div>

                <div className="text-sm" style={{ marginTop: 10, color: '#334155', lineHeight: 1.5, position: 'relative', zIndex: 1 }}>
                  {em.notes}
                </div>

                <div className="em-meta-grid" style={{ position: 'relative', zIndex: 1 }}>
                  <div><span className="muted">Affected:</span> <strong>~{em.affectedPopulation.toLocaleString()}</strong></div>
                  <div><span className="muted">Unit:</span> <strong>{em.assignedTeam}</strong></div>
                  <div><span className="muted">Supplies:</span> <strong>{em.prioritySupplies.join(', ')}</strong></div>
                  <div><span className="muted">Safe Corridor:</span> <strong className="mono" style={{ color: 'var(--em-accent)' }}>{em.safeCorridor?.join(' → ') || 'Air-drop Standby'}</strong></div>
                </div>

                {canManage && em.status !== 'resolved' && (
                  <div className="flex gap-2" style={{ marginTop: 12, position: 'relative', zIndex: 1 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setStatus(em.id, 'responding')}>Mark Responding</button>
                    <button className="btn btn-primary btn-sm" onClick={() => setStatus(em.id, 'resolved')}>Mark Resolved</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="card" style={{ alignSelf: 'start', borderRadius: 18, overflow: 'hidden', border: '1.5px solid #fecdd3' }}>
          <div className="card-header" style={{ background: 'linear-gradient(125deg, #fff1f2 0%, #fef2f2 100%)', borderBottom: '1px solid #fecdd3' }}>
            <div className="card-title" style={{ color: '#9f1239' }}><AlertTriangle size={16} color="#e11d48" /> Declare Emergency Alert</div>
          </div>
          {canManage ? (
            <form onSubmit={create} className="card-pad grid" style={{ gap: 11 }}>
              <div className="field">
                <label>Incident Title</label>
                <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Flash Flood — Dhemaji Sector" />
              </div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label>Affected Location</label>
                  <select className="select" value={form.nodeId} onChange={(e) => setForm({ ...form, nodeId: e.target.value })}>
                    {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Severity</label>
                  <select className="select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Estimated Affected Population</label>
                <input className="input" type="number" value={form.affectedPopulation} onChange={(e) => setForm({ ...form, affectedPopulation: e.target.value })} />
              </div>
              <div className="field">
                <label>Priority Supplies (comma separated)</label>
                <input className="input" value={form.prioritySupplies} onChange={(e) => setForm({ ...form, prioritySupplies: e.target.value })} />
              </div>
              <div className="field">
                <label>Response Notes</label>
                <textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <button className="btn btn-danger" type="submit"><Plus size={14} /> Broadcast Emergency</button>
            </form>
          ) : (
            <div className="card-pad muted text-sm">Switch to Emergency Response Team, Gov Authority, or Admin to declare alerts.</div>
          )}
        </div>
      </div>

      {/* Interactive Affected Population Breakdown Modal */}
      {affectedOpen && (
        <div className="modal-backdrop" style={{ zIndex: 150 }} onClick={() => setAffectedOpen(false)}>
          <div className="modal-box" style={{ maxWidth: 580 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header" style={{ background: 'linear-gradient(125deg, #450a0a 0%, #991b1b 100%)', color: '#ffffff', borderBottom: '3px solid #fde047' }}>
              <div className="card-title" style={{ color: '#ffffff' }}>
                <Users size={17} /> Affected Population Breakdown (~{totalAffected.toLocaleString()})
              </div>
              <button type="button" className="btn btn-ghost btn-sm" style={{ color: '#ffffff' }} onClick={() => setAffectedOpen(false)} aria-label="Close modal">
                <X size={16} />
              </button>
            </div>
            <div className="card-pad grid" style={{ gap: 11, maxHeight: '68vh', overflowY: 'auto' }}>
              {[...emergencies]
                .sort((a, b) => Number(b.affectedPopulation || 0) - Number(a.affectedPopulation || 0))
                .map((em) => {
                  const pop = Number(em.affectedPopulation || 0);
                  const pct = totalAffected ? Math.round((pop / totalAffected) * 100) : 0;
                  return (
                    <div key={em.id} style={{ padding: 12, borderRadius: 11, border: '1px solid #fecaca', background: '#fef2f2', display: 'grid', gap: 6 }}>
                      <div className="flex justify-between items-center gap-2 flex-wrap">
                        <div>
                          <span className="mono text-xs" style={{ color: '#991b1b', fontWeight: 700 }}>{em.id} · {em.state}</span>
                          <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>{em.title}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <strong style={{ fontSize: 16, color: '#b91c1c' }}>~{pop.toLocaleString()}</strong>
                          <div className="text-xs muted">{pct}% of total</div>
                        </div>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%`, background: em.severity === 'critical' ? '#dc2626' : '#ea580c' }} />
                      </div>
                      <div className="flex justify-between items-center gap-2 text-xs muted">
                        <span>Team: <strong>{em.assignedTeam || 'Pending'}</strong></span>
                        <span>Supplies: {(em.prioritySupplies || []).join(', ')}</span>
                      </div>
                    </div>
                  );
                })}
              <div className="flex justify-end gap-2">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setAffectedOpen(false)}>Close</button>
                <button type="button" className="btn btn-primary btn-sm" onClick={exportCsv}><Download size={13} /> Export CSV</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ReportsPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [msg, setMsg] = useState('');

  async function load() {
    const res = await api.getReports();
    setReports(res.reports);
  }
  useEffect(() => {
    load().catch(console.error);
  }, []);

  useLiveRefresh(() => { load().catch(() => {}); }, 20000);

  const canVerify = ['gov_authority', 'emergency_team', 'admin'].includes(user?.role);

  async function update(id, payload, text) {
    await api.updateReport(id, payload);
    setMsg(text);
    load();
  }

  return (
    <>
      {msg && <div style={{ padding: '10px 14px', borderRadius: 9, background: '#dcfce7', color: '#15803d', fontSize: 13 }}>{msg}</div>}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><ShieldCheck size={16} color="#0284c7" /> Field & Citizen Road Blockage Reports</div>
            <div className="card-sub">Verifying or resolving a report dynamically updates the AI Route Optimizer road graph!</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>ID</th><th>Location & Issue</th><th>Severity</th><th>Status</th><th>Reported By</th><th>Action</th></tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="mono"><strong>{r.id}</strong></td>
                  <td>
                    <strong>{r.location}</strong> <span className="muted text-xs">({r.state})</span>
                    <div className="text-xs muted">{r.description}</div>
                  </td>
                  <td>
                    <span className={`badge ${r.severity === 'critical' ? 'badge-red' : r.severity === 'high' ? 'badge-amber' : 'badge-blue'}`}>
                      {r.type.replace('_', ' ')} · {r.severity}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${r.status === 'resolved' ? 'badge-green' : r.verified ? 'badge-red' : 'badge-amber'}`}>
                      {r.status === 'resolved' ? 'Cleared' : r.verified ? 'Verified' : 'Unverified'}
                    </span>
                  </td>
                  <td className="text-xs muted">{r.reportedBy}</td>
                  <td>
                    {canVerify && r.status !== 'resolved' && (
                      <div className="flex gap-2">
                        {!r.verified && (
                          <button className="btn btn-outline btn-sm" onClick={() => update(r.id, { verified: true }, `Verified ${r.id}`)}>
                            Verify
                          </button>
                        )}
                        <button className="btn btn-primary btn-sm" onClick={() => update(r.id, { status: 'resolved', updateEdgeStatus: 'clear' }, `Marked ${r.id} cleared & reopened road.`)}>
                          <CheckCircle2 size={13} /> Clear Road
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
