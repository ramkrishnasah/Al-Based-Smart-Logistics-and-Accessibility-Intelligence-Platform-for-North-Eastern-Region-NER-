import React, { useEffect, useState } from 'react';
import { Building2, Compass, Download } from 'lucide-react';
import { api } from '../services/api';
import { ScoreRing } from '../components/Charts';

export default function AccessibilityPage() {
  const [stateFilter, setStateFilter] = useState('All');
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.getAccessibility(stateFilter).then((res) => {
      setData(res);
      if (res.locations?.length) setSelected(res.locations[0]);
    }).catch(console.error);
  }, [stateFilter]);

  function exportCsv() {
    if (!data) return;
    const header = 'Node,State,Score,Tier,OpenRoads,TotalRoads,Hospitals,Schools,Recommendation\n';
    const rows = data.locations.map((l) =>
      `"${l.name}","${l.state}",${l.overallScore},"${l.tier}",${l.openRoads},${l.totalRoads},${l.hospitals},${l.schools},"${l.recommendation}"`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ner-accessibility-report-${stateFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!data) return <div className="card card-pad muted">Computing regional accessibility scores…</div>;

  return (
    <>
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm" style={{ fontWeight: 600 }}>State Filter:</label>
          <select className="select" style={{ width: 200 }} value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
            {['All', 'Assam', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-outline" onClick={exportCsv}>
          <Download size={14} /> Export Accessibility CSV Report
        </button>
      </div>

      <div className="grid grid-4">
        <div className="kpi-card">
          <div className="kpi-label">Avg Accessibility Score</div>
          <div className="kpi-value">{data.summary.avgScore}<span style={{ fontSize: 15, color: '#64748b' }}>/100</span></div>
          <div className="kpi-meta">{data.summary.totalLocations} hubs & villages</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Critically Isolated</div>
          <div className="kpi-value" style={{ color: '#dc2626' }}>{data.summary.criticallyIsolated}</div>
          <div className="kpi-meta">Score below 40/100</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Underserved Locations</div>
          <div className="kpi-value" style={{ color: '#d97706' }}>{data.summary.underserved}</div>
          <div className="kpi-meta">Score 40–54/100</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Well Connected</div>
          <div className="kpi-value" style={{ color: '#16a34a' }}>{data.summary.wellConnected}</div>
          <div className="kpi-meta">Score ≥ 75/100</div>
        </div>
      </div>

      <div className="grid grid-main-side">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><Compass size={16} color="#059669" /> Location Accessibility Ranking (Lowest First)</div>
              <div className="card-sub">Click any row to inspect healthcare, education & infrastructure recommendations</div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Location</th>
                  <th>State</th>
                  <th>Roads</th>
                  <th>Facilities</th>
                  <th>Score</th>
                  <th>Tier</th>
                </tr>
              </thead>
              <tbody>
                {data.locations.map((loc) => (
                  <tr
                    key={loc.nodeId}
                    onClick={() => setSelected(loc)}
                    style={{ cursor: 'pointer', background: selected?.nodeId === loc.nodeId ? '#f0fdfa' : undefined }}
                  >
                    <td>
                      <strong>{loc.name}</strong>
                      <div className="text-xs muted">{loc.terrain} · {loc.elevation}m</div>
                    </td>
                    <td>{loc.state}</td>
                    <td>{loc.openRoads}/{loc.totalRoads}{loc.blockedRoads > 0 ? <span className="badge badge-red" style={{ marginLeft: 4 }}>{loc.blockedRoads} blk</span> : ''}</td>
                    <td className="text-xs">{loc.hospitals} H · {loc.schools} S · {loc.markets} M</td>
                    <td><strong>{loc.overallScore}</strong>/100</td>
                    <td>
                      <span className={`badge ${loc.overallScore < 40 ? 'badge-red' : loc.overallScore < 55 ? 'badge-amber' : loc.overallScore < 75 ? 'badge-blue' : 'badge-green'}`}>
                        {loc.tier}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {selected && (
          <div className="card" style={{ alignSelf: 'start' }}>
            <div className="card-header">
              <div>
                <div className="card-title">{selected.name}</div>
                <div className="card-sub">{selected.state} · Pop. {selected.population.toLocaleString()}</div>
              </div>
              <ScoreRing score={selected.overallScore} size={68} />
            </div>
            <div className="card-pad grid" style={{ gap: 12 }}>
              <div className="grid" style={{ gap: 8 }}>
                {Object.entries(selected.breakdown).map(([k, v]) => (
                  <div key={k}>
                    <div className="flex justify-between text-xs" style={{ marginBottom: 3, textTransform: 'capitalize' }}>
                      <span>{k.replace(/([A-Z])/g, ' $1')}</span>
                      <strong>{v}/100</strong>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${v}%`, background: v >= 70 ? '#16a34a' : v >= 50 ? '#0284c7' : '#dc2626' }} />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 9, padding: 11, fontSize: 12.5 }}>
                <div className="flex items-center gap-2" style={{ fontWeight: 700, marginBottom: 4 }}>
                  <Building2 size={14} color="#0f766e" /> Nearest Supply Depot
                </div>
                <div>{selected.nearestWarehouse?.name} (~{selected.nearestWarehouse?.distanceKm} km air)</div>
              </div>

              <div className="disclaimer-banner" style={{ background: '#f0fdfa', borderColor: '#99f6e4', color: '#115e59' }}>
                <div>
                  <strong>Planning Recommendation:</strong><br />
                  {selected.recommendation}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
