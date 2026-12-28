import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Download,
  Plus,
  Sparkles,
  Warehouse,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import useLiveRefresh from '../hooks/useLiveRefresh';
import { useAuth } from '../context/AuthContext';
import { ScoreRing } from '../components/Charts';

export default function WarehousePage() {
  const { user, openAuthDrawer } = useAuth();
  const [warehouses, setWarehouses] = useState([]);
  const [movements, setMovements] = useState([]);
  const [suitability, setSuitability] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [selectedId, setSelectedId] = useState('WH-01');
  const [stateFilter, setStateFilter] = useState('All');
  const [viewTab, setViewTab] = useState('inventory'); // inventory | suitability
  const [showRegister, setShowRegister] = useState(false);
  const [whForm, setWhForm] = useState({ name: '', nodeId: 'TAW', capacityUnits: 16000, zone: 'Zone A — Cold & Essential' });
  const [form, setForm] = useState({ sku: '', name: '', category: 'food', type: 'incoming', quantity: 100, note: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function load() {
    const [res, suit, gis] = await Promise.all([api.getWarehouses(), api.getHubSuitability(), api.getGisNetwork(1)]);
    setWarehouses(res.warehouses);
    setMovements(res.movements);
    setSuitability(suit.ranked || []);
    setNodes(gis.nodes || []);
    if (res.warehouses.length && !res.warehouses.some((w) => w.id === selectedId)) {
      setSelectedId(res.warehouses[0].id);
    }
  }

  useEffect(() => {
    load().catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLiveRefresh(() => { load().catch(() => {}); }, 20000);

  const visibleWarehouses = stateFilter === 'All' ? warehouses : warehouses.filter((w) => w.state === stateFilter);
  const wh = warehouses.find((w) => w.id === selectedId);
  const canEdit = ['warehouse_manager', 'logistics_manager', 'emergency_team', 'admin'].includes(user?.role);
  const allLowSkus = warehouses.flatMap((w) => w.items.filter((i) => i.quantity <= i.reorderLevel).map((i) => ({ ...i, whName: w.name, whId: w.id })));

  // 8 Role-7 KPI metrics
  const totalCapacity = warehouses.reduce((s, w) => s + (w.capacityUnits || 0), 0);
  const occupiedUnits = warehouses.reduce((s, w) => s + w.items.reduce((a, i) => a + i.quantity, 0), 0);
  const availUnits = Math.max(0, totalCapacity - occupiedUnits);
  const incomingCount = movements.filter((m) => m.type === 'incoming').length;
  const outgoingCount = movements.filter((m) => m.type === 'outgoing').length;

  async function handleStockSubmit(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (!canEdit) {
      setErr('Sign in as Warehouse Manager (warehouse@ner.gov.in / ner123) or Admin to update stock.');
      openAuthDrawer('login');
      return;
    }
    try {
      await api.recordStock(selectedId, form);
      setMsg(`Recorded ${form.type} of ${form.quantity} units for SKU ${form.sku.toUpperCase()}.`);
      setForm({ ...form, sku: '', name: '', note: '', quantity: 100 });
      load();
    } catch (error) {
      setErr(error.message);
    }
  }

  async function handleRegisterWh(e) {
    e.preventDefault();
    if (!canEdit) {
      openAuthDrawer('login');
      return;
    }
    const res = await api.registerWarehouse(whForm);
    setMsg(`Registered warehouse "${res.warehouse.name}" (${res.warehouse.state})!`);
    setShowRegister(false);
    setWhForm({ name: '', nodeId: 'TAW', capacityUnits: 16000, zone: 'Zone A — Cold & Essential' });
    load();
  }

  function exportInventoryCsv() {
    const header = 'Warehouse,State,SKU,Item,Category,Quantity,ReorderLevel,Unit\n';
    const rows = warehouses.flatMap((w) =>
      w.items.map((i) => `"${w.name}","${w.state}","${i.sku}","${i.name}","${i.category}",${i.quantity},${i.reorderLevel},"${i.unit}"`)
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ner-warehouse-inventory.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {/* 8 Warehouse Dashboard KPIs */}
      <div className="grid grid-4">
        <div className="kpi-card"><div className="kpi-label">Total Warehouses</div><div className="kpi-value" style={{ color: '#7c3aed' }}>{warehouses.length}</div><div className="kpi-meta">Regional NER depots</div></div>
        <div className="kpi-card"><div className="kpi-label">Available Storage</div><div className="kpi-value" style={{ color: '#16a34a' }}>{(availUnits / 1000).toFixed(1)}k</div><div className="kpi-meta">Units open capacity</div></div>
        <div className="kpi-card"><div className="kpi-label">Occupied Storage</div><div className="kpi-value" style={{ color: '#0284c7' }}>{(occupiedUnits / 1000).toFixed(1)}k</div><div className="kpi-meta">{Math.round((occupiedUnits / Math.max(1, totalCapacity)) * 100)}% utilization</div></div>
        <div className="kpi-card"><div className="kpi-label">Low-Stock / Alerts</div><div className="kpi-value" style={{ color: '#dc2626' }}>{allLowSkus.length}</div><div className="kpi-meta">{incomingCount} in · {outgoingCount} out ledger</div></div>
      </div>

      {/* Toolbar */}
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="tabs">
          <button className={`tab-btn ${viewTab === 'inventory' ? 'active' : ''}`} onClick={() => setViewTab('inventory')}>Depots & Inventory</button>
          <button className={`tab-btn ${viewTab === 'suitability' ? 'active' : ''}`} onClick={() => setViewTab('suitability')}><Sparkles size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />AI Location Suitability</button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button className="btn btn-outline btn-sm" onClick={exportInventoryCsv}><Download size={13} /> Export CSV</button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowRegister(true)}><Plus size={14} /> Register Warehouse</button>
        </div>
      </div>

      {msg && <div style={{ padding: '10px 14px', borderRadius: 9, background: '#dcfce7', color: '#15803d', fontSize: 13 }}>{msg}</div>}
      {err && <div className="alert-banner">{err}</div>}

      {viewTab === 'suitability' ? (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><Sparkles size={16} color="#7c3aed" /> AI-Based Warehouse Location Suitability Analysis</div>
              <div className="card-sub">Ranks NER locations by accessibility gap, nearest depot distance, population demand & connectivity</div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Rank</th><th>District / Hub</th><th>State</th><th>Population</th><th>Depot Gap</th><th>Current Access</th><th>Suitability</th><th>Recommendation</th></tr></thead>
              <tbody>
                {suitability.slice(0, 10).map((s, i) => (
                  <tr key={s.nodeId}>
                    <td className="mono"><strong>#{i + 1}</strong></td>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.state}</td>
                    <td>{s.population.toLocaleString()}</td>
                    <td>{s.nearestDepotKm} km</td>
                    <td>{s.currentScore}/100</td>
                    <td><strong style={{ color: '#7c3aed' }}>{s.suitabilityScore}/100</strong></td>
                    <td><span className={`badge ${s.suitabilityScore >= 60 ? 'badge-purple' : 'badge-blue'}`}>{s.recommendation}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            <strong className="text-sm">State:</strong>
            {['All', 'Assam', 'Nagaland', 'Sikkim', 'Tripura', 'Meghalaya', 'Arunachal Pradesh', 'Manipur', 'Mizoram'].map((st) => (
              <button key={st} className={`btn btn-sm ${stateFilter === st ? 'btn-primary' : 'btn-outline'}`} onClick={() => setStateFilter(st)}>{st}</button>
            ))}
          </div>

          {allLowSkus.length > 0 && (
            <div className="disclaimer-banner" style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <div><strong>Low-Stock Alert ({allLowSkus.length}):</strong> {allLowSkus.map((i) => `${i.name} @ ${i.whName} (${i.quantity}/${i.reorderLevel})`).join(' · ')}</div>
            </div>
          )}

          <div className="grid grid-3">
            {visibleWarehouses.map((w) => {
              const total = w.items.reduce((s, i) => s + i.quantity, 0);
              const utilPct = Math.min(100, Math.round((total / Math.max(1, w.capacityUnits)) * 100));
              const low = w.items.filter((i) => i.quantity <= i.reorderLevel).length;
              const active = w.id === selectedId;
              return (
                <button
                  key={w.id}
                  onClick={() => setSelectedId(w.id)}
                  className="card card-pad"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    borderColor: active ? '#7c3aed' : undefined,
                    background: active ? 'linear-gradient(135deg, #f5f3ff 0%, #ffffff 100%)' : '#ffffff',
                  }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {low > 0 ? <span className="badge badge-red">{low} low</span> : <span className="badge badge-green">Healthy</span>}
                      <span className="mono text-xs muted">{w.id}</span>
                    </div>
                    <strong style={{ fontSize: 15, display: 'block', marginTop: 6 }}>{w.name}</strong>
                    <div className="text-xs muted">{w.state} · Mgr: {w.manager}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 6 }}>{total.toLocaleString()} <span className="text-xs muted">/ {w.capacityUnits.toLocaleString()}</span></div>
                  </div>
                  <ScoreRing score={utilPct} size={62} stroke={7} label="Load %" />
                </button>
              );
            })}
          </div>

          <div className="grid grid-main-side">
            <div className="card" style={{ overflow: 'hidden' }}>
              <div
                className="card-header"
                style={{
                  background: 'linear-gradient(125deg, #1e1b4b 0%, #4338ca 55%, #0e7490 100%)',
                  color: '#ffffff',
                  borderBottom: '3px solid #fbbf24',
                }}
              >
                <div>
                  <div className="card-title" style={{ color: '#ffffff', fontWeight: 800 }}>
                    <Warehouse size={17} color="#fde047" /> {wh?.name || 'Inventory'}
                  </div>
                  <div className="card-sub" style={{ color: 'rgba(224,231,255,0.88)' }}>
                    {wh?.state ? `${wh.state} · ` : ''}{wh?.items.length || 0} active SKUs · Capacity {wh?.capacityUnits?.toLocaleString()} units
                  </div>
                </div>
                {wh?.id && (
                  <span
                    className="mono"
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.16)',
                      border: '1px solid rgba(255,255,255,0.34)',
                      color: '#fef08a',
                    }}
                  >
                    {wh.id}
                  </span>
                )}
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>SKU</th><th>Item Name</th><th>Category</th><th>Quantity</th><th>Reorder</th><th>Status</th></tr></thead>
                  <tbody>
                    {(wh?.items || []).map((item) => {
                      const isLow = item.quantity <= item.reorderLevel;
                      return (
                        <tr key={item.sku}>
                          <td className="mono"><strong>{item.sku}</strong></td>
                          <td><strong>{item.name}</strong></td>
                          <td style={{ textTransform: 'capitalize' }}>{item.category}</td>
                          <td><strong>{item.quantity.toLocaleString()}</strong> {item.unit}</td>
                          <td className="muted">{item.reorderLevel.toLocaleString()}</td>
                          <td><span className={`badge ${isLow ? 'badge-red' : 'badge-green'}`}>{isLow ? 'Reorder' : 'In Stock'}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card" style={{ alignSelf: 'start', overflow: 'hidden' }}>
              <div
                className="card-header flex-wrap"
                style={{
                  background:
                    form.type === 'incoming'
                      ? 'linear-gradient(125deg, #052e2b 0%, #0f766e 100%)'
                      : 'linear-gradient(125deg, #450a0a 0%, #be123c 100%)',
                  color: '#ffffff',
                  borderBottom: form.type === 'incoming' ? '3px solid #a3e635' : '3px solid #fde047',
                  transition: 'background 0.25s ease, border-color 0.25s ease',
                  gap: 10,
                }}
              >
                <div>
                  <div className="card-title" style={{ color: '#ffffff', fontWeight: 800 }}>
                    {form.type === 'incoming'
                      ? <ArrowDownCircle size={17} color="#bef264" />
                      : <ArrowUpCircle size={17} color="#fde047" />}
                    Record Incoming / Outgoing Goods
                  </div>
                  <div className="card-sub" style={{ color: 'rgba(241,245,249,0.88)' }}>
                    {form.type === 'incoming' ? 'Mode: Stock IN (add to depot)' : 'Mode: Dispatch OUT (deduct from depot)'}
                  </div>
                </div>

                <div
                  style={{
                    display: 'inline-flex',
                    padding: 3,
                    borderRadius: 999,
                    background: 'rgba(2,6,23,0.36)',
                    border: '1px solid rgba(255,255,255,0.24)',
                    gap: 3,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: 'incoming' })}
                    style={{
                      border: 'none',
                      borderRadius: 999,
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                      background: form.type === 'incoming' ? '#bef264' : 'transparent',
                      color: form.type === 'incoming' ? '#052e2b' : '#e2e8f0',
                    }}
                  >
                    IN
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: 'outgoing' })}
                    style={{
                      border: 'none',
                      borderRadius: 999,
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                      background: form.type === 'outgoing' ? '#fde047' : 'transparent',
                      color: form.type === 'outgoing' ? '#450a0a' : '#e2e8f0',
                    }}
                  >
                    OUT
                  </button>
                </div>
              </div>
              <form onSubmit={handleStockSubmit} className="card-pad grid" style={{ gap: 11 }}>
                <div className="flex gap-2">
                  <button type="button" className={`btn btn-sm ${form.type === 'incoming' ? 'btn-primary' : 'btn-outline'}`} style={{ flex: 1 }} onClick={() => setForm({ ...form, type: 'incoming' })}><ArrowDownCircle size={14} /> Incoming</button>
                  <button type="button" className={`btn btn-sm ${form.type === 'outgoing' ? 'btn-danger' : 'btn-outline'}`} style={{ flex: 1 }} onClick={() => setForm({ ...form, type: 'outgoing' })}><ArrowUpCircle size={14} /> Outgoing</button>
                </div>
                <div className="field"><label>SKU</label><input className="input mono" required placeholder="e.g. MED-01" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
                {form.type === 'incoming' && <div className="field"><label>Item Name</label><input className="input" placeholder="e.g. Cold-Chain Vaccine Box" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>}
                <div className="field"><label>Quantity</label><input className="input" type="number" min="1" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
                <div className="field"><label>Note</label><input className="input" placeholder="Convoy ref…" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
                <button className="btn btn-primary" type="submit">Update Stock Ledger</button>
              </form>
            </div>
          </div>
        </>
      )}

      {showRegister && (
        <div className="modal-backdrop" onClick={() => setShowRegister(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="card-header"><div className="card-title"><Warehouse size={16} /> Register New Warehouse</div><button className="btn btn-ghost btn-sm" onClick={() => setShowRegister(false)}><X size={16} /></button></div>
            <form onSubmit={handleRegisterWh} className="card-pad grid" style={{ gap: 11 }}>
              <div className="field"><label>Warehouse Name</label><input className="input" required placeholder="e.g. Tawang High-Altitude Depot" value={whForm.name} onChange={(e) => setWhForm({ ...whForm, name: e.target.value })} /></div>
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field"><label>Map Location</label><select className="select" value={whForm.nodeId} onChange={(e) => setWhForm({ ...whForm, nodeId: e.target.value })}>{nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.state})</option>)}</select></div>
                <div className="field"><label>Storage Capacity (units)</label><input className="input" type="number" min="500" value={whForm.capacityUnits} onChange={(e) => setWhForm({ ...whForm, capacityUnits: e.target.value })} /></div>
              </div>
              <div className="field"><label>Primary Storage Zone</label><input className="input" value={whForm.zone} onChange={(e) => setWhForm({ ...whForm, zone: e.target.value })} /></div>
              <div className="flex justify-between gap-2"><button type="button" className="btn btn-outline" onClick={() => setShowRegister(false)}>Cancel</button><button type="submit" className="btn btn-primary">Register Depot</button></div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
