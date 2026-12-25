import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Radio,
  RefreshCw,
  Truck,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const QUEUE_KEY = 'ner_driver_offline_queue';

export default function DriverPage() {
  const { user, openAuthDrawer } = useAuth();
  const [shipments, setShipments] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [edges, setEdges] = useState([]);
  const [offlineMode, setOfflineMode] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch { return []; }
  });
  const [reportTab, setReportTab] = useState('blockage');
  const [msg, setMsg] = useState('');
  const [report, setReport] = useState({ edgeId: 'E02', location: '', state: 'Sikkim', type: 'landslide', severity: 'high', description: '', markBlocked: false });

  async function load() {
    const [s, f, g] = await Promise.all([api.getShipments('?status=all'), api.getFleet(), api.getGisNetwork(1)]);
    setShipments(s.shipments.filter((x) => x.status !== 'delivered'));
    setCompleted(s.shipments.filter((x) => x.status === 'delivered'));
    setVehicles(f.vehicles);
    setEdges(g.edges);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  function pushOffline(action) {
    const next = [...offlineQueue, { ...action, queuedAt: new Date().toLocaleTimeString() }];
    setOfflineQueue(next);
    localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
    setMsg(`Saved offline (${next.length} queued). Turn Offline Mode off & tap Sync Now when signal returns.`);
  }

  async function syncQueue() {
    if (!user) {
      openAuthDrawer('login');
      return;
    }
    let synced = 0;
    for (const item of offlineQueue) {
      try {
        if (item.kind === 'gps') await api.updateVehicleGps(item.vehicleId, item.payload);
        if (item.kind === 'status') await api.updateShipment(item.shipmentId, item.payload);
        synced += 1;
      } catch {}
    }
    setOfflineQueue([]);
    localStorage.removeItem(QUEUE_KEY);
    setOfflineMode(false);
    setMsg(`Synced ${synced} offline update(s) to Command Center!`);
    load();
  }

  async function shareGps(v) {
    const transmit = async (lat, lng, speedKmh) => {
      if (offlineMode) return pushOffline({ kind: 'gps', vehicleId: v.id, payload: { lat, lng, speedKmh } });
      if (!user) return openAuthDrawer('login');
      await api.updateVehicleGps(v.id, { lat, lng, speedKmh });
      setMsg(`Live GPS transmitted for ${v.regNo}: (${lat}°N, ${lng}°E)`);
      load();
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => transmit(+pos.coords.latitude.toFixed(4), +pos.coords.longitude.toFixed(4), 42),
        () => transmit(+(v.lat + (Math.random() - 0.5) * 0.05).toFixed(4), +(v.lng + (Math.random() - 0.5) * 0.05).toFixed(4), 40 + Math.round(Math.random() * 14)),
        { timeout: 3000 }
      );
    } else {
      transmit(+(v.lat + (Math.random() - 0.5) * 0.05).toFixed(4), +(v.lng + (Math.random() - 0.5) * 0.05).toFixed(4), 44);
    }
  }

  async function updateTrip(s, status, pct) {
    if (offlineMode) return pushOffline({ kind: 'status', shipmentId: s.id, payload: { status, progressPct: pct } });
    if (!user) return openAuthDrawer('login');
    await api.updateShipment(s.id, { status, progressPct: pct });
    setMsg(`Trip ${s.id} updated to ${status.replace('_', ' ')} (${pct}%).`);
    load();
  }

  async function submitFieldReport(e) {
    e.preventDefault();
    if (!user) return openAuthDrawer('login');
    const finalType = reportTab === 'breakdown' ? 'vehicle_breakdown' : report.type;
    await api.createReport({ ...report, type: finalType });
    setMsg(`${reportTab === 'breakdown' ? 'Vehicle breakdown' : 'Road blockage'} alert dispatched to Command Center!`);
    setReport({ ...report, location: '', description: '' });
  }

  const activeTrip = shipments.find((s) => s.status === 'in_transit') || shipments[0];

  return (
    <>
      {/* Offline Connectivity Banner */}
      <div
        className="card card-pad flex justify-between items-center flex-wrap gap-3"
        style={{
          background: offlineMode ? '#fef3c7' : '#ecfdf5',
          borderColor: offlineMode ? '#fcd34d' : '#a7f3d0',
          padding: '12px 16px',
        }}
      >
        <div className="flex items-center gap-2 text-sm" style={{ fontWeight: 700, color: offlineMode ? '#92400e' : '#065f46' }}>
          {offlineMode ? <WifiOff size={17} /> : <Wifi size={17} />}
          {offlineMode ? 'Offline Hill-Zone Mode — Updates queue locally' : 'Online — Live GPS & Sync Ready'}
          {offlineQueue.length > 0 && <span className="badge badge-amber">{offlineQueue.length} queued</span>}
        </div>
        <div className="flex gap-2">
          <button className="btn btn-outline btn-sm" onClick={() => setOfflineMode((o) => !o)}>
            {offlineMode ? 'Go Online' : 'Simulate Offline'}
          </button>
          {offlineQueue.length > 0 && (
            <button className="btn btn-primary btn-sm" onClick={syncQueue}>
              <RefreshCw size={13} /> Sync Now ({offlineQueue.length})
            </button>
          )}
        </div>
      </div>

      {/* 4 Driver Stats */}
      <div className="grid grid-4">
        <div className="kpi-card"><div className="kpi-label">Active Trip</div><div className="kpi-value" style={{ color: '#0f766e' }}>{activeTrip ? activeTrip.id : '—'}</div><div className="kpi-meta">{activeTrip ? `${activeTrip.progressPct}% complete` : 'Idle'}</div></div>
        <div className="kpi-card"><div className="kpi-label">Assigned / Upcoming</div><div className="kpi-value">{shipments.length}</div><div className="kpi-meta">Trips ready to execute</div></div>
        <div className="kpi-card"><div className="kpi-label">Completed Trips</div><div className="kpi-value" style={{ color: '#16a34a' }}>{completed.length}</div><div className="kpi-meta">Verified POD history</div></div>
        <div className="kpi-card"><div className="kpi-label">Available Vehicles</div><div className="kpi-value">{vehicles.filter((v) => v.status !== 'stopped').length}/{vehicles.length}</div><div className="kpi-meta">Operational fleet status</div></div>
      </div>

      {msg && <div style={{ padding: '10px 14px', borderRadius: 9, background: '#dcfce7', color: '#15803d', fontSize: 13 }}>{msg}</div>}

      <div className="grid grid-main-side">
        <div className="grid" style={{ gap: 14, alignContent: 'start' }}>
          {/* Active Trip Hero Card */}
          {activeTrip && (
            <div className="card card-pad" style={{ borderLeft: '4px solid #0f766e', background: 'linear-gradient(135deg, #ffffff 0%, #f0fdfa 100%)' }}>
              <div className="flex justify-between items-center flex-wrap gap-2">
                <div>
                  <span className="badge badge-teal"><Radio size={11} /> Active Assigned Trip</span>
                  <h3 style={{ fontSize: 18, fontWeight: 800, marginTop: 6 }}>{activeTrip.title}</h3>
                  <div className="text-xs muted">{activeTrip.id} · Recipient: <strong>{activeTrip.customerName}</strong></div>
                </div>
                <span className="badge badge-blue">{activeTrip.status.replace('_', ' ')}</span>
              </div>

              <div style={{ marginTop: 10, fontSize: 13.5, fontWeight: 700, color: '#0f766e' }}>
                Recommended Route: {activeTrip.routePathNames.join(' → ')}
              </div>
              <div className="progress-track" style={{ margin: '10px 0' }}>
                <div className="progress-fill" style={{ width: `${activeTrip.progressPct}%`, background: '#0f766e' }} />
              </div>

              <div className="flex gap-2 flex-wrap">
                <button className="btn btn-outline btn-sm" onClick={() => updateTrip(activeTrip, 'in_transit', Math.max(15, activeTrip.progressPct))}>
                  Accept / Start Trip
                </button>
                {activeTrip.vehicle && (
                  <button className="btn btn-accent btn-sm" onClick={() => shareGps(activeTrip.vehicle)}>
                    <MapPin size={13} /> Share Live GPS ({activeTrip.vehicle.regNo})
                  </button>
                )}
                <button className="btn btn-primary btn-sm" onClick={() => updateTrip(activeTrip, 'delivered', 100)}>
                  <CheckCircle2 size={13} /> Confirm Delivery & POD
                </button>
              </div>
            </div>
          )}

          {/* Assigned Trips List */}
          <div className="card">
            <div className="card-header"><div className="card-title"><Truck size={16} color="#d97706" /> Assigned & Upcoming Trips</div></div>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Shipment</th><th>Route</th><th>Progress</th><th>Actions</th></tr></thead>
                <tbody>
                  {shipments.map((s) => (
                    <tr key={s.id}>
                      <td><strong className="mono">{s.id}</strong><div className="text-xs muted">{s.title}</div></td>
                      <td className="text-xs">{s.routePathNames.join(' → ')}</td>
                      <td><strong>{s.progressPct}%</strong></td>
                      <td>
                        <div className="flex gap-2">
                          <button className="btn btn-outline btn-sm" onClick={() => updateTrip(s, 'in_transit', Math.min(90, s.progressPct + 20))}>+20%</button>
                          <button className="btn btn-primary btn-sm" onClick={() => updateTrip(s, 'delivered', 100)}>Done</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Trip History */}
          <div className="card">
            <div className="card-header"><div className="card-title">Completed Trip History ({completed.length})</div></div>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>ID</th><th>Cargo</th><th>Recipient</th><th>Status</th></tr></thead>
                <tbody>
                  {completed.length === 0 ? <tr><td colSpan="4" className="muted text-xs">No completed trips yet.</td></tr> : completed.map((c) => (
                    <tr key={c.id}><td className="mono"><strong>{c.id}</strong></td><td>{c.title}</td><td>{c.customerName}</td><td><span className="badge badge-green">Delivered</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Field Report Panel */}
        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="card-header">
            <div className="tabs" style={{ width: '100%' }}>
              <button className={`tab-btn ${reportTab === 'blockage' ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => setReportTab('blockage')}>
                <AlertTriangle size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} /> Blockage
              </button>
              <button className={`tab-btn ${reportTab === 'breakdown' ? 'active' : ''}`} style={{ flex: 1 }} onClick={() => setReportTab('breakdown')}>
                <Wrench size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} /> Breakdown
              </button>
            </div>
          </div>
          <form onSubmit={submitFieldReport} className="card-pad grid" style={{ gap: 11 }}>
            <div className="field">
              <label>Highway Corridor</label>
              <select className="select" value={report.edgeId} onChange={(e) => setReport({ ...report, edgeId: e.target.value })}>
                {edges.map((ed) => <option key={ed.id} value={ed.id}>{ed.highway} ({ed.from} ↔ {ed.to})</option>)}
              </select>
            </div>
            <div className="field">
              <label>Exact Location / Landmark</label>
              <input className="input" required placeholder="KM 34 near bridge" value={report.location} onChange={(e) => setReport({ ...report, location: e.target.value })} />
            </div>
            <div className="field">
              <label>Severity</label>
              <select className="select" value={report.severity} onChange={(e) => setReport({ ...report, severity: e.target.value })}>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
              </select>
            </div>
            <div className="field">
              <label>{reportTab === 'breakdown' ? 'Breakdown Issue Details' : 'Blockage / Weather Notes'}</label>
              <textarea className="textarea" required value={report.description} onChange={(e) => setReport({ ...report, description: e.target.value })} />
            </div>
            {reportTab === 'blockage' && (
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={report.markBlocked} onChange={(e) => setReport({ ...report, markBlocked: e.target.checked })} />
                Flag corridor blocked in route optimizer
              </label>
            )}
            <button className="btn btn-danger" type="submit">
              Send {reportTab === 'breakdown' ? 'Breakdown Alert' : 'Blockage Report'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
