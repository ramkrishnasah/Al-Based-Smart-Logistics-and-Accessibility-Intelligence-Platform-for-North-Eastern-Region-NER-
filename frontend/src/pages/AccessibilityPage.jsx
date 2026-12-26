import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Building2, CheckCircle2, Compass, Download, Gauge, TrendingDown } from 'lucide-react';
import { api } from '../services/api';
import { ScoreRing } from '../components/Charts';

export default function AccessibilityPage() {
  const [stateFilter, setStateFilter] = useState('All');
  const [tierFilter, setTierFilter] = useState('all'); // all | critical | underserved | well
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.getAccessibility(stateFilter).then((res) => {
      setData(res);
      if (res.locations?.length) setSelected(res.locations[0]);
    }).catch(console.error);
  }, [stateFilter]);

  const filteredLocations = useMemo(() => {
    const list = data?.locations || [];
    if (tierFilter === 'critical') return list.filter((l) => l.overallScore < 40);
    if (tierFilter === 'underserved') return list.filter((l) => l.overallScore >= 40 && l.overallScore < 55);
    if (tierFilter === 'well') return list.filter((l) => l.overallScore >= 75);
    return list;
  }, [data, tierFilter]);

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

      <div className="ops-kpi-grid">
        {[
          {
            key: 'all',
            label: 'Avg Accessibility Score',
            role: 'Regional index',
            val: data.summary.avgScore,
            suffix: '/100',
            meta: `${data.summary.totalLocations} hubs & villages`,
            chip: data.summary.avgScore >= 70 ? 'Healthy' : data.summary.avgScore >= 50 ? 'Moderate' : 'Low',
            pct: Math.min(100, Math.max(8, data.summary.avgScore)),
            accent: '#0f766e',
            soft: '#f0fdfa',
            Icon: Gauge,
          },
          {
            key: 'critical',
            label: 'Critically Isolated',
            role: 'Score below 40/100',
            val: data.summary.criticallyIsolated,
            suffix: '',
            meta: 'Urgent corridor priority',
            chip: `${data.summary.totalLocations ? Math.round((data.summary.criticallyIsolated / data.summary.totalLocations) * 100) : 0}% of hubs`,
            pct: data.summary.totalLocations ? Math.round((data.summary.criticallyIsolated / data.summary.totalLocations) * 100) : 0,
            accent: '#be123c',
            soft: '#fff1f2',
            Icon: AlertTriangle,
          },
          {
            key: 'underserved',
            label: 'Underserved Locations',
            role: 'Score 40–54/100',
            val: data.summary.underserved,
            suffix: '',
            meta: 'Upgrade & feeder watch',
            chip: `${data.summary.totalLocations ? Math.round((data.summary.underserved / data.summary.totalLocations) * 100) : 0}% of hubs`,
            pct: data.summary.totalLocations ? Math.round((data.summary.underserved / data.summary.totalLocations) * 100) : 0,
            accent: '#b45309',
            soft: '#fffbeb',
            Icon: TrendingDown,
          },
          {
            key: 'well',
            label: 'Well Connected',
            role: 'Score ≥ 75/100',
            val: data.summary.wellConnected,
            suffix: '',
            meta: 'Reliable all-season access',
            chip: `${data.summary.totalLocations ? Math.round((data.summary.wellConnected / data.summary.totalLocations) * 100) : 0}% of hubs`,
            pct: data.summary.totalLocations ? Math.round((data.summary.wellConnected / data.summary.totalLocations) * 100) : 0,
            accent: '#15803d',
            soft: '#f0fdf4',
            Icon: CheckCircle2,
          },
        ].map((card) => {
          const CardIcon = card.Icon;
          const isActive = tierFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setTierFilter(card.key === 'all' ? 'all' : isActive ? 'all' : card.key)}
              className="ops-kpi"
              style={{
                '--kpi-accent': card.accent,
                '--kpi-soft': card.soft,
                textAlign: 'left',
                cursor: 'pointer',
                background: isActive && card.key !== 'all' ? card.soft : '#ffffff',
                boxShadow: isActive && card.key !== 'all' ? `0 0 0 1.5px ${card.accent}` : undefined,
              }}
            >
              <div className="ops-kpi-top">
                <div>
                  <span className="ops-kpi-label">{card.label}</span>
                  <span className="ops-kpi-role">{card.role}</span>
                </div>
                <span className="ops-kpi-icon">
                  <CardIcon size={18} />
                </span>
              </div>
              <div className="ops-kpi-val-row">
                <div className="ops-kpi-value" style={{ color: card.key === 'all' ? '#111827' : card.accent }}>
                  {card.val}
                  {card.suffix && <span>{card.suffix}</span>}
                </div>
                <span className="ops-kpi-chip">{card.chip}</span>
              </div>
              <div className="ops-kpi-bar">
                <span style={{ width: `${Math.max(4, card.pct)}%` }} />
              </div>
              <div className="ops-kpi-foot">
                <span>{card.meta}</span>
                <strong>{isActive && card.key !== 'all' ? 'Filtered ✓' : card.key === 'all' ? 'View all →' : 'Filter →'}</strong>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-main-side">
        <div className="card" style={{ overflow: 'hidden', borderColor: '#cbd5e1' }}>
          <div
            className="card-header"
            style={{
              background: '#133a35',
              borderBottom: '3px solid #2dd4bf',
              color: '#ffffff',
              padding: '15px 18px',
            }}
          >
            <div className="flex items-center gap-3">
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 9,
                  background: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Compass size={18} color="#99f6e4" />
              </span>
              <div>
                <div className="card-title" style={{ color: '#ffffff', fontSize: 15 }}>
                  Location Accessibility Ranking (Lowest First)
                </div>
                <div className="card-sub" style={{ color: '#b7d4cf' }}>
                  {tierFilter === 'all'
                    ? 'Click any box above to filter or click any row to inspect details'
                    : `Showing ${filteredLocations.length} filtered location${filteredLocations.length === 1 ? '' : 's'}`}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.22)',
                  color: '#e6f4f1',
                  whiteSpace: 'nowrap',
                }}
              >
                {filteredLocations.length} hubs
              </span>
              {tierFilter !== 'all' && (
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: '#ffffff', color: '#133a35', border: 'none', fontWeight: 600 }}
                  onClick={() => setTierFilter('all')}
                >
                  Reset Filter
                </button>
              )}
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
                {filteredLocations.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 24 }} className="muted">
                      No locations match this accessibility tier for {stateFilter}.
                    </td>
                  </tr>
                ) : (
                  filteredLocations.map((loc) => (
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
                  ))
                )}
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
