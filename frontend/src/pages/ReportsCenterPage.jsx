import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Mail,
  MessageSquare,
  Printer,
  ShieldCheck,
  Smartphone,
  Zap,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const REPORTS = [
  { key: 'regional', title: 'Regional Logistics Report', desc: 'Overall NER logistics KPIs & performance', color: '#0f766e', geo: true },
  { key: 'states', title: 'State Performance Report', desc: '8-state connectivity, freight & risk comparison', color: '#1459b8', geo: true },
  { key: 'districts', title: 'District Accessibility Report', desc: 'District accessibility scores & breakdown', color: '#059669', geo: true },
  { key: 'villages', title: 'Village Connectivity Report', desc: 'Remote village access & travel-time gaps', color: '#d97706', geo: true },
  { key: 'routes', title: 'Route Performance Report', desc: 'Distance, AI ETA, risk & corridor delays', color: '#0284c7', geo: true },
  { key: 'shipments', title: 'Shipment Report', desc: 'Shipment volume, priority & delivery status', color: '#4f46e5', geo: false },
  { key: 'fleet', title: 'Fleet Utilization Report', desc: 'Vehicle usage, fuel, docs & anomalies', color: '#ea580c', geo: false },
  { key: 'warehouses', title: 'Warehouse Report', desc: 'Depot capacity, occupied units & SKUs', color: '#7c3aed', geo: true },
  { key: 'gaps', title: 'Infrastructure Gap Report', desc: 'Underserved zones & hub recommendations', color: '#dc2626', geo: true },
  { key: 'emergencies', title: 'Emergency Response Report', desc: 'Incidents, response status & supply plans', color: '#e11d48', geo: false },
  { key: 'demand', title: 'Demand Forecasting Report', desc: '7-day predicted medical, food & fuel demand', color: '#0891b2', geo: false },
  { key: 'complaints', title: 'Citizen Complaint Report', desc: 'Road complaints, verification & resolution', color: '#ca8a04', geo: false },
];

const NOTIF_TYPES = [
  { id: 'NT-01', type: 'New shipment assignment', recipient: 'Driver', severity: 'info', sample: 'SHP-108 assigned: Aizawl → Lunglei (Water Purification Tablets).' },
  { id: 'NT-02', type: 'Shipment dispatched', recipient: 'Logistics Operator', severity: 'info', sample: 'AS-01-LC-4421 departed Guwahati Hub on NH-6 corridor.' },
  { id: 'NT-03', type: 'Delivery completed', recipient: 'Logistics Operator', severity: 'success', sample: 'SHP-109 delivered to Meghalaya Education Dept with POD signed.' },
  { id: 'NT-04', type: 'Road blockage verified', recipient: 'Relevant logistics users', severity: 'danger', sample: 'BRO verified landslide closure on SH-310 near Mangan KM 42.' },
  { id: 'NT-05', type: 'Vehicle breakdown', recipient: 'Logistics Operator', severity: 'warning', sample: 'AS-04-HG-2209 reported idle breakdown near Kaziranga sector.' },
  { id: 'NT-06', type: 'Low warehouse stock', recipient: 'Warehouse Manager', severity: 'warning', sample: 'Portable Oxygen below reorder threshold at Gangtok Depot (95/150).' },
  { id: 'NT-07', type: 'Emergency incident', recipient: 'Authorized officers', severity: 'danger', sample: 'Critical flood watch declared for Dima Hasao / Haflong corridor.' },
  { id: 'NT-08', type: 'Complaint submitted', recipient: 'Citizen & district officer', severity: 'info', sample: 'Citizen reported slope runoff on SH-5 Sohra curve (RPT-05).' },
  { id: 'NT-09', type: 'Complaint resolved', recipient: 'Citizen', severity: 'success', sample: 'Debris cleared on NH-27 sector; road reopened for light vehicles.' },
  { id: 'NT-10', type: 'Infrastructure project update', recipient: 'Government Admin', severity: 'info', sample: 'Sela Tunnel Approach Upgrade reached 78% completion milestone.' },
  { id: 'NT-11', type: 'Accessibility report generated', recipient: 'Analyst', severity: 'info', sample: 'Q4 8-State District Accessibility Index report ready for export.' },
];

