import React, { useEffect, useState } from 'react';
import { CloudRain, Info, ShieldAlert, TrendingUp } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { MultiLineChart } from '../components/Charts';

export default function RiskAiPage() {
  const { rainfallMultiplier, setRainfallMultiplier } = useAuth();
  const [riskData, setRiskData] = useState(null);
  const [demandData, setDemandData] = useState(null);
  const [stateFilter, setStateFilter] = useState('All');

  useEffect(() => {
    api.getRiskReports(rainfallMultiplier).then(setRiskData).catch(console.error);
  }, [rainfallMultiplier]);

  useEffect(() => {
    api.getDemandForecast(stateFilter).then(setDemandData).catch(console.error);
  }, [stateFilter]);

  if (!riskData) return <div className="card card-pad muted">Running AI landslide & flood risk models…</div>;

  return (
    <>
      <div className="disclaimer-banner">
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Model Notice ({riskData.model}):</strong> {riskData.disclaimer}
        </div>
      </div>

      <div className="grid grid-4">
        <div className="kpi-card">
          <div className="kpi-label">Blocked Corridors</div>
          <div className="kpi-value" style={{ color: '#dc2626' }}>{riskData.summary.blocked}</div>
          <div className="kpi-meta">Verified road closures</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">High-Risk Watch</div>
          <div className="kpi-value" style={{ color: '#ea580c' }}>{riskData.summary.high}</div>
          <div className="kpi-meta">Score ≥ 70/100</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Moderate Risk</div>
          <div className="kpi-value" style={{ color: '#d97706' }}>{riskData.summary.moderate}</div>
          <div className="kpi-meta">Score 45–69/100</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Rainfall Stress Factor</div>
          <div className="kpi-value" style={{ color: '#0284c7' }}>{Math.round(rainfallMultiplier * 100)}%</div>
          <input
            type="range"
            min="0.6"
            max="1.8"
            step="0.1"
            value={rainfallMultiplier}
            onChange={(e) => setRainfallMultiplier(parseFloat(e.target.value))}
            style={{ accentColor: '#0284c7' }}
          />
        </div>
      </div>

      {/* Demand Forecast */}
      {demandData && (
        <div className="grid grid-main-side">
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title"><TrendingUp size={16} color="#0f766e" /> 7-Day Essential Goods Demand Forecast</div>
                <div className="card-sub">{demandData.model} (metric tons / supply units)</div>
              </div>
              <select className="select" style={{ width: 175 }} value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                {['All', 'Assam', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="card-pad">
              <MultiLineChart
                series={demandData.series}
                lines={[
                  { key: 'food', label: 'Food Grains', color: '#0f766e' },
                  { key: 'fuel', label: 'Fuel', color: '#d97706' },
                  { key: 'medical', label: 'Medical', color: '#dc2626' },
                  { key: 'emergency', label: 'Shelter Kits', color: '#0284c7' },
                ]}
              />
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title"><CloudRain size={16} color="#0284c7" /> Priority Demand Hot Zones</div>
            </div>
            <div className="card-pad grid" style={{ gap: 10 }}>
              {demandData.hotZones.map((z) => (
                <div key={z.district} style={{ padding: 11, borderRadius: 9, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                  <div className="flex justify-between items-center">
                    <strong>{z.district}</strong>
                    <span className={`badge ${z.index >= 85 ? 'badge-red' : 'badge-amber'}`}>Index {z.index}</span>
                  </div>
                  <div className="text-xs muted" style={{ marginTop: 3 }}>{z.state} · {z.driver}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Corridor Risk Matrix */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><ShieldAlert size={16} color="#dc2626" /> Landslide & Flood Risk Matrix (35 Highway Corridors)</div>
            <div className="card-sub">Sorted by composite AI risk score (rainfall, slope, soil stability, river proximity & history)</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Highway</th>
                <th>Corridor</th>
                <th>Rainfall</th>
                <th>Slope / River</th>
                <th>Landslide</th>
                <th>Flood</th>
                <th>Composite</th>
                <th>Level</th>
                <th>Primary Risk Factors</th>
              </tr>
            </thead>
            <tbody>
              {riskData.reports.map((r) => (
                <tr key={r.edgeId}>
                  <td><strong className="mono">{r.highway}</strong></td>
                  <td>
                    <strong>{r.fromName} ↔ {r.toName}</strong>
                    <div className="text-xs muted">{r.state} · {r.terrain}</div>
                  </td>
                  <td>{r.rainfallMm} mm</td>
                  <td className="text-xs muted">{r.slopeDeg}° · {r.riverProximityKm} km</td>
                  <td><strong>{r.landslideRisk}</strong></td>
                  <td><strong>{r.floodRisk}</strong></td>
                  <td>
                    <strong style={{ color: r.compositeRisk >= 70 ? '#dc2626' : r.compositeRisk >= 45 ? '#d97706' : '#16a34a' }}>
                      {r.compositeRisk}/100
                    </strong>
                  </td>
                  <td>
                    <span className={`badge ${r.level === 'blocked' || r.level === 'high' ? 'badge-red' : r.level === 'moderate' ? 'badge-amber' : 'badge-green'}`}>
                      {r.level}
                    </span>
                  </td>
                  <td className="text-xs muted" style={{ maxWidth: 260 }}>
                    {r.factors.length ? r.factors.slice(0, 2).join('; ') : 'Within normal threshold'}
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
