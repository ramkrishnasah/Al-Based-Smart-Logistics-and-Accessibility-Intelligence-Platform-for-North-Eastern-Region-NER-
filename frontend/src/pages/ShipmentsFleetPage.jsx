import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  Hourglass,
  IndianRupee,
  Package,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  Route,
  Search,
  ShieldAlert,
  TrendingUp,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import useLiveRefresh from '../hooks/useLiveRefresh';
import { useAuth } from '../context/AuthContext';
import { BarChart } from '../components/Charts';

export default function ShipmentsFleetPage({ initialTab = 'shipments' }) {
  const { user, openAuthDrawer } = useAuth();
  const [tab, setTab] = useState(initialTab); // shipments | routes | fleet | delivery | analytics

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const [shipments, setShipments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [showCreate, setShowCreate] = useState(false);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [podTarget, setPodTarget] = useState(null);
  const [podForm, setPodForm] = useState({ receiverName: '', notes: 'Delivered intact', proofRef: '', outcome: 'delivered' });

  const [form, setForm] = useState({
    title: '',
    category: 'medical',
    priority: 'high',
    origin: 'GHY',
    destination: 'IMP',
    weightKg: 1800,
    volumeM3: 12,
    docRef: '',
    customerName: '',
    vehicleId: '',
    driverId: '',
    routeMode: 'safest',
  });
  const [vehForm, setVehForm] = useState({
    regNo: '',
    type: 'Medium Carrier (8T)',
    driverId: '',
    state: 'Assam',
    nextService: '2027-02-20',
    insuranceValid: true,
  });

  // Mini Route Planner state
  const [rpFrom, setRpFrom] = useState('GHY');
  const [rpTo, setRpTo] = useState('SIL');
  const [rpResults, setRpResults] = useState([]);

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // 3D Auto-Rotating KPI Deck (rotates smoothly, then holds for 15s so numbers stay readable + hover 3D tilt stays live)
  const DECK_HOLD_SEC = 15;
  const [spinCycle, setSpinCycle] = useState(0);
  const [isSpinning, setIsSpinning] = useState(true);
  const [autoSpin, setAutoSpin] = useState(true);
  const [spinCountdown, setSpinCountdown] = useState(DECK_HOLD_SEC);

  // Release `.is-spinning` right after staggered 3D flip finishes so `:hover` 3D tilt works cleanly
  useEffect(() => {
    setIsSpinning(true);
    const done = setTimeout(() => setIsSpinning(false), 1850);
    return () => clearTimeout(done);
  }, [spinCycle]);

  useEffect(() => {
    if (!autoSpin) return undefined;
    const t = setInterval(() => {
      setSpinCountdown((prev) => {
        if (prev <= 1) {
          setSpinCycle((c) => c + 1);
          return DECK_HOLD_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [autoSpin]);

  function replayDeckSpin() {
    setSpinCycle((c) => c + 1);
    setSpinCountdown(DECK_HOLD_SEC);
  }

  async function loadAll() {
    const [sRes, fRes, gRes] = await Promise.all([
      api.getShipments(`?status=${statusFilter}&search=${encodeURIComponent(search)}`),
      api.getFleet(),
      api.getGisNetwork(1),
    ]);
    setShipments(sRes.shipments);
    setVehicles(fRes.vehicles);
    setDrivers(fRes.drivers);
    setNodes(gRes.nodes);
  }

  useEffect(() => {
    loadAll().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  useLiveRefresh(() => { loadAll().catch(() => {}); }, 20000);

  async function compareRoutes() {
    const modes = ['safest', 'balanced', 'fastest', 'shortest'];
    const out = await Promise.all(
      modes.map((m) => api.optimizeRoute({ from: rpFrom, to: rpTo, mode: m, algorithm: 'astar' }).then((r) => ({ mode: m, ...r })))
    );
    setRpResults(out);
  }

  useEffect(() => {
    if (tab === 'routes' && rpFrom !== rpTo) compareRoutes().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, rpFrom, rpTo]);

  const canManage = ['logistics_manager', 'emergency_team', 'warehouse_manager', 'admin'].includes(user?.role);

  function guardManage() {
    if (!canManage) {
      setErr('Sign in as Logistics Manager (logistics@ner.gov.in / ner123) or Admin to perform this action.');
      openAuthDrawer('login');
      return false;
    }
    return true;
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!guardManage()) return;
    setErr('');
    try {
      const res = await api.createShipment(form);
      setMsg(`Created ${res.shipment.id} (${res.shipment.trackingCode}) · Route: ${res.shipment.routePath.join(' → ')}`);
      setShowCreate(false);
      setForm({ ...form, title: '', customerName: '', docRef: '' });
      loadAll();
    } catch (error) {
      setErr(error.message);
    }
  }

  async function handleRegisterVehicle(e) {
    e.preventDefault();
    if (!guardManage()) return;
    setErr('');
    try {
      const res = await api.registerVehicle(vehForm);
      setMsg(`Registered vehicle ${res.vehicle.regNo} (${res.vehicle.type}).`);
      setShowAddVehicle(false);
      setVehForm({ ...vehForm, regNo: '' });
      loadAll();
    } catch (error) {
      setErr(error.message);
    }
  }

  async function submitPod(e) {
    e.preventDefault();
    if (!user) {
      openAuthDrawer('login');
      return;
    }
    await api.capturePod(podTarget.id, podForm);
    setMsg(`Captured POD for ${podTarget.id} (${podForm.outcome}).`);
    setPodTarget(null);
    loadAll();
  }

  async function simulateTick() {
    if (!user) {
      openAuthDrawer('login');
      return;
    }
    await api.simulateFleetTick();
    setMsg('Simulated live GPS telemetry tick across all active vehicles.');
    loadAll();
  }

  function exportCsv() {
    const header = 'ID,TrackingCode,Title,Origin,Destination,WeightKg,Priority,Status,ProgressPct\n';
    const rows = shipments.map((s) =>
      `"${s.id}","${s.trackingCode}","${s.title}","${s.originName}","${s.destinationName}",${s.weightKg},"${s.priority}","${s.status}",${s.progressPct}`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ner-shipments-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  // Computed 10 Dashboard Widgets
  const stats = useMemo(() => {
    const total = shipments.length;
    const pending = shipments.filter((s) => s.status === 'pending').length;
    const inTransit = shipments.filter((s) => s.status === 'in_transit').length;
    const delivered = shipments.filter((s) => s.status === 'delivered').length;
    const delayed = shipments.filter((s) => s.status === 'delayed').length;
    const availVeh = vehicles.filter((v) => v.status === 'available').length;
    const successRate = total ? Math.round(((delivered + inTransit) / Math.max(1, total - pending)) * 100) : 0;
    const opEx = shipments.reduce((sum, s) => sum + Math.round((s.weightKg || 1000) * 1.45), 0);
    const etaList = shipments.filter((s) => Number(s.etaMinutes) > 0);
    const avgDeliveryHrs = etaList.length
      ? +(etaList.reduce((sum, s) => sum + Number(s.etaMinutes), 0) / etaList.length / 60).toFixed(1)
      : 0;
    return {
      total,
      pending,
      inTransit,
      delivered,
      delayed,
      availVeh,
      driverAvail: drivers.filter((d) => d.active).length,
      successRate: Math.min(100, successRate),
      avgDeliveryHrs,
      opEx,
    };
  }, [shipments, vehicles, drivers]);

  return (
    <>
      {/* 10 Logistics Company Dashboard Widgets — Fresh Boutique Colors + 3D Rotate & Hold Deck */}
      <div className="grid" style={{ gap: 10 }}>
        <div className="sf3d-toolbar">
          <div className="flex items-center gap-2 flex-wrap">
            <RotateCw size={15} color="#f472b6" />
            <strong style={{ fontSize: 13 }}>3D Fleet Telemetry Deck</strong>
            <span className="text-xs" style={{ color: '#cbd5e1' }}>
              10 fresh boutique hues · auto-rotates &amp; holds 15s ·{' '}
              <strong className="mono" style={{ color: '#fde047' }}>
                {autoSpin ? `Next spin in ${spinCountdown}s` : 'Paused'}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#ffffff', color: '#1e1b4b', fontWeight: 700, borderRadius: 999, padding: '4px 12px' }}
              onClick={replayDeckSpin}
            >
              <RotateCw size={12} /> Replay 3D Spin
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{
                background: autoSpin ? '#c026d3' : 'rgba(255,255,255,0.16)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.28)',
                fontWeight: 700,
                borderRadius: 999,
                padding: '4px 12px',
              }}
              onClick={() => setAutoSpin((v) => !v)}
            >
              {autoSpin ? <Pause size={12} /> : <Play size={12} />}
              {autoSpin ? 'Auto 3D ON' : 'Paused'}
            </button>
          </div>
        </div>

        <div key={spinCycle} className="sf3d-grid">
          {[
            { cls: 'sf-bronze', label: 'Total Shipments', val: stats.total, meta: 'All active & completed', icon: Package },
            { cls: 'sf-pewter', label: 'Pending', val: stats.pending, meta: 'Awaiting dispatch', icon: Hourglass },
            { cls: 'sf-cerulean', label: 'In-Transit', val: stats.inTransit, meta: 'Live GPS moving', icon: Truck },
            { cls: 'sf-pistachio', label: 'Delivered', val: stats.delivered, meta: 'Confirmed POD', icon: CheckCircle2 },
            { cls: 'sf-wine', label: 'Delayed', val: stats.delayed, meta: 'Weather / blockage', icon: ShieldAlert },
            { cls: 'sf-periwinkle', label: 'Available Vehicles', val: `${stats.availVeh}/${vehicles.length}`, meta: 'Ready for assignment', icon: Route },
            { cls: 'sf-rosequartz', label: 'Driver Availability', val: stats.driverAvail, meta: 'Active certified drivers', icon: UserCheck },
            { cls: 'sf-peacock', label: 'Delivery Success', val: `${stats.successRate}%`, meta: 'On-track SLA rate', icon: TrendingUp },
            { cls: 'sf-champagne', label: 'Avg Delivery Time', val: `${stats.avgDeliveryHrs}h`, meta: 'NER hill/plain blend', icon: Clock },
            { cls: 'sf-plum', label: 'Operational Cost', val: `₹${(stats.opEx / 1000).toFixed(1)}k`, meta: 'Estimated freight spend', icon: IndianRupee },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="sf3d-wrap">
                <div
                  className={`sf3d-card ${card.cls} ${isSpinning ? 'is-spinning' : ''}`}
                  style={{ '--sf-delay': `${i * 75}ms` }}
                >
                  <span className="sf3d-gloss" aria-hidden="true" />
                  <div className="sf3d-head">
                    <span className="sf3d-label">{card.label}</span>
                    <span className="sf3d-icon"><Icon size={15} strokeWidth={2.3} /></span>
                  </div>
                  <div className="sf3d-val">{card.val}</div>
                  <div className="sf3d-meta">{card.meta}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Tabs + Actions */}
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="tabs">
          <button className={`tab-btn ${tab === 'shipments' ? 'active' : ''}`} onClick={() => setTab('shipments')}>Shipments</button>
          <button className={`tab-btn ${tab === 'routes' ? 'active' : ''}`} onClick={() => setTab('routes')}><Route size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />Route Planner</button>
          <button className={`tab-btn ${tab === 'fleet' ? 'active' : ''}`} onClick={() => setTab('fleet')}><Activity size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />Fleet & Docs</button>
          <button className={`tab-btn ${tab === 'delivery' ? 'active' : ''}`} onClick={() => setTab('delivery')}><ClipboardCheck size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />Delivery & POD</button>
          <button className={`tab-btn ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}><BarChart3 size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />Analytics</button>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button className="btn btn-outline btn-sm" onClick={exportCsv}><Download size={13} /> Export CSV</button>
          <button className="btn btn-outline btn-sm" onClick={simulateTick}><RefreshCw size={13} /> GPS Tick</button>
          <button className="btn btn-outline btn-sm" onClick={() => setShowAddVehicle(true)}><Truck size={13} /> Register Vehicle</button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}><Plus size={14} /> Create Shipment</button>
        </div>
      </div>

      {msg && <div style={{ padding: '10px 14px', borderRadius: 9, background: '#dcfce7', color: '#15803d', fontSize: 13 }}>{msg}</div>}
      {err && <div className="alert-banner">{err}</div>}

      {/* A. Shipments Management */}
      {tab === 'shipments' && (
        <div className="card">
          <div className="card-header flex-wrap">
            <div className="flex gap-2 items-center" style={{ flex: 1, minWidth: 220 }}>
              <Search size={15} color="#64748b" />
              <input className="input" style={{ maxWidth: 320 }} placeholder="Search ID, tracking code, cargo…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadAll()} />
              <button className="btn btn-outline btn-sm" onClick={loadAll}>Filter</button>
            </div>
            <select className="select" style={{ width: 170 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_transit">In Transit</option>
              <option value="delayed">Delayed</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID / Code</th><th>Commodity & Recipient</th><th>AI Route</th><th>Priority</th><th>Progress</th><th>Status</th><th>POD</th></tr></thead>
              <tbody>
                {shipments.map((s) => (
                  <tr key={s.id}>
                    <td><strong className="mono">{s.id}</strong><div className="text-xs muted mono">{s.trackingCode}</div></td>
                    <td><strong>{s.title}</strong><div className="text-xs muted">{s.customerName} · {s.weightKg.toLocaleString()} kg</div></td>
                    <td className="text-xs"><strong>{s.routePathNames.join(' → ')}</strong><div className="muted">{s.routeMode} {s.vehicle ? `· ${s.vehicle.regNo}` : ''}</div></td>
                    <td><span className={`badge ${s.priority === 'critical' ? 'badge-red' : s.priority === 'high' ? 'badge-amber' : 'badge-slate'}`}>{s.priority}</span></td>
                    <td style={{ minWidth: 105 }}>
                      <div className="text-xs" style={{ marginBottom: 3 }}>{s.progressPct}%</div>
                      <div className="progress-track"><div className="progress-fill" style={{ width: `${s.progressPct}%`, background: s.status === 'delivered' ? '#16a34a' : s.status === 'delayed' ? '#d97706' : '#0284c7' }} /></div>
                    </td>
                    <td><span className={`badge ${s.status === 'delivered' ? 'badge-green' : s.status === 'delayed' ? 'badge-amber' : s.status === 'in_transit' ? 'badge-blue' : 'badge-slate'}`}>{s.status.replace('_', ' ')}</span></td>
                    <td>
                      {s.status !== 'delivered' ? (
                        <button className="btn btn-outline btn-sm" onClick={() => { setPodTarget(s); setPodForm({ receiverName: s.customerName, notes: 'Received intact', proofRef: `POD-${s.id.slice(-3)}`, outcome: 'delivered' }); }}>
                          Capture POD
                        </button>
                      ) : <span className="badge badge-green">Signed</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* B. Route Planning Comparison */}
      {tab === 'routes' && (
        <div className="card">
          <div className="card-header flex-wrap">
            <div>
              <div className="card-title"><Route size={16} color="#0f766e" /> Multi-Option Route & Cost Comparison</div>
              <div className="card-sub">Compare distance, AI ETA, estimated INR cost, and corridor risk</div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <select className="select" style={{ width: 170 }} value={rpFrom} onChange={(e) => setRpFrom(e.target.value)}>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>
              <select className="select" style={{ width: 170 }} value={rpTo} onChange={(e) => setRpTo(e.target.value)}>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select>
              <button className="btn btn-primary btn-sm" onClick={compareRoutes}>Compare</button>
            </div>
          </div>
          <div className="card-pad grid grid-2" style={{ gap: 12 }}>
            {rpResults.map((r) => (
              <div key={r.mode} style={{ padding: 14, borderRadius: 12, border: '1px solid #e2e8f0', background: r.mode === 'safest' ? '#f0fdfa' : '#f8fafc' }}>
                <div className="flex justify-between items-center">
                  <strong style={{ textTransform: 'uppercase', fontSize: 13 }}>{r.mode} Strategy</strong>
                  {r.primary ? <span className={`badge ${r.primary.avgRisk >= 60 ? 'badge-amber' : 'badge-green'}`}>Risk {r.primary.avgRisk}/100</span> : <span className="badge badge-red">Blocked</span>}
                </div>
                {r.primary ? (
                  <>
                    <div style={{ fontWeight: 700, marginTop: 6, color: '#0f766e' }}>{r.primary.pathNames.join(' → ')}</div>
                    <div className="flex gap-4 text-xs muted" style={{ marginTop: 8 }}>
                      <span>Distance: <strong>{r.primary.totalDistanceKm} km</strong></span>
                      <span>ETA: <strong>{(r.primary.totalAiMinutes / 60).toFixed(1)} hrs</strong></span>
                      <span>Est. Cost: <strong>₹{Math.round(r.primary.estimatedFuelLiters * 94).toLocaleString()}</strong></span>
                    </div>
                  </>
                ) : <div className="text-xs muted" style={{ marginTop: 6 }}>{r.alert}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* C. Fleet & Documents */}
      {tab === 'fleet' && (
        <div className="card">
          <div className="card-header"><div className="card-title"><Truck size={16} color="#0284c7" /> Fleet Register, Documents, Maintenance & Anomaly Flags</div></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Vehicle</th><th>Driver</th><th>Status</th><th>Fuel</th><th>Next Service</th><th>Docs</th><th>AI Anomaly</th></tr></thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td><strong className="mono">{v.regNo}</strong><div className="text-xs muted">{v.id} · {v.type}</div></td>
                    <td>{v.driverName}</td>
                    <td><span className={`badge ${v.status === 'in_transit' ? 'badge-blue' : v.status === 'stopped' ? 'badge-amber' : 'badge-green'}`}>{v.status.replace('_', ' ')}</span></td>
                    <td><strong>{v.fuelPct}%</strong></td>
                    <td className="mono text-xs">{v.nextService || '2027-02-15'}</td>
                    <td><span className="badge badge-teal"><FileText size={10} /> {v.insuranceValid === false ? 'Renewal' : 'Valid'}</span></td>
                    <td>
                      <span className={`badge ${v.anomaly?.severity === 'critical' ? 'badge-red' : v.anomaly?.severity === 'warning' ? 'badge-amber' : 'badge-green'}`}>
                        {v.anomaly?.isAnomaly ? `Alert ${v.anomaly.anomalyScore}` : 'Normal'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* D. Delivery & Proof of Delivery */}
      {tab === 'delivery' && (
        <div className="card">
          <div className="card-header"><div className="card-title"><ClipboardCheck size={16} color="#16a34a" /> Delivery Progress, Failed Deliveries & Proof of Delivery (POD)</div></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Shipment</th><th>Recipient</th><th>Status</th><th>POD Record</th><th>Action</th></tr></thead>
              <tbody>
                {shipments.map((s) => (
                  <tr key={s.id}>
                    <td><strong className="mono">{s.id}</strong><div className="text-xs muted">{s.title}</div></td>
                    <td>{s.customerName}</td>
                    <td><span className={`badge ${s.status === 'delivered' ? 'badge-green' : s.status === 'delayed' ? 'badge-amber' : 'badge-blue'}`}>{s.status.replace('_', ' ')}</span></td>
                    <td className="text-xs muted">{s.pod ? `${s.pod.proofRef} · ${s.pod.receiverName}` : 'Pending signature'}</td>
                    <td>
                      <button className="btn btn-outline btn-sm" onClick={() => { setPodTarget(s); setPodForm({ receiverName: s.customerName, notes: 'Verified delivery', proofRef: `POD-${s.id.slice(-3)}`, outcome: 'delivered' }); }}>
                        {s.pod ? 'Update POD' : 'Capture POD'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* E. Analytics */}
      {tab === 'analytics' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header"><div className="card-title">Fleet Fuel Reserve & Utilization (%)</div></div>
            <div className="card-pad">
              <BarChart
                data={vehicles.slice(0, 7).map((v) => ({ label: v.id, value: v.fuelPct }))}
                color={(d) => (d.value >= 65 ? '#0f766e' : d.value >= 45 ? '#d97706' : '#dc2626')}
              />
            </div>
          </div>
          <div className="card">
            <div className="card-header"><div className="card-title">Shipment Weight by Order (x100 kg)</div></div>
            <div className="card-pad">
              <BarChart
                data={shipments.slice(0, 7).map((s) => ({ label: s.id.replace('SHP-', '#'), value: Math.round(s.weightKg / 100) }))}
                maxVal={100}
                color="#0284c7"
              />
            </div>
          </div>
        </div>
      )}

      {/* Create Shipment Modal */}
      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="card-header"><div className="card-title"><Truck size={16} /> Create Shipment (Auto-Optimized)</div><button className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)}><X size={16} /></button></div>
            <form onSubmit={handleCreate} className="card-pad grid" style={{ gap: 11 }}>
              <div className="field"><label>Commodity / Shipment Title</label><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Emergency Insulin Stock" /></div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field"><label>Pickup Location</label><select className="select" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })}>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}</select></div>
                <div className="field"><label>Delivery Location</label><select className="select" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })}>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}</select></div>
              </div>
              <div className="grid grid-3" style={{ gap: 10 }}>
                <div className="field"><label>Weight (kg)</label><input className="input" type="number" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} /></div>
                <div className="field"><label>Volume (m³)</label><input className="input" type="number" value={form.volumeM3} onChange={(e) => setForm({ ...form, volumeM3: e.target.value })} /></div>
                <div className="field"><label>Priority</label><select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option value="critical">Critical</option><option value="high">High</option><option value="normal">Normal</option></select></div>
              </div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field"><label>Document Ref / Invoice</label><input className="input mono" placeholder="INV-NER-2026-01" value={form.docRef} onChange={(e) => setForm({ ...form, docRef: e.target.value })} /></div>
                <div className="field"><label>Recipient</label><input className="input" placeholder="RIMS Imphal" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} /></div>
              </div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field"><label>Assign Vehicle</label><select className="select" value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}><option value="">Assign later</option>{vehicles.filter((v) => v.status === 'available').map((v) => <option key={v.id} value={v.id}>{v.regNo}</option>)}</select></div>
                <div className="field"><label>Assign Driver</label><select className="select" value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}><option value="">Assign later</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              </div>
              <div className="flex justify-between gap-2"><button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="btn btn-primary">Create & Optimize</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Register Vehicle Modal */}
      {showAddVehicle && (
        <div className="modal-backdrop" onClick={() => setShowAddVehicle(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="card-header"><div className="card-title"><Truck size={16} /> Register Fleet Vehicle</div><button className="btn btn-ghost btn-sm" onClick={() => setShowAddVehicle(false)}><X size={16} /></button></div>
            <form onSubmit={handleRegisterVehicle} className="card-pad grid" style={{ gap: 11 }}>
              <div className="field"><label>Registration Number</label><input className="input mono" required placeholder="AS-01-XY-9901" value={vehForm.regNo} onChange={(e) => setVehForm({ ...vehForm, regNo: e.target.value })} /></div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field"><label>Vehicle Type</label><select className="select" value={vehForm.type} onChange={(e) => setVehForm({ ...vehForm, type: e.target.value })}><option>All-Terrain Van (4T)</option><option>Medium Carrier (8T)</option><option>Heavy Truck (12T)</option><option>Refrigerated Carrier</option></select></div>
                <div className="field"><label>Home State</label><select className="select" value={vehForm.state} onChange={(e) => setVehForm({ ...vehForm, state: e.target.value })}>{['Assam', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim'].map((s) => <option key={s}>{s}</option>)}</select></div>
              </div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field"><label>Assign Driver</label><select className="select" value={vehForm.driverId} onChange={(e) => setVehForm({ ...vehForm, driverId: e.target.value })}><option value="">Unassigned</option>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
                <div className="field"><label>Next Service Date</label><input className="input" type="date" value={vehForm.nextService} onChange={(e) => setVehForm({ ...vehForm, nextService: e.target.value })} /></div>
              </div>
              <div className="flex justify-between gap-2"><button type="button" className="btn btn-outline" onClick={() => setShowAddVehicle(false)}>Cancel</button><button type="submit" className="btn btn-primary">Register Vehicle</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Proof of Delivery Modal */}
      {podTarget && (
        <div className="modal-backdrop" onClick={() => setPodTarget(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="card-header"><div className="card-title"><CheckCircle2 size={16} color="#16a34a" /> Capture Proof of Delivery ({podTarget.id})</div><button className="btn btn-ghost btn-sm" onClick={() => setPodTarget(null)}><X size={16} /></button></div>
            <form onSubmit={submitPod} className="card-pad grid" style={{ gap: 11 }}>
              <div className="field"><label>Outcome</label><select className="select" value={podForm.outcome} onChange={(e) => setPodForm({ ...podForm, outcome: e.target.value })}><option value="delivered">Delivered Successfully</option><option value="failed">Failed Delivery / Complaint</option></select></div>
              <div className="field"><label>Receiver Name</label><input className="input" required value={podForm.receiverName} onChange={(e) => setPodForm({ ...podForm, receiverName: e.target.value })} /></div>
              <div className="field"><label>Proof Reference / E-Signature Code</label><input className="input mono" required value={podForm.proofRef} onChange={(e) => setPodForm({ ...podForm, proofRef: e.target.value })} /></div>
              <div className="field"><label>Delivery Notes / Customer Feedback</label><textarea className="textarea" value={podForm.notes} onChange={(e) => setPodForm({ ...podForm, notes: e.target.value })} /></div>
              <div className="flex justify-between gap-2"><button type="button" className="btn btn-outline" onClick={() => setPodTarget(null)}>Cancel</button><button type="submit" className="btn btn-primary">Submit POD</button></div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