export default function ReportsCenterPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('reports'); // reports | notifications | field
  const [datasets, setDatasets] = useState(null);
  const [fieldReports, setFieldReports] = useState([]);
  const [channels, setChannels] = useState({ inApp: true, email: true, sms: true, push: false });
  const [sentFeed, setSentFeed] = useState([]);
  const [toast, setToast] = useState('');

  async function loadAll() {
    const [ov, acc, shp, flt, wh, emg, dmd, rpt] = await Promise.all([
      api.getOverview(1),
      api.getAccessibility('All'),
      api.getShipments('?status=all'),
      api.getFleet(),
      api.getWarehouses(),
      api.getEmergencies(),
      api.getDemandForecast('All'),
      api.getReports(),
    ]);
    setDatasets({ ov, acc, shp, flt, wh, emg, dmd, rpt });
    setFieldReports(rpt.reports || []);
  }

  useEffect(() => {
    loadAll().catch(console.error);
  }, []);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? '' : t)), 3600);
  };

  function getRowsForReport(key) {
    if (!datasets) return [];
    switch (key) {
      case 'regional':
        return [datasets.ov.kpis];
      case 'states':
        return datasets.ov.stateSummary;
      case 'districts':
        return datasets.acc.locations.map((l) => ({ Name: l.name, State: l.state, Score: l.overallScore, Tier: l.tier, OpenRoads: l.openRoads, TotalRoads: l.totalRoads }));
      case 'villages':
        return datasets.acc.locations.filter((l) => l.isRemote).map((l) => ({ Village: l.name, State: l.state, ElevationM: l.elevation, Score: l.overallScore, Recommendation: l.recommendation }));
      case 'routes':
        return datasets.ov.topRisks.map((r) => ({ Highway: r.highway, From: r.from, To: r.to, LandslideRisk: r.landslideRisk, FloodRisk: r.floodRisk, Composite: r.compositeRisk, Level: r.level }));
      case 'shipments':
        return datasets.shp.shipments.map((s) => ({ ID: s.id, Code: s.trackingCode, Title: s.title, Origin: s.originName, Destination: s.destinationName, WeightKg: s.weightKg, Status: s.status, ProgressPct: s.progressPct }));
      case 'fleet':
        return datasets.flt.vehicles.map((v) => ({ ID: v.id, RegNo: v.regNo, Type: v.type, Driver: v.driverName, Status: v.status, FuelPct: v.fuelPct, SpeedKmh: v.speedKmh }));
      case 'warehouses':
        return datasets.wh.warehouses.map((w) => ({ ID: w.id, Name: w.name, State: w.state, Capacity: w.capacityUnits, SKUs: w.items.length, Manager: w.manager }));
      case 'gaps':
        return datasets.acc.locations.filter((l) => l.overallScore < 55).map((l) => ({ Location: l.name, State: l.state, Score: l.overallScore, NearestDepotKm: l.nearestWarehouse?.distanceKm, Action: l.recommendation }));
      case 'emergencies':
        return datasets.emg.emergencies.map((e) => ({ ID: e.id, Title: e.title, State: e.state, Severity: e.severity, Status: e.status, Affected: e.affectedPopulation }));
      case 'demand':
        return datasets.dmd.series;
      case 'complaints':
        return datasets.rpt.reports.map((r) => ({ ID: r.id, Location: r.location, State: r.state, Type: r.type, Severity: r.severity, Status: r.status, Verified: r.verified }));
      default:
        return [];
    }
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportReport(rep, format) {
    if (format === 'geojson') {
      const a = document.createElement('a');
      a.href = '/api/admin/export/geojson';
      a.download = `ner-${rep.key}.geojson`;
      a.click();
      flash(`Downloaded ${rep.title} as GeoJSON.`);
      return;
    }
    if (format === 'pdf') {
      window.print();
      flash(`Opened print-ready PDF view for ${rep.title}.`);
      return;
    }
    const rows = getRowsForReport(rep.key);
    if (!rows.length) return flash('No rows available for export.');
    const cols = Object.keys(rows[0]);
    if (format === 'csv') {
      const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
      downloadFile(csv, `ner-${rep.key}-report.csv`, 'text/csv;charset=utf-8;');
      flash(`Exported ${rep.title} as CSV (${rows.length} rows).`);
    } else if (format === 'excel') {
      const html = `<table><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr>${rows.map((r) => `<tr>${cols.map((c) => `<td>${r[c] ?? ''}</td>`).join('')}</tr>`).join('')}</table>`;
      downloadFile(html, `ner-${rep.key}-report.xls`, 'application/vnd.ms-excel');
      flash(`Exported ${rep.title} as Excel (.xls).`);
    }
  }

  async function togglePushChannel() {
    const next = !channels.push;
    setChannels((c) => ({ ...c, push: next }));
    if (next && 'Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => {});
    }
    flash(next ? 'Browser Push Notifications enabled!' : 'Browser Push Notifications muted.');
  }

  async function triggerSampleNotification(n) {
    const activeChannels = Object.entries(channels).filter(([, v]) => v).map(([k]) => k.toUpperCase());
    const entry = {
      id: `${n.id}-${Date.now().toString().slice(-4)}`,
      ...n,
      channels: activeChannels,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    setSentFeed((list) => [entry, ...list].slice(0, 12));

    if (user && ['admin', 'gov_authority'].includes(user.role)) {
      await api.announce({
        title: `${n.type} (${n.recipient})`,
        message: n.sample,
        type: n.severity === 'danger' ? 'danger' : n.severity === 'warning' ? 'warning' : 'info',
      }).catch(() => {});
    }

    if (channels.push && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification(`NER SmartLogistics: ${n.type}`, { body: n.sample }); } catch {}
    }

    flash(`Sent "${n.type}" to ${n.recipient} via ${activeChannels.join(', ') || 'In-App'}.`);
  }

  async function verifyFieldReport(id, payload, text) {
    if (!user) return flash('Sign in as Gov Authority or Admin to verify road reports.');
    await api.updateReport(id, payload);
    flash(text);
    loadAll();
  }

  return (
    <>
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="tabs">
          <button className={`tab-btn ${tab === 'reports' ? 'active' : ''}`} onClick={() => setTab('reports')}>
            <FileText size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} /> 12 Reports & Exports
          </button>
          <button className={`tab-btn ${tab === 'notifications' ? 'active' : ''}`} onClick={() => setTab('notifications')}>
            <Bell size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} /> 11 Notification Types
          </button>
          <button className={`tab-btn ${tab === 'field' ? 'active' : ''}`} onClick={() => setTab('field')}>
            <ShieldCheck size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} /> Field Road Reports ({fieldReports.length})
          </button>
        </div>
        <span className="badge badge-teal">PDF · Excel · CSV · GeoJSON</span>
      </div>

      {toast && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: '#dcfce7', border: '1px solid #86efac', color: '#14532d', fontSize: 13, fontWeight: 600 }}>
          <Zap size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} /> {toast}
        </div>
      )}

      {/* TAB 1: 12 Reports & Export Formats */}
      {tab === 'reports' && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 14 }}>
          {REPORTS.map((rep) => (
            <div
              key={rep.key}
              className="card card-pad"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
                borderTop: `3px solid ${rep.color}`,
              }}
            >
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{rep.title}</div>
                <div className="text-xs muted" style={{ marginTop: 4 }}>{rep.desc}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-outline btn-sm" onClick={() => exportReport(rep, 'csv')}>
                  <Download size={12} /> CSV
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => exportReport(rep, 'excel')}>
                  <FileSpreadsheet size={12} /> Excel
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => exportReport(rep, 'pdf')}>
                  <Printer size={12} /> PDF
                </button>
                {rep.geo && (
                  <button className="btn btn-primary btn-sm" onClick={() => exportReport(rep, 'geojson')}>
                    <FileJson size={12} /> GeoJSON
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: 11 Real-Time Notification Types & 4 Channels */}
      {tab === 'notifications' && (
        <>
          <div className="card card-pad">
            <div className="flex justify-between items-center flex-wrap gap-3">
              <div>
                <strong style={{ fontSize: 14.5 }}>Active Notification Delivery Channels</strong>
                <div className="text-xs muted">Toggle channels before triggering a real-time example below</div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button className={`btn btn-sm ${channels.inApp ? 'btn-primary' : 'btn-outline'}`} onClick={() => setChannels((c) => ({ ...c, inApp: !c.inApp }))}>
                  <Bell size={13} /> In-App {channels.inApp ? 'ON' : 'OFF'}
                </button>
                <button className={`btn btn-sm ${channels.email ? 'btn-primary' : 'btn-outline'}`} onClick={() => setChannels((c) => ({ ...c, email: !c.email }))}>
                  <Mail size={13} /> Email {channels.email ? 'ON' : 'OFF'}
                </button>
                <button className={`btn btn-sm ${channels.sms ? 'btn-primary' : 'btn-outline'}`} onClick={() => setChannels((c) => ({ ...c, sms: !c.sms }))}>
                  <MessageSquare size={13} /> SMS Gateway {channels.sms ? 'ON' : 'OFF'}
                </button>
                <button className={`btn btn-sm ${channels.push ? 'btn-primary' : 'btn-outline'}`} onClick={togglePushChannel}>
                  <Smartphone size={13} /> Browser Push {channels.push ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-main-side">
            <div className="card">
              <div className="card-header"><div className="card-title"><Bell size={16} color="#ea580c" /> All 11 Real-Time Notification Types</div></div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Notification</th><th>Recipient</th><th>Sample Alert</th><th>Test Live</th></tr></thead>
                  <tbody>
                    {NOTIF_TYPES.map((n) => (
                      <tr key={n.id}>
                        <td><strong>{n.type}</strong></td>
                        <td><span className="badge badge-blue">{n.recipient}</span></td>
                        <td className="text-xs muted">{n.sample}</td>
                        <td>
                          <button className="btn btn-primary btn-sm" onClick={() => triggerSampleNotification(n)}>
                            <Zap size={12} /> Trigger
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card" style={{ alignSelf: 'start' }}>
              <div className="card-header"><div className="card-title">Live Dispatched Feed ({sentFeed.length})</div></div>
              <div className="card-pad grid" style={{ gap: 9, maxHeight: 480, overflowY: 'auto' }}>
                {sentFeed.length === 0 ? (
                  <div className="text-xs muted">Click any <strong>Trigger</strong> button on the left to dispatch a real-time example notification.</div>
                ) : (
                  sentFeed.map((e) => (
                    <div key={e.id} style={{ padding: 10, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12 }}>
                      <div className="flex justify-between items-center gap-2">
                        <strong>{e.type}</strong>
                        <span className="mono text-xs muted">{e.time}</span>
                      </div>
                      <div className="text-xs muted" style={{ marginTop: 3 }}>{e.sample}</div>
                      <div className="flex flex-wrap gap-1" style={{ marginTop: 6 }}>
                        <span className="badge badge-slate">{e.recipient}</span>
                        {e.channels.map((c) => <span key={c} className="badge badge-teal">{c}</span>)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* TAB 3: Existing Field Road Reports */}
      {tab === 'field' && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><ShieldCheck size={16} color="#0284c7" /> Field & Citizen Road Blockage Reports</div>
              <div className="card-sub">Verifying or clearing a report updates live routing immediately</div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Location & Issue</th><th>Severity</th><th>Status</th><th>Reported By</th><th>Action</th></tr></thead>
              <tbody>
                {fieldReports.map((r) => (
                  <tr key={r.id}>
                    <td className="mono"><strong>{r.id}</strong></td>
                    <td><strong>{r.location}</strong> <span className="muted text-xs">({r.state})</span><div className="text-xs muted">{r.description}</div></td>
                    <td><span className={`badge ${r.severity === 'critical' ? 'badge-red' : r.severity === 'high' ? 'badge-amber' : 'badge-blue'}`}>{r.type.replace('_', ' ')} · {r.severity}</span></td>
                    <td><span className={`badge ${r.status === 'resolved' ? 'badge-green' : r.verified ? 'badge-red' : 'badge-amber'}`}>{r.status === 'resolved' ? 'Cleared' : r.verified ? 'Verified' : 'Unverified'}</span></td>
                    <td className="text-xs muted">{r.reportedBy}</td>
                    <td>
                      {r.status !== 'resolved' && (
                        <div className="flex gap-2">
                          {!r.verified && <button className="btn btn-outline btn-sm" onClick={() => verifyFieldReport(r.id, { verified: true }, `Verified ${r.id}`)}>Verify</button>}
                          <button className="btn btn-primary btn-sm" onClick={() => verifyFieldReport(r.id, { status: 'resolved', updateEdgeStatus: 'clear' }, `Cleared ${r.id}`)}>
                            <CheckCircle2 size={13} /> Clear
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
      )}
    </>
  );
}
