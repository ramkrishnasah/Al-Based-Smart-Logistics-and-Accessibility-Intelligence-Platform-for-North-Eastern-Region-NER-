import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  MountainSnow,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Siren,
  Waves,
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
      dirLabel: '← Slides from Right',
      icon: Waves,
    };
  }
  if (t.includes('haflong') || t.includes('dima hasao')) {
    return {
      theme: 'theme-violet',
      anim: 'em-slide-left',
      dirLabel: 'Slides from Left →',
      icon: Zap,
    };
  }
  if (t.includes('tawang') || t.includes('rainfall')) {
    return {
      theme: 'theme-amber',
      anim: 'em-slide-down',
      dirLabel: 'Slides from Below ↑',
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

const HOLD_SECONDS = 120; // 2 minutes hold after sliding in

export function EmergenciesPage() {
  const { user } = useAuth();
  const [emergencies, setEmergencies] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [form, setForm] = useState({ title: '', nodeId: 'MGN', severity: 'critical', affectedPopulation: 5000, prioritySupplies: 'Medicines, Dry Rations', notes: '' });
  const [msg, setMsg] = useState('');
  const [animCycle, setAnimCycle] = useState(0);
  const [autoReplay, setAutoReplay] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(HOLD_SECONDS);

  async function load() {
    const [e, g] = await Promise.all([api.getEmergencies(), api.getGisNetwork(1)]);
    setEmergencies(e.emergencies);
    setNodes(g.nodes);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  useLiveRefresh(() => { load().catch(() => {}); }, 20000);

  // Live 2-minute hold countdown: cards slide in on load, stay steady for 2 mins, then slide in again automatically
  useEffect(() => {
    if (!autoReplay) return undefined;
    const ticker = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setAnimCycle((c) => c + 1);
          return HOLD_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(ticker);
  }, [autoReplay]);

  function replayNow() {
    setAnimCycle((c) => c + 1);
    setSecondsLeft(HOLD_SECONDS);
  }

  const mm = Math.floor(secondsLeft / 60);
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const holdProgressPct = Math.round(((HOLD_SECONDS - secondsLeft) / HOLD_SECONDS) * 100);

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
    load();
  }

  const totalAffected = emergencies.reduce((s, e) => s + Number(e.affectedPopulation || 0), 0);
  const criticalCount = emergencies.filter((e) => e.severity === 'critical').length;
  const activeCount = emergencies.filter((e) => e.status !== 'resolved').length;

  return (
    <div className="grid" style={{ gap: 16 }}>
      {/* Attractive Emergency Ops Command Banner */}
      <div className="em-banner" style={{ position: 'relative', overflow: 'hidden' }}>
        <div>
          <div className="flex items-center gap-2 text-xs" style={{ color: '#fda4af', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
            <Siren size={14} /> Live Disaster Response &amp; Rescue Command
          </div>
          <h2 style={{ fontSize: 21, fontWeight: 800, marginTop: 3 }}>Emergency Response &amp; Rescue Logistics</h2>
          <div className="text-xs" style={{ color: '#cbd5e1', marginTop: 2 }}>
            Auto-slides on entry (Right · Left · Below) · Holds all 3 cards for <strong>2 min</strong> ·{' '}
            <strong className="mono" style={{ color: '#fde047' }}>
              {autoReplay ? `Next slide in ${mm}:${ss}` : 'Auto-cycle paused'}
            </strong>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="em-stat-pill">
            <strong>{activeCount}</strong>
            <span>Active Alerts</span>
          </div>
          <div className="em-stat-pill">
            <strong style={{ color: '#fda4af' }}>{criticalCount}</strong>
            <span>Critical</span>
          </div>
          <div className="em-stat-pill">
            <strong style={{ color: '#fde047' }}>~{totalAffected.toLocaleString()}</strong>
            <span>Affected</span>
          </div>
          <div className="em-stat-pill" style={{ background: 'rgba(16,185,129,0.2)', borderColor: 'rgba(52,211,153,0.45)' }}>
            <strong className="mono" style={{ color: '#6ee7b7' }}>{mm}:{ss}</strong>
            <span>Hold Timer</span>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#ffffff', color: '#0f172a', fontWeight: 700, borderRadius: 999 }}
            onClick={replayNow}
          >
            <RotateCcw size={13} /> Replay Slide
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{
              background: autoReplay ? '#10b981' : 'rgba(255,255,255,0.14)',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.28)',
              fontWeight: 700,
              borderRadius: 999,
            }}
            onClick={() => setAutoReplay((v) => !v)}
          >
            {autoReplay ? <Pause size={13} /> : <Play size={13} />}
            {autoReplay ? 'Live 2m ON' : 'Paused'}
          </button>
        </div>

        {/* Smooth 2-minute cycle progress indicator along bottom of banner */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 4,
            background: 'rgba(255,255,255,0.14)',
          }}
        >
          <div
            style={{
              width: `${holdProgressPct}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #34d399, #fde047, #fb7185)',
              transition: 'width 0.9s linear',
            }}
          />
        </div>
      </div>

      {msg && <div style={{ padding: '10px 14px', borderRadius: 9, background: '#dcfce7', color: '#15803d', fontSize: 13, fontWeight: 600 }}>{msg}</div>}

      <div className="grid grid-main-side">
        <div key={animCycle} className="em-list-clip">
          {emergencies.map((em, idx) => {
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
