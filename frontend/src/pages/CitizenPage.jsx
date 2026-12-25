import React, { useEffect, useState } from 'react';
import { Hospital, Package, Search } from 'lucide-react';
import { api } from '../services/api';

export default function CitizenPage() {
  const [code, setCode] = useState('SHP-101');
  const [tracked, setTracked] = useState(null);
  const [trackErr, setTrackErr] = useState('');
  const [facilities, setFacilities] = useState([]);
  const [facFilter, setFacFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('All');
  const [edges, setEdges] = useState([]);
  const [nodes, setNodes] = useState([]);

  useEffect(() => {
    Promise.all([api.getAccessibility('All'), api.getGisNetwork(1)]).then(([acc, gis]) => {
      setFacilities(acc.facilities);
      setEdges(gis.edges);
      setNodes(gis.nodes);
    });
    handleTrack('SHP-101');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleTrack(override) {
    const query = (override ?? code).trim();
    if (!query) return;
    setTrackErr('');
    try {
      const res = await api.trackShipment(query);
      setTracked(res.shipment);
    } catch (err) {
      setTracked(null);
      setTrackErr(err.message);
    }
  }

  const nodeName = (id) => nodes.find((n) => n.id === id)?.name || id;
  const filteredFac = facilities.filter((f) => {
    if (facFilter !== 'all' && f.type !== facFilter) return false;
    if (stateFilter !== 'All' && f.state !== stateFilter) return false;
    return true;
  });

  return (
    <>
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><Package size={16} color="#2563eb" /> Track Parcel / Essential Shipment</div>
              <div className="card-sub">Try IDs: SHP-101, SHP-102, NER-MED-103, SHP-106</div>
            </div>
          </div>
          <div className="card-pad grid" style={{ gap: 12 }}>
            <div className="flex gap-2">
              <input className="input mono" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter Tracking ID…" onKeyDown={(e) => e.key === 'Enter' && handleTrack()} />
              <button className="btn btn-primary" onClick={() => handleTrack()}>
                <Search size={14} /> Track
              </button>
            </div>
            {trackErr && <div className="alert-banner">{trackErr}</div>}
            {tracked && (
              <div style={{ padding: 14, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div className="flex justify-between items-center gap-2">
                  <div>
                    <div className="mono text-xs muted">{tracked.id} · {tracked.trackingCode}</div>
                    <strong style={{ fontSize: 15 }}>{tracked.title}</strong>
                  </div>
                  <span className={`badge ${tracked.status === 'delivered' ? 'badge-green' : tracked.status === 'delayed' ? 'badge-amber' : 'badge-blue'}`}>
                    {tracked.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="text-sm" style={{ marginTop: 8 }}>
                  Route: <strong>{tracked.routePathNames.join(' → ')}</strong>
                </div>
                <div className="text-xs muted" style={{ marginTop: 3 }}>
                  Recipient: {tracked.customerName} · Driver: {tracked.driverName}
                </div>
                <div className="progress-track" style={{ marginTop: 10 }}>
                  <div className="progress-fill" style={{ width: `${tracked.progressPct}%`, background: '#0f766e' }} />
                </div>
                <div className="text-xs muted" style={{ marginTop: 4 }}>{tracked.progressPct}% completed</div>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Live Road Accessibility Check</div>
          </div>
          <div className="table-wrap" style={{ maxHeight: 280, overflowY: 'auto' }}>
            <table className="data-table">
              <thead><tr><th>Highway</th><th>Corridor</th><th>Status</th><th>AI Risk</th></tr></thead>
              <tbody>
                {edges.filter((e) => e.status !== 'clear').concat(edges.filter((e) => e.status === 'clear').slice(0, 4)).map((e) => (
                  <tr key={e.id}>
                    <td className="mono"><strong>{e.highway}</strong></td>
                    <td className="text-xs">{nodeName(e.from)} ↔ {nodeName(e.to)}</td>
                    <td>
                      <span className={`badge ${e.status === 'blocked' ? 'badge-red' : e.status === 'high_risk' ? 'badge-amber' : e.status === 'moderate' ? 'badge-blue' : 'badge-green'}`}>
                        {e.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td><strong>{e.risk?.compositeRisk}</strong>/100</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header flex-wrap">
          <div className="card-title"><Hospital size={16} color="#dc2626" /> Nearby Essential Services Directory</div>
          <div className="flex gap-2">
            <select className="select" style={{ width: 150 }} value={facFilter} onChange={(e) => setFacFilter(e.target.value)}>
              <option value="all">All Types</option>
              <option value="hospital">Hospitals</option>
              <option value="shelter">Relief Shelters</option>
              <option value="school">Schools / Hubs</option>
            </select>
            <select className="select" style={{ width: 170 }} value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
              {['All', 'Assam', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Facility Name</th><th>Type</th><th>State</th><th>Nearest Hub</th><th>Capacity</th></tr></thead>
            <tbody>
              {filteredFac.map((f) => (
                <tr key={f.id}>
                  <td><strong>{f.name}</strong></td>
                  <td><span className={`badge ${f.type === 'hospital' ? 'badge-red' : f.type === 'shelter' ? 'badge-blue' : 'badge-green'}`}>{f.type}</span></td>
                  <td>{f.state}</td>
                  <td>{nodeName(f.nodeId)}</td>
                  <td className="muted">{f.capacity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
