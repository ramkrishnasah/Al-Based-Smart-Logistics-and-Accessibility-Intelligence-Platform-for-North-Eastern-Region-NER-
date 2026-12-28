import React, { useEffect, useState } from 'react';
import {
  Building2,
  Download,
  Landmark,
  MapPin,
  Megaphone,
  Printer,
  ShieldAlert,
  Warehouse,
} from 'lucide-react';
import { api, apiUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BarChart, MultiLineChart } from '../components/Charts';

export default function GovPortalsPage({ initialRoleTab = 'central' }) {
  const { user, openAuthDrawer } = useAuth();
  const [roleTab, setRoleTab] = useState(initialRoleTab); // central | state | district

  useEffect(() => {
    setRoleTab(initialRoleTab);
  }, [initialRoleTab]);
  const [central, setCentral] = useState(null);
  const [selectedState, setSelectedState] = useState('Assam');
  const [stateData, setStateData] = useState(null);
  const [districtId, setDistrictId] = useState('HAF');
  const [districtData, setDistrictData] = useState(null);
  const [advForm, setAdvForm] = useState({ title: '', severity: 'high', message: '' });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.getGovCentral().then(setCentral).catch(console.error);
  }, []);

  useEffect(() => {
    api.getGovState(selectedState).then(setStateData).catch(console.error);
  }, [selectedState]);

  useEffect(() => {
    api.getGovDistrict(districtId).then(setDistrictData).catch(console.error);
  }, [districtId]);

  async function publishAdvisory(e) {
    e.preventDefault();
    if (!user || !['gov_authority', 'admin', 'emergency_team'].includes(user.role)) {
      openAuthDrawer('login');
      return;
    }
    await api.publishAdvisory({ ...advForm, state: selectedState });
    setMsg(`Published official transport advisory for ${selectedState}.`);
    setAdvForm({ title: '', severity: 'high', message: '' });
    api.getGovState(selectedState).then(setStateData);
  }

  async function updateRoadStatus(edgeId, status) {
    if (!user || !['gov_authority', 'admin', 'emergency_team'].includes(user.role)) {
      openAuthDrawer('login');
      return;
    }
    await api.updateEdge(edgeId, { status });
    setMsg(`Updated corridor ${edgeId} to "${status}". Accessibility score recalculated live!`);
    const [d, s, c] = await Promise.all([api.getGovDistrict(districtId), api.getGovState(selectedState), api.getGovCentral()]);
    setDistrictData(d);
    setStateData(s);
    setCentral(c);
  }

  return (
    <>
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="tabs">
          <button className={`tab-btn ${roleTab === 'central' ? 'active' : ''}`} onClick={() => setRoleTab('central')}>
            <Landmark size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} /> Central Govt (8 States)
          </button>
          <button className={`tab-btn ${roleTab === 'state' ? 'active' : ''}`} onClick={() => setRoleTab('state')}>
            <Building2 size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} /> State Govt Admin
          </button>
          <button className={`tab-btn ${roleTab === 'district' ? 'active' : ''}`} onClick={() => setRoleTab('district')}>
            <MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} /> District Officer
          </button>
        </div>

        <div className="flex gap-2">
          <a className="btn btn-outline btn-sm" href={apiUrl('/admin/export/states-csv')} download>
            <Download size={13} /> Export State CSV
          </a>
          <button className="btn btn-outline btn-sm" onClick={() => window.print()}>
            <Printer size={13} /> Print / PDF
          </button>
        </div>
      </div>

      {msg && <div style={{ padding: '10px 14px', borderRadius: 9, background: '#dcfce7', color: '#15803d', fontSize: 13 }}>{msg}</div>}

      {/* ---------- ROLE 2: CENTRAL GOVERNMENT ADMINISTRATOR ---------- */}
      {roleTab === 'central' && central && (
        <>
          <div className="grid grid-4">
            <div className="kpi-card">
              <div className="kpi-label">States Monitored</div>
              <div className="kpi-value">8</div>
              <div className="kpi-meta">Complete North Eastern Region</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Underserved Districts</div>
              <div className="kpi-value" style={{ color: '#ea580c' }}>{central.underservedDistricts.length}</div>
              <div className="kpi-meta">Connectivity score &lt; 55/100</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Critical Bottlenecks</div>
              <div className="kpi-value" style={{ color: '#dc2626' }}>{central.bottlenecks.length}</div>
              <div className="kpi-meta">High-risk or blocked corridors</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Disaster Preparedness</div>
              <div className="kpi-value" style={{ color: '#16a34a' }}>{central.disasterPreparedness.readinessPct}%</div>
              <div className="kpi-meta">{central.disasterPreparedness.sheltersMapped} shelters · {central.disasterPreparedness.activeAlerts} alerts</div>
            </div>
          </div>

          <div className="grid grid-2">
            <div className="card">
              <div className="card-header"><div className="card-title">8-State Connectivity Index Comparison</div></div>
              <div className="card-pad">
                <BarChart
                  data={central.stateComparison.map((s) => ({ label: s.state.replace(' Pradesh', ''), value: s.connectivityIndex }))}
                  color={(d) => (d.value >= 70 ? '#16a34a' : d.value >= 55 ? '#1459b8' : '#ea580c')}
                />
              </div>
            </div>
            <div className="card">
              <div className="card-header"><div className="card-title">Regional Logistics Demand Forecast (7-Day)</div></div>
              <div className="card-pad">
                <MultiLineChart
                  series={central.demandForecast.series}
                  lines={[
                    { key: 'food', label: 'Food Grains', color: '#0f766e' },
                    { key: 'fuel', label: 'Fuel', color: '#d97706' },
                    { key: 'medical', label: 'Medical', color: '#dc2626' },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-main-side">
            <div className="card">
              <div className="card-header"><div className="card-title">Government Infrastructure Projects Progress</div></div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Project</th><th>State</th><th>Agency</th><th>Budget</th><th>Progress</th><th>Status</th></tr></thead>
                  <tbody>
                    {central.projects.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.name}</strong><div className="text-xs muted">{p.category}</div></td>
                        <td>{p.state}</td>
                        <td className="text-xs">{p.agency}</td>
                        <td>₹{p.budgetCr} Cr</td>
                        <td style={{ minWidth: 110 }}>
                          <div className="text-xs" style={{ marginBottom: 2 }}>{p.progressPct}%</div>
                          <div className="progress-track"><div className="progress-fill" style={{ width: `${p.progressPct}%`, background: p.status === 'delayed' ? '#d97706' : '#1459b8' }} /></div>
                        </td>
                        <td><span className={`badge ${p.status === 'delayed' ? 'badge-amber' : 'badge-green'}`}>{p.status.replace('_', ' ')}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card" style={{ alignSelf: 'start' }}>
              <div className="card-header"><div className="card-title"><Warehouse size={16} color="#7c3aed" /> Recommended New Logistics Hubs</div></div>
              <div className="card-pad grid" style={{ gap: 10 }}>
                {central.hubRecommendations.map((h) => (
                  <div key={h.nodeId} style={{ padding: 11, borderRadius: 9, background: '#f5f3ff', border: '1px solid #ddd6fe', fontSize: 12.5 }}>
                    <div className="flex justify-between items-center">
                      <strong>{h.name} ({h.state})</strong>
                      <span className={`badge ${h.priority === 'Critical' ? 'badge-red' : 'badge-amber'}`}>{h.priority}</span>
                    </div>
                    <div className="text-xs muted" style={{ marginTop: 3 }}>Access {h.score}/100 · Nearest depot {h.nearestHubKm} km away</div>
                    <div className="text-xs" style={{ marginTop: 4 }}>{h.recommendation}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ---------- ROLE 3: STATE GOVERNMENT ADMINISTRATOR ---------- */}
      {roleTab === 'state' && stateData && (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            <strong className="text-sm">Select State:</strong>
            {stateData.states.map((st) => (
              <button key={st} className={`btn btn-sm ${selectedState === st ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSelectedState(st)}>
                {st}
              </button>
            ))}
          </div>

          <div className="grid grid-4">
            <div className="kpi-card"><div className="kpi-label">Districts / Hubs</div><div className="kpi-value">{stateData.summary.totalDistricts}</div><div className="kpi-meta">{stateData.summary.remoteVillages} remote clusters</div></div>
            <div className="kpi-card"><div className="kpi-label">Road Connectivity Score</div><div className="kpi-value" style={{ color: '#0f766e' }}>{stateData.summary.connectivityScore}/100</div><div className="kpi-meta">{stateData.summary.activeRoutes} open · {stateData.summary.blockedRoutes} blocked</div></div>
            <div className="kpi-card"><div className="kpi-label">Warehouses / Vehicles</div><div className="kpi-value">{stateData.summary.warehouses} / {stateData.summary.vehiclesAvailable}</div><div className="kpi-meta">Regional stock & idle fleet</div></div>
            <div className="kpi-card"><div className="kpi-label">Ongoing State Projects</div><div className="kpi-value">{stateData.summary.ongoingProjects}</div><div className="kpi-meta">MoDoNER / NHIDCL / PWD</div></div>
          </div>

          <div className="grid grid-main-side">
            <div className="card">
              <div className="card-header"><div className="card-title">{selectedState} District Accessibility Ranking</div></div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>District / Hub</th><th>Open Roads</th><th>Hospitals</th><th>Score</th><th>Tier</th></tr></thead>
                  <tbody>
                    {stateData.districts.map((d) => (
                      <tr key={d.nodeId}>
                        <td><strong>{d.name}</strong><div className="text-xs muted">{d.terrain} · {d.elevation}m</div></td>
                        <td>{d.openRoads}/{d.totalRoads}</td>
                        <td>{d.hospitals}</td>
                        <td><strong>{d.overallScore}/100</strong></td>
                        <td><span className={`badge ${d.overallScore < 45 ? 'badge-red' : d.overallScore < 65 ? 'badge-amber' : 'badge-green'}`}>{d.tier}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card" style={{ alignSelf: 'start' }}>
              <div className="card-header"><div className="card-title"><Megaphone size={16} color="#ea580c" /> Publish Transport Advisory ({selectedState})</div></div>
              <form onSubmit={publishAdvisory} className="card-pad grid" style={{ gap: 10 }}>
                <div className="field"><label>Advisory Title</label><input className="input" required value={advForm.title} onChange={(e) => setAdvForm({ ...advForm, title: e.target.value })} placeholder="e.g. Night Freight Restriction on NH-27" /></div>
                <div className="field"><label>Severity</label><select className="select" value={advForm.severity} onChange={(e) => setAdvForm({ ...advForm, severity: e.target.value })}><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option></select></div>
                <div className="field"><label>Official Notice</label><textarea className="textarea" required value={advForm.message} onChange={(e) => setAdvForm({ ...advForm, message: e.target.value })} /></div>
                <button className="btn btn-primary" type="submit">Publish Official Advisory</button>
              </form>
              <div className="card-pad" style={{ borderTop: '1px solid #e2e8f0', display: 'grid', gap: 8 }}>
                {stateData.advisories.map((a) => (
                  <div key={a.id} style={{ padding: 9, borderRadius: 8, background: '#fff7ed', border: '1px solid #fed7aa', fontSize: 12 }}>
                    <div className="flex justify-between"><strong>{a.title}</strong><span className="badge badge-amber">{a.severity}</span></div>
                    <div className="text-xs muted" style={{ marginTop: 3 }}>{a.message}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ---------- ROLE 4: DISTRICT ADMINISTRATION OFFICER ---------- */}
      {roleTab === 'district' && districtData && (
        <>
          <div className="flex items-center gap-3 flex-wrap">
            <strong className="text-sm">Select District / Town:</strong>
            <select className="select" style={{ width: 260 }} value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
              {districtData.allDistricts.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.state})</option>)}
            </select>
            <span className="badge badge-teal">Live Accessibility Score: {districtData.district.overallScore}/100 ({districtData.district.tier})</span>
          </div>

          <div className="grid grid-main-side">
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title"><ShieldAlert size={16} color="#dc2626" /> Update Local Road Status ({districtData.district.name})</div>
                  <div className="card-sub">Updating a road status immediately recalculates district accessibility & reroutes trucks!</div>
                </div>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Highway</th><th>Corridor</th><th>Risk</th><th>Current</th><th>Set Status</th></tr></thead>
                  <tbody>
                    {districtData.localRoads.map((r) => (
                      <tr key={r.id}>
                        <td className="mono"><strong>{r.highway}</strong></td>
                        <td>{r.fromName} ↔ {r.toName}</td>
                        <td><strong>{r.risk.compositeRisk}</strong>/100</td>
                        <td><span className={`badge ${r.status === 'blocked' ? 'badge-red' : r.status === 'moderate' ? 'badge-amber' : 'badge-green'}`}>{r.status}</span></td>
                        <td>
                          <div className="flex gap-2">
                            <button className="btn btn-outline btn-sm" onClick={() => updateRoadStatus(r.id, 'clear')}>Clear</button>
                            <button className="btn btn-outline btn-sm" onClick={() => updateRoadStatus(r.id, 'moderate')}>Moderate</button>
                            <button className="btn btn-danger btn-sm" onClick={() => updateRoadStatus(r.id, 'blocked')}>Block</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card" style={{ alignSelf: 'start' }}>
              <div className="card-header"><div className="card-title"><Warehouse size={16} color="#7c3aed" /> Nearby Supply Depot</div></div>
              <div className="card-pad grid" style={{ gap: 9 }}>
                <strong>{districtData.nearbyWarehouse?.name}</strong>
                <div className="text-xs muted">Approx. {districtData.district.nearestWarehouse?.distanceKm} km from {districtData.district.name}</div>
                {(districtData.nearbyWarehouse?.items || []).map((i) => (
                  <div key={i.sku} className="flex justify-between text-xs" style={{ padding: '6px 9px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <span>{i.name}</span>
                    <strong>{i.quantity} {i.unit}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
