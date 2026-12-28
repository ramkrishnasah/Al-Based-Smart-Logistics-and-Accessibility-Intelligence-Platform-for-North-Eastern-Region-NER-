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
  const [allShipments, setAllShipments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deckModal, setDeckModal] = useState(null); // 'vehicles'|'drivers'|'sla'|'eta'|'cost'|null
  const [activeBox, setActiveBox] = useState('total');
  const [lastSynced, setLastSynced] = useState('');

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

  async function loadAll() {
    const [sRes, allRes, fRes, gRes] = await Promise.all([
      api.getShipments(`?status=${statusFilter}&search=${encodeURIComponent(search)}`),
      api.getShipments('?status=all'),
      api.getFleet(),
      api.getGisNetwork(1),
    ]);
    setShipments(sRes.shipments || []);
    setAllShipments(allRes.shipments || sRes.shipments || []);
    setVehicles(fRes.vehicles || []);
    setDrivers(fRes.drivers || []);
    setNodes(gRes.nodes || []);
    setLastSynced(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }

  useEffect(() => {
    loadAll().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  useLiveRefresh(() => { loadAll().catch(() => {}); }, 15000);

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
  // Live fleet-wide stats across ALL shipments (never shrinks when table is filtered)
  const stats = useMemo(() => {
    const src = allShipments.length ? allShipments : shipments;
    const total = src.length;
    const pending = src.filter((s) => s.status === 'pending').length;
    const inTransit = src.filter((s) => s.status === 'in_transit').length;
    const delivered = src.filter((s) => s.status === 'delivered').length;
    const delayed = src.filter((s) => s.status === 'delayed').length;
    const availVeh = vehicles.filter((v) => v.status === 'available' || v.status === 'idle').length;
    const successRate = total ? Math.round(((delivered + inTransit) / Math.max(1, total - pending)) * 100) : 0;
    const opEx = src.reduce((sum, s) => sum + Math.round((s.weightKg || 1000) * 1.45), 0);
    const etaList = src.filter((s) => Number(s.etaMinutes) > 0);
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
      driverAvail: drivers.filter((d) => d.active !== false).length,
      successRate: Math.min(100, successRate),
      avgDeliveryHrs,
      opEx,
      sourceList: src,
    };
  }, [allShipments, shipments, vehicles, drivers]);

  function exportCostCsv() {
    const header = 'ID,Title,Origin,Destination,WeightKg,Priority,Status,EstCostINR\n';
    const rows = stats.sourceList.map((s) => {
      const cost = Math.round((s.weightKg || 1000) * 1.45);
      return `${s.id},"${String(s.title || '').replace(/"/g, '""')}",${s.originName || s.origin},${s.destinationName || s.destination},${s.weightKg || 0},${s.priority},${s.status},${cost}`;
    }).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ner-freight-cost-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {/* 10 Logistics Company Dashboard Widgets — Clean Interactive 2D Fleet Telemetry Deck */}
      <div className="grid" style={{ gap: 12 }}>
        <div className="sf2d-toolbar">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="sf2d-live-badge"><i /> LIVE</span>
            <strong style={{ fontSize: 13.5, letterSpacing: '-0.01em' }}>Fleet Telemetry Deck</strong>
            <span className="text-xs" style={{ color: 'rgba(226,232,240,0.82)' }}>
              All 10 boxes live &amp; interactive · auto-sync 15s{lastSynced ? ` · Synced ${lastSynced}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              className="btn btn-sm sf2d-head-btn"
              onClick={() => loadAll().catch(() => {})}
            >
              <RotateCw size={12} /> Refresh
            </button>
            <button
              type="button"
              className="btn btn-sm sf2d-head-btn is-accent"
              onClick={simulateTick}
            >
              <Activity size={12} /> Ping GPS
            </button>
          </div>
        </div>

        <div className="sf2d-grid">
          {[
            {
              id: 'total', cls: 'sf-bronze', label: 'Total Shipments', val: stats.total,
              meta: 'Show all orders', pct: Math.min(100, stats.total * 10), icon: Package,
              onClick: () => { setActiveBox('total'); setTab('shipments'); setStatusFilter('all'); setMsg('Showing all live shipments.'); },
            },
            {
              id: 'pending', cls: 'sf-pewter', label: 'Pending', val: stats.pending,
              meta: 'Filter awaiting dispatch', pct: stats.total ? Math.round((stats.pending / stats.total) * 100) : 0, icon: Hourglass,
              onClick: () => { setActiveBox('pending'); setTab('shipments'); setStatusFilter('pending'); setMsg(`Filtered ${stats.pending} pending shipment(s).`); },
            },
            {
              id: 'in_transit', cls: 'sf-cerulean', label: 'In-Transit', val: stats.inTransit,
              meta: 'Filter live GPS moving', pct: stats.total ? Math.round((stats.inTransit / stats.total) * 100) : 0, icon: Truck,
              onClick: () => { setActiveBox('in_transit'); setTab('shipments'); setStatusFilter('in_transit'); setMsg(`Filtered ${stats.inTransit} in-transit shipment(s).`); },
            },
            {
              id: 'delivered', cls: 'sf-pistachio', label: 'Delivered', val: stats.delivered,
              meta: 'Open POD records', pct: stats.total ? Math.round((stats.delivered / stats.total) * 100) : 0, icon: CheckCircle2,
              onClick: () => { setActiveBox('delivered'); setTab('delivery'); setMsg(`Opened Delivery & POD (${stats.delivered} delivered).`); },
            },
            {
              id: 'delayed', cls: 'sf-wine', label: 'Delayed', val: stats.delayed,
              meta: 'Filter delayed loads', pct: stats.total ? Math.round((stats.delayed / stats.total) * 100) : 0, icon: ShieldAlert,
              onClick: () => { setActiveBox('delayed'); setTab('shipments'); setStatusFilter('delayed'); setMsg(`Filtered ${stats.delayed} delayed shipment(s).`); },
            },
            {
              id: 'vehicles', cls: 'sf-periwinkle', label: 'Available Vehicles', val: `${stats.availVeh}/${vehicles.length}`,
              meta: 'Inspect live fleet', pct: vehicles.length ? Math.round((stats.availVeh / vehicles.length) * 100) : 0, icon: Route,
              onClick: () => { setActiveBox('vehicles'); setDeckModal('vehicles'); },
            },
            {
              id: 'drivers', cls: 'sf-rosequartz', label: 'Driver Availability', val: stats.driverAvail,
              meta: 'View live driver roster', pct: drivers.length ? Math.min(100, Math.round((stats.driverAvail / drivers.length) * 100)) : 0, icon: UserCheck,
              onClick: () => { setActiveBox('drivers'); setDeckModal('drivers'); },
            },
            {
              id: 'sla', cls: 'sf-peacock', label: 'Delivery Success', val: `${stats.successRate}%`,
              meta: 'Open SLA breakdown', pct: stats.successRate, icon: TrendingUp,
              onClick: () => { setActiveBox('sla'); setDeckModal('sla'); },
            },
            {
              id: 'eta', cls: 'sf-champagne', label: 'Avg Delivery Time', val: `${stats.avgDeliveryHrs}h`,
              meta: 'Inspect ETA by order', pct: Math.min(100, Math.round((stats.avgDeliveryHrs / 24) * 100)), icon: Clock,
              onClick: () => { setActiveBox('eta'); setDeckModal('eta'); },
            },
            {
              id: 'cost', cls: 'sf-plum', label: 'Operational Cost', val: `₹${(stats.opEx / 1000).toFixed(1)}k`,
              meta: 'View freight cost sheet', pct: Math.min(100, Math.round((stats.opEx / 100000) * 100)), icon: IndianRupee,
              onClick: () => { setActiveBox('cost'); setDeckModal('cost'); },
            },
          ].map((card) => {
            const Icon = card.icon;
            const isSel = activeBox === card.id;
            return (
              <button
                key={card.id}
                type="button"
                className={`sf2d-card ${card.cls}`}
                style={isSel ? { boxShadow: '0 0 0 2px var(--sf-solid), 0 12px 24px -10px var(--sf-glow)' } : undefined}
                onClick={card.onClick}
              >
                <div className="sf2d-head">
                  <span className="sf2d-label">{card.label}</span>
                  <span className="sf2d-icon"><Icon size={15} strokeWidth={2.2} /></span>
                </div>
                <div className="sf2d-val">{card.val}</div>
                <div className="sf2d-bar">
                  <span style={{ width: `${Math.max(8, Math.min(100, card.pct || 0))}%` }} />
                </div>
                <div className="sf2d-meta">
                  <span>{card.meta}</span>
                  <em>{isSel ? '✓' : '→'}</em>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Colored Navigation Tabs + Actions */}
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="sf-tabs-row" role="tablist" aria-label="Logistics sections">
          {[
            { id: 'shipments', label: 'Shipments', Icon: Package, badge: stats.total, cls: 'is-indigo' },
            { id: 'routes', label: 'Route Planner', Icon: Route, badge: '4', cls: 'is-teal' },
            { id: 'fleet', label: 'Fleet & Docs', Icon: Activity, badge: vehicles.length, cls: 'is-blue' },
            { id: 'delivery', label: 'Delivery & POD', Icon: ClipboardCheck, badge: stats.delivered, cls: 'is-emerald' },
            { id: 'analytics', label: 'Analytics', Icon: BarChart3, badge: 'Live', cls: 'is-plum' },
          ].map((t) => {
            const Icon = t.Icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`sf-tab-pill ${t.cls} ${active ? 'is-active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                <Icon size={14} />
                <span>{t.label}</span>
                <em className="sf-tab-badge">{t.badge}</em>
              </button>
            );
          })}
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
        <div className="card" style={{ overflow: 'hidden' }}>
          <div
            className="card-header flex-wrap"
            style={{
              background: 'linear-gradient(125deg, #063b47 0%, #0e7490 65%, #0284c7 100%)',
              color: '#ffffff',
              borderBottom: '3px solid #fbbf24',
            }}
          >
            <div>
              <div className="card-title" style={{ color: '#ffffff' }}><Route size={16} color="#fde047" /> Multi-Option Route &amp; Cost Comparison</div>
              <div className="card-sub" style={{ color: 'rgba(224,242,254,0.88)' }}>Compare distance, AI ETA, estimated INR cost, and corridor risk</div>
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
        <div className="card" style={{ overflow: 'hidden' }}>
          <div
            className="card-header"
            style={{
              background: 'linear-gradient(125deg, #0f2147 0%, #1d4ed8 100%)',
              color: '#ffffff',
              borderBottom: '3px solid #38bdf8',
            }}
          >
            <div className="card-title" style={{ color: '#ffffff' }}><Truck size={16} color="#7dd3fc" /> Fleet Register, Documents, Maintenance &amp; Anomaly Flags</div>
          </div>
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
        <div className="card" style={{ overflow: 'hidden' }}>
          <div
            className="card-header"
            style={{
              background: 'linear-gradient(125deg, #063729 0%, #047857 100%)',
              color: '#ffffff',
              borderBottom: '3px solid #a3e635',
            }}
          >
            <div className="card-title" style={{ color: '#ffffff' }}><ClipboardCheck size={16} color="#bef264" /> Delivery Progress, Failed Deliveries &amp; Proof of Delivery (POD)</div>
          </div>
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
          <div className="card" style={{ overflow: 'hidden' }}>
            <div
              className="card-header"
              style={{
                background: 'linear-gradient(125deg, #3d1414 0%, #b45309 100%)',
                color: '#ffffff',
                borderBottom: '3px solid #fde047',
              }}
            >
              <div className="card-title" style={{ color: '#ffffff' }}><Activity size={16} color="#fde047" /> Fleet Fuel Reserve &amp; Utilization (%)</div>
            </div>
            <div className="card-pad">
              <BarChart
                data={vehicles.slice(0, 7).map((v) => ({ label: v.id, value: v.fuelPct }))}
                color={(d) => (d.value >= 65 ? '#0f766e' : d.value >= 45 ? '#d97706' : '#dc2626')}
              />
            </div>
          </div>
          <div className="card" style={{ overflow: 'hidden' }}>
            <div
              className="card-header"
              style={{
                background: 'linear-gradient(125deg, #2a1242 0%, #6d28d9 100%)',
                color: '#ffffff',
                borderBottom: '3px solid #fb7185',
              }}
            >
              <div className="card-title" style={{ color: '#ffffff' }}><BarChart3 size={16} color="#fda4af" /> Shipment Weight by Order (x100 kg)</div>
            </div>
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

      {/* Live Telemetry Drill-Down Modals (Vehicles / Drivers / SLA / ETA / Cost) */}
      {deckModal && (
        <div className="modal-backdrop" style={{ zIndex: 150 }} onClick={() => setDeckModal(null)}>
          <div className="modal-box" style={{ maxWidth: 680, maxHeight: '84vh', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
            <div
              className="card-header"
              style={{
                color: '#fff',
                borderBottom: '3px solid #fde047',
                background:
                  deckModal === 'vehicles' ? 'linear-gradient(125deg, #1e1b4b, #4338ca)'
                  : deckModal === 'drivers' ? 'linear-gradient(125deg, #500724, #be185d)'
                  : deckModal === 'sla' ? 'linear-gradient(125deg, #052e2b, #0f766e)'
                  : deckModal === 'eta' ? 'linear-gradient(125deg, #422006, #a16207)'
                  : 'linear-gradient(125deg, #2e1065, #6d28d9)',
              }}
            >
              <div className="card-title" style={{ color: '#fff' }}>
                {deckModal === 'vehicles' && <><Truck size={16} /> Live Vehicles Status ({stats.availVeh}/{vehicles.length} Available)</>}
                {deckModal === 'drivers' && <><UserCheck size={16} /> Certified Driver Availability ({stats.driverAvail} Active)</>}
                {deckModal === 'sla' && <><TrendingUp size={16} /> Delivery Success &amp; SLA Breakdown ({stats.successRate}%)</>}
                {deckModal === 'eta' && <><Clock size={16} /> Avg Delivery Time &amp; ETA by Order ({stats.avgDeliveryHrs}h avg)</>}
                {deckModal === 'cost' && <><IndianRupee size={16} /> Operational Freight Cost Breakdown (₹{stats.opEx.toLocaleString()})</>}
              </div>
              <button type="button" className="btn btn-ghost btn-sm" style={{ color: '#fff' }} onClick={() => setDeckModal(null)}><X size={16} /></button>
            </div>

            <div className="card-pad" style={{ overflowY: 'auto', flex: 1, display: 'grid', gap: 10 }}>
              {deckModal === 'vehicles' && vehicles.map((v) => (
                <div key={v.id} style={{ padding: 11, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <strong className="mono">{v.regNo}</strong> <span className="text-xs muted">· {v.type}</span>
                    <div className="text-xs muted">Driver: {v.driverName} · Fuel {v.fuelPct}% · Speed {v.speedKmh} km/h</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${v.status === 'in_transit' ? 'badge-blue' : v.status === 'available' || v.status === 'idle' ? 'badge-green' : 'badge-amber'}`}>
                      {String(v.status).replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}

              {deckModal === 'drivers' && drivers.map((d) => {
                const veh = vehicles.find((v) => v.driverId === d.id || v.driverName === d.name);
                return (
                  <div key={d.id || d.email} style={{ padding: 11, borderRadius: 10, border: '1px solid #fbcfe8', background: '#fdf2f8', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <strong>{d.name}</strong> <span className="text-xs muted">· {d.state || 'NER'}</span>
                      <div className="text-xs muted">{d.email}{veh ? ` · Vehicle ${veh.regNo}` : ' · Unassigned'}</div>
                    </div>
                    <span className={`badge ${d.active !== false ? 'badge-green' : 'badge-red'}`}>
                      {d.active !== false ? 'Active / Ready' : 'Offline'}
                    </span>
                  </div>
                );
              })}

              {deckModal === 'sla' && (
                <>
                  {[
                    ['Delivered (POD confirmed)', stats.delivered, '#16a34a'],
                    ['In-Transit (On track)', stats.inTransit, '#0284c7'],
                    ['Delayed (Risk / blockage)', stats.delayed, '#e11d48'],
                    ['Pending (Awaiting dispatch)', stats.pending, '#64748b'],
                  ].map(([lbl, cnt, col]) => {
                    const pct = stats.total ? Math.round((cnt / stats.total) * 100) : 0;
                    return (
                      <div key={lbl} style={{ padding: 11, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                        <div className="flex justify-between items-center text-sm" style={{ marginBottom: 6 }}>
                          <strong>{lbl}</strong>
                          <span className="mono" style={{ fontWeight: 800, color: col }}>{cnt} ({pct}%)</span>
                        </div>
                        <div className="progress-track"><div className="progress-fill" style={{ width: `${pct}%`, background: col }} /></div>
                      </div>
                    );
                  })}
                </>
              )}

              {deckModal === 'eta' && [...stats.sourceList]
                .sort((a, b) => Number(b.etaMinutes || 0) - Number(a.etaMinutes || 0))
                .map((s) => {
                  const hrs = s.etaMinutes ? (Number(s.etaMinutes) / 60).toFixed(1) : '—';
                  return (
                    <div key={s.id} style={{ padding: 10, borderRadius: 10, border: '1px solid #fde68a', background: '#fefce8', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div>
                        <strong className="mono">{s.id}</strong> · {s.title}
                        <div className="text-xs muted">{s.originName || s.origin} → {s.destinationName || s.destination} · {s.status}</div>
                      </div>
                      <strong className="mono" style={{ color: '#a16207', fontSize: 15 }}>{hrs === '—' ? '—' : `${hrs}h`}</strong>
                    </div>
                  );
                })}

              {deckModal === 'cost' && [...stats.sourceList]
                .sort((a, b) => (b.weightKg || 1000) - (a.weightKg || 1000))
                .map((s) => {
                  const cost = Math.round((s.weightKg || 1000) * 1.45);
                  return (
                    <div key={s.id} style={{ padding: 10, borderRadius: 10, border: '1px solid #ddd6fe', background: '#f5f3ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div>
                        <strong className="mono">{s.id}</strong> · {s.title}
                        <div className="text-xs muted">{(s.weightKg || 0).toLocaleString()} kg · Priority: {s.priority}</div>
                      </div>
                      <strong className="mono" style={{ color: '#6d28d9', fontSize: 15 }}>₹{cost.toLocaleString()}</strong>
                    </div>
                  );
                })}
            </div>

            <div className="flex justify-end gap-2" style={{ padding: '12px 16px', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
              {deckModal === 'cost' && (
                <button type="button" className="btn btn-outline btn-sm" onClick={exportCostCsv}><Download size={13} /> Export Cost CSV</button>
              )}
              {deckModal === 'vehicles' && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { setDeckModal(null); setTab('fleet'); }}>Open Fleet &amp; Docs →</button>
              )}
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setDeckModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
