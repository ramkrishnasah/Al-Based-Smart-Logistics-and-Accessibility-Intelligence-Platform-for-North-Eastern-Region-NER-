import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Download,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  Mail,
  MessageSquare,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { api, apiUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useLiveRefresh from '../hooks/useLiveRefresh';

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
  const [refreshing, setRefreshing] = useState(false);
  const [syncedAt, setSyncedAt] = useState('');

  // Interactive filters & preview
  const [reportSearch, setReportSearch] = useState('');
  const [reportFilter, setReportFilter] = useState('all'); // all | geo | ops
  const [previewRep, setPreviewRep] = useState(null);
  const [fieldFilter, setFieldFilter] = useState('all'); // all | unverified | verified | resolved | critical
  const [fieldSearch, setFieldSearch] = useState('');

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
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
      setSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useLiveRefresh(loadAll, 20000);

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
      a.href = apiUrl('/admin/export/geojson');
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

  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return REPORTS.filter((rep) => {
      const okType =
        reportFilter === 'all' || (reportFilter === 'geo' && rep.geo) || (reportFilter === 'ops' && !rep.geo);
      const okQ = !q || rep.title.toLowerCase().includes(q) || rep.desc.toLowerCase().includes(q);
      return okType && okQ;
    });
  }, [reportSearch, reportFilter]);

  const fieldCounts = useMemo(() => ({
    all: fieldReports.length,
    unverified: fieldReports.filter((r) => !r.verified && r.status !== 'resolved').length,
    verified: fieldReports.filter((r) => r.verified && r.status !== 'resolved').length,
    resolved: fieldReports.filter((r) => r.status === 'resolved').length,
    critical: fieldReports.filter((r) => r.severity === 'critical').length,
  }), [fieldReports]);

  const filteredFieldReports = useMemo(() => {
    const q = fieldSearch.trim().toLowerCase();
    return fieldReports.filter((r) => {
      const okF =
        fieldFilter === 'all' ||
        (fieldFilter === 'unverified' && !r.verified && r.status !== 'resolved') ||
        (fieldFilter === 'verified' && r.verified && r.status !== 'resolved') ||
        (fieldFilter === 'resolved' && r.status === 'resolved') ||
        (fieldFilter === 'critical' && r.severity === 'critical');
      const okQ =
        !q ||
        (r.location || '').toLowerCase().includes(q) ||
        (r.state || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q) ||
        (r.id || '').toLowerCase().includes(q);
      return okF && okQ;
    });
  }, [fieldReports, fieldFilter, fieldSearch]);

  const previewRows = previewRep ? getRowsForReport(previewRep.key) : [];
  const previewCols = previewRows.length ? Object.keys(previewRows[0]) : [];
  const canVerify = ['gov_authority', 'emergency_team', 'admin'].includes(user?.role);

  return (
    <div className="grid" style={{ gap: 16 }}>
      {/* Executive Interactive Header */}
      <div
        className="card"
        style={{
          overflow: 'hidden',
          background: 'linear-gradient(125deg, #0b1930 0%, #1e3a8a 48%, #0f766e 100%)',
          color: '#ffffff',
          border: '1px solid rgba(56,189,248,0.35)',
          borderBottom: '3px solid #fbbf24',
          boxShadow: '0 16px 36px -16px rgba(11,25,48,0.52)',
        }}
      >
        <div className="card-pad flex justify-between items-start flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs" style={{ color: '#99f6e4', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              <ShieldCheck size={14} /> Live Reports &amp; Verification Desk
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: '4px 0 3px', color: '#ffffff' }}>
              Reports &amp; Road Condition Verification
            </h2>
            <div className="text-xs" style={{ color: 'rgba(226,232,240,0.88)' }}>
              Export live MongoDB Atlas datasets (PDF · Excel · CSV · GeoJSON) or verify road blockage reports{syncedAt ? ` · Synced ${syncedAt}` : ''}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setTab('reports')}
              style={{
                padding: '7px 13px', borderRadius: 12, cursor: 'pointer', textAlign: 'center',
                background: tab === 'reports' ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.1)',
                border: tab === 'reports' ? '1.5px solid #fde047' : '1px solid rgba(255,255,255,0.22)',
                color: '#fff',
              }}
            >
              <strong style={{ display: 'block', fontSize: 16, color: '#fde047' }}>{REPORTS.length}</strong>
              <span style={{ fontSize: 10 }}>Reports</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('field')}
              style={{
                padding: '7px 13px', borderRadius: 12, cursor: 'pointer', textAlign: 'center',
                background: tab === 'field' ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.1)',
                border: tab === 'field' ? '1.5px solid #fb7185' : '1px solid rgba(255,255,255,0.22)',
                color: '#fff',
              }}
            >
              <strong style={{ display: 'block', fontSize: 16, color: '#fda4af' }}>{fieldCounts.unverified}</strong>
              <span style={{ fontSize: 10 }}>Unverified</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'rgba(255,255,255,0.14)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 999, fontWeight: 700 }}
              onClick={loadAll}
              disabled={refreshing}
            >
              <RefreshCw size={13} className={refreshing ? 'hl-spin' : ''} /> {refreshing ? 'Syncing…' : 'Refresh'}
            </button>
          </div>
        </div>

        <div className="flex justify-between items-center flex-wrap gap-2" style={{ padding: '10px 20px', background: 'rgba(4,14,28,0.38)', borderTop: '1px solid rgba(255,255,255,0.14)' }}>
          <div className="flex gap-2 flex-wrap">
            {[
              ['reports', `12 Reports & Exports`, FileText],
              ['notifications', `11 Notification Types`, Bell],
              ['field', `Field Road Reports (${fieldReports.length})`, ShieldCheck],
            ].map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '6px 13px', borderRadius: 999, fontSize: 12.2, fontWeight: 700, cursor: 'pointer',
                  border: tab === k ? 'none' : '1px solid rgba(255,255,255,0.22)',
                  background: tab === k ? 'linear-gradient(135deg, #2dd4bf 0%, #38bdf8 100%)' : 'transparent',
                  color: tab === k ? '#031122' : '#e2e8f0',
                }}
              >
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>
          <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: '#99f6e4' }}>PDF · Excel · CSV · GeoJSON</span>
        </div>
      </div>

      {toast && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: '#dcfce7', border: '1px solid #86efac', color: '#14532d', fontSize: 13, fontWeight: 600 }}>
          <Zap size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} /> {toast}
        </div>
      )}

      {/* TAB 1: 12 Reports & Interactive Preview + Export */}
      {tab === 'reports' && (
        <>
          <div className="card card-pad flex justify-between items-center flex-wrap gap-3">
            <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                className="input"
                style={{ paddingLeft: 31, height: 36, fontSize: 13 }}
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                placeholder="Search report title or description..."
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {[
                ['all', `All (${REPORTS.length})`],
                ['geo', `GIS / GeoJSON (${REPORTS.filter((r) => r.geo).length})`],
                ['ops', `Operations (${REPORTS.filter((r) => !r.geo).length})`],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={`btn btn-sm ${reportFilter === k ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setReportFilter(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(295px, 1fr))', gap: 14 }}>
            {filteredReports.map((rep) => {
              const rowCount = getRowsForReport(rep.key).length;
              return (
                <div
                  key={rep.key}
                  className="card card-pad"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                    borderTop: `4px solid ${rep.color}`,
                    background: `linear-gradient(160deg, ${rep.color}0d 0%, #ffffff 52%)`,
                    transition: 'transform 0.16s ease, box-shadow 0.18s ease',
                  }}
                >
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{rep.title}</div>
                      <span
                        className="mono"
                        style={{
                          fontSize: 10.5, fontWeight: 800, padding: '2px 8px', borderRadius: 999,
                          background: `${rep.color}1a`, color: rep.color, flexShrink: 0,
                        }}
                      >
                        {datasets ? `${rowCount} rows` : '—'}
                      </span>
                    </div>
                    <div className="text-xs muted" style={{ marginTop: 4 }}>{rep.desc}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn btn-outline btn-sm" onClick={() => setPreviewRep(rep)}>
                      <Eye size={12} /> Preview
                    </button>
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
                      <button className="btn btn-primary btn-sm" style={{ background: rep.color, borderColor: rep.color }} onClick={() => exportReport(rep, 'geojson')}>
                        <FileJson size={12} /> GeoJSON
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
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
            <div className="card" style={{ overflow: 'hidden' }}>
              <div className="card-header" style={{ background: 'linear-gradient(125deg, #3b173c 0%, #c2410c 100%)', color: '#fff', borderBottom: '3px solid #fde047' }}>
                <div className="card-title" style={{ color: '#fff' }}><Bell size={16} color="#fde047" /> All 11 Real-Time Notification Types</div>
              </div>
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

            <div className="card" style={{ alignSelf: 'start', overflow: 'hidden' }}>
              <div className="card-header" style={{ background: 'linear-gradient(125deg, #052e2b 0%, #0f766e 100%)', color: '#fff', borderBottom: '3px solid #5eead4' }}>
                <div className="card-title" style={{ color: '#fff' }}>Live Dispatched Feed ({sentFeed.length})</div>
                {sentFeed.length > 0 && (
                  <button type="button" className="btn btn-ghost btn-sm" style={{ color: '#99f6e4' }} onClick={() => setSentFeed([])}>
                    <Trash2 size={13} /> Clear
                  </button>
                )}
              </div>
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

      {/* TAB 3: Interactive Field Road Reports & Verification */}
      {tab === 'field' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="card-header" style={{ background: 'linear-gradient(125deg, #0c4a6e 0%, #0369a1 65%, #0e7490 100%)', color: '#fff', borderBottom: '3px solid #fde047' }}>
            <div>
              <div className="card-title" style={{ color: '#fff' }}><ShieldCheck size={17} color="#fde047" /> Field &amp; Citizen Road Blockage Reports</div>
              <div className="card-sub" style={{ color: 'rgba(224,242,254,0.88)' }}>Verifying or clearing a report updates live routing immediately</div>
            </div>
            <span className="mono" style={{ fontSize: 11.5, fontWeight: 800, padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.16)', color: '#fef08a' }}>
              {filteredFieldReports.length} shown
            </span>
          </div>

          <div className="flex justify-between items-center flex-wrap gap-3" style={{ padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 210 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                className="input"
                style={{ paddingLeft: 31, height: 34, fontSize: 13 }}
                value={fieldSearch}
                onChange={(e) => setFieldSearch(e.target.value)}
                placeholder="Search ID, location, state, or description..."
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {[
                ['all', `All (${fieldCounts.all})`],
                ['unverified', `Unverified (${fieldCounts.unverified})`],
                ['verified', `Verified (${fieldCounts.verified})`],
                ['resolved', `Cleared (${fieldCounts.resolved})`],
                ['critical', `Critical (${fieldCounts.critical})`],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={`btn btn-sm ${fieldFilter === k ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setFieldFilter(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Location &amp; Issue</th><th>Severity</th><th>Status</th><th>Reported By</th><th>Action</th></tr></thead>
              <tbody>
                {filteredFieldReports.length === 0 ? (
                  <tr><td colSpan="6" className="muted" style={{ textAlign: 'center', padding: 24 }}>No road reports match the selected filter.</td></tr>
                ) : filteredFieldReports.map((r) => (
                  <tr key={r.id}>
                    <td className="mono"><strong>{r.id}</strong></td>
                    <td><strong>{r.location}</strong> <span className="muted text-xs">({r.state})</span><div className="text-xs muted">{r.description}</div></td>
                    <td><span className={`badge ${r.severity === 'critical' ? 'badge-red' : r.severity === 'high' ? 'badge-amber' : 'badge-blue'}`}>{r.type.replace('_', ' ')} · {r.severity}</span></td>
                    <td><span className={`badge ${r.status === 'resolved' ? 'badge-green' : r.verified ? 'badge-red' : 'badge-amber'}`}>{r.status === 'resolved' ? 'Cleared' : r.verified ? 'Verified' : 'Unverified'}</span></td>
                    <td className="text-xs muted">{r.reportedBy}</td>
                    <td>
                      {canVerify && r.status !== 'resolved' ? (
                        <div className="flex gap-2">
                          {!r.verified && (
                            <button className="btn btn-outline btn-sm" onClick={() => verifyFieldReport(r.id, { verified: true }, `Verified ${r.id}`)}>Verify</button>
                          )}
                          <button className="btn btn-primary btn-sm" onClick={() => verifyFieldReport(r.id, { status: 'resolved', updateEdgeStatus: 'clear' }, `Cleared ${r.id} & reopened corridor.`)}>
                            <CheckCircle2 size={13} /> Clear
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs muted">{r.status === 'resolved' ? 'Done' : 'View only'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Live Report Preview Modal */}
      {previewRep && (
        <div className="modal-backdrop" style={{ zIndex: 150 }} onClick={() => setPreviewRep(null)}>
          <div className="modal-box" style={{ maxWidth: 860, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header" style={{ background: `linear-gradient(125deg, #0f172a 0%, ${previewRep.color} 100%)`, color: '#fff', borderBottom: 'none' }}>
              <div>
                <div className="card-title" style={{ color: '#fff' }}><Eye size={16} /> Live Preview — {previewRep.title}</div>
                <div className="card-sub" style={{ color: 'rgba(241,245,249,0.85)' }}>{previewRows.length} live records from MongoDB Atlas</div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" style={{ color: '#fff' }} onClick={() => setPreviewRep(null)} aria-label="Close preview">
                <X size={16} />
              </button>
            </div>
            <div className="table-wrap" style={{ flex: 1, overflowY: 'auto' }}>
              {previewRows.length === 0 ? (
                <div className="card-pad muted text-sm">No records available in this dataset right now.</div>
              ) : (
                <table className="data-table">
                  <thead><tr>{previewCols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                  <tbody>
                    {previewRows.slice(0, 25).map((row, idx) => (
                      <tr key={idx}>
                        {previewCols.map((c) => <td key={c} className="text-xs">{String(row[c] ?? '—')}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="flex justify-end gap-2 flex-wrap" style={{ padding: '12px 16px', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
              <button className="btn btn-outline btn-sm" onClick={() => exportReport(previewRep, 'csv')}><Download size={12} /> Download CSV</button>
              <button className="btn btn-outline btn-sm" onClick={() => exportReport(previewRep, 'excel')}><FileSpreadsheet size={12} /> Excel</button>
              <button className="btn btn-primary btn-sm" style={{ background: previewRep.color }} onClick={() => setPreviewRep(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
