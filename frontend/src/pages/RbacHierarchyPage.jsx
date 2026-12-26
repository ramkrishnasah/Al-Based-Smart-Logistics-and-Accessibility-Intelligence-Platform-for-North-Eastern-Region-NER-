import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  Compass,
  Cpu,
  Download,
  HelpCircle,
  Lock,
  Map as MapIcon,
  Route,
  Search,
  ShieldCheck,
  Siren,
  Target,
  TrendingUp,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const QUESTION_META = [
  {
    topic: 'Road Status',
    hint: 'Check open highways, blockages, and live landslide or flood advisories before dispatch.',
    accent: '#0f766e',
    soft: '#f0fdfa',
    ring: '#ccfbf1',
    Icon: MapIcon,
  },
  {
    topic: 'Route Selection',
    hint: 'Compare safer alternatives using travel time, distance, fuel cost, and road risk.',
    accent: '#1d4ed8',
    soft: '#eff6ff',
    ring: '#dbeafe',
    Icon: Route,
  },
  {
    topic: 'Connectivity Gaps',
    hint: 'Spot underserved districts and hill villages using accessibility index scores.',
    accent: '#b45309',
    soft: '#fffbeb',
    ring: '#fde68a',
    Icon: Compass,
  },
  {
    topic: 'Infrastructure Planning',
    hint: 'Prioritize new warehouses, hubs, and feeder roads where demand exceeds access.',
    accent: '#4338ca',
    soft: '#eef2ff',
    ring: '#c7d2fe',
    Icon: Building2,
  },
  {
    topic: 'Emergency Relief',
    hint: 'Coordinate medicines, food, and rescue convoys along verified safe corridors.',
    accent: '#be123c',
    soft: '#fff1f2',
    ring: '#fecdd3',
    Icon: Siren,
  },
];

const ROLE_GROUPS = [
  { key: 'Tier 0', title: 'Administration', note: 'Manages accounts, settings, and platform health.' },
  { key: 'Tier 1', title: 'Government & Planning', note: 'Monitors roads, plans upgrades, and handles emergencies.' },
  { key: 'Tier 2', title: 'Daily Operations', note: 'Runs shipments, fleet routes, and warehouse stock.' },
  { key: 'Tier 3', title: 'Field & Public Users', note: 'Drivers on the road and citizens checking routes.' },
];

const PERM_FLAGS = [
  { code: 'C', label: 'Create' },
  { code: 'R', label: 'Read' },
  { code: 'U', label: 'Update' },
  { code: 'D', label: 'Delete' },
  { code: 'V', label: 'Verify' },
  { code: 'E', label: 'Export' },
];

const MODULE_AREA = {
  'Users & Roles': 'Governance',
  'System Health & Audit': 'Governance',
  'GIS Map & Road Network': 'GIS & Routes',
  'AI Route Optimization': 'GIS & Routes',
  'Shipments & Orders': 'Operations',
  'Fleet & Live GPS': 'Operations',
  'Warehouses & Inventory': 'Operations',
  'Disaster Risk AI': 'Safety',
  'Road Blockage Reports': 'Safety',
  'Emergency Operations': 'Safety',
  'Accessibility Scoring': 'Planning',
  'Citizen Services & AI Chat': 'Public',
};

const ACCESS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'full', label: 'Full' },
  { key: 'approve', label: 'Verify' },
  { key: 'edit', label: 'Edit' },
  { key: 'export', label: 'Export' },
  { key: 'view', label: 'View' },
  { key: 'own', label: 'Own Scope' },
  { key: 'none', label: 'No Access' },
];

function classifyPerm(code) {
  if (!code || code === '—') return { tier: 'none', label: '—' };
  const isScoped = code.includes('*');
  if (isScoped) return { tier: 'own', label: 'Own' };
  if (code.includes('V')) return { tier: 'approve', label: code.includes('D') ? 'Full + Verify' : 'Verify' };
  if (code.includes('D')) return { tier: 'full', label: 'Full' };
  if (code.includes('C') || code.includes('U')) return { tier: 'edit', label: 'Edit' };
  if (code.includes('E')) return { tier: 'export', label: 'Export' };
  if (code.includes('R')) return { tier: 'view', label: 'View' };
  return { tier: 'view', label: code };
}

function describePerm(code) {
  if (!code || code === '—') return 'No access granted to this module (least-privilege restriction).';
  const actions = PERM_FLAGS.filter((f) => code.includes(f.code)).map((f) => f.label.toLowerCase());
  const scopeText = code.includes('*') ? ' Restricted to own or assigned records only.' : '';
  return `Can ${actions.join(', ')}.${scopeText}`;
}

const OBJECTIVE_META = {
  'Smart logistics': {
    cat: 'operations',
    catLabel: 'Operations',
    impact: 'Live dispatch, load handoffs & delivery tracking across hubs.',
    accent: '#1d4ed8',
    soft: '#eff6ff',
    ring: '#dbeafe',
    Icon: Truck,
  },
  'Route intelligence': {
    cat: 'intelligence',
    catLabel: 'Intelligence',
    impact: 'Compare safer corridors by weather, distance & travel risk.',
    accent: '#0f766e',
    soft: '#f0fdfa',
    ring: '#ccfbf1',
    Icon: Route,
  },
  'Accessibility intelligence': {
    cat: 'intelligence',
    catLabel: 'Intelligence',
    impact: 'Score hill & district connectivity to surface isolated towns.',
    accent: '#b45309',
    soft: '#fffbeb',
    ring: '#fde68a',
    Icon: Compass,
  },
  'Infrastructure monitoring': {
    cat: 'operations',
    catLabel: 'Operations',
    impact: 'Map road status, bridges, depots & corridor bottlenecks.',
    accent: '#4338ca',
    soft: '#eef2ff',
    ring: '#c7d2fe',
    Icon: Building2,
  },
  'Real-time monitoring': {
    cat: 'operations',
    catLabel: 'Operations',
    impact: 'Live GPS updates, fleet utilization & delay visibility.',
    accent: '#0284c7',
    soft: '#f0f9ff',
    ring: '#bae6fd',
    Icon: Activity,
  },
  'Disaster management': {
    cat: 'resilience',
    catLabel: 'Resilience & Public',
    impact: 'Prioritize medicines, food & rescue convoys on safe routes.',
    accent: '#be123c',
    soft: '#fff1f2',
    ring: '#fecdd3',
    Icon: Siren,
  },
  'Predictive analytics': {
    cat: 'intelligence',
    catLabel: 'Intelligence',
    impact: '7-day demand trends, ETA estimates & hazard risk alerts.',
    accent: '#6d28d9',
    soft: '#f5f3ff',
    ring: '#ddd6fe',
    Icon: TrendingUp,
  },
  'Government planning': {
    cat: 'resilience',
    catLabel: 'Resilience & Public',
    impact: 'Guide new warehouse, feeder road & district investments.',
    accent: '#059669',
    soft: '#ecfdf5',
    ring: '#a7f3d0',
    Icon: MapIcon,
  },
  'Citizen accessibility': {
    cat: 'resilience',
    catLabel: 'Resilience & Public',
    impact: 'Public road alerts, nearby services & blockage reporting.',
    accent: '#334155',
    soft: '#f1f5f9',
    ring: '#cbd5e1',
    Icon: Users,
  },
};

const OBJECTIVE_TABS = [
  { key: 'all', label: 'All Objectives' },
  { key: 'operations', label: 'Operations' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'resilience', label: 'Resilience & Public' },
];

export default function RbacHierarchyPage() {
  const { user, login, demoAccounts } = useAuth();
  const navigate = useNavigate();
  const [rbac, setRbac] = useState(null);
  const [syncedAt, setSyncedAt] = useState('');
  const [switchingRole, setSwitchingRole] = useState('');
  const [matrixMode, setMatrixMode] = useState('labels');
  const [moduleQuery, setModuleQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState('all');
  const [focusRole, setFocusRole] = useState('');
  const [selectedCell, setSelectedCell] = useState(null);
  const [objFilter, setObjFilter] = useState('all');

  useEffect(() => {
    api.getRbac()
      .then((data) => {
        setRbac(data);
        setSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (user?.role && !focusRole) {
      setFocusRole(user.role);
    }
  }, [user?.role, focusRole]);

  async function switchToRole(roleKey) {
    const acc = demoAccounts.find((a) => a.role === roleKey);
    if (!acc) return;
    setSwitchingRole(roleKey);
    try {
      await login(acc.email, 'ner123');
      const target = rbac?.roleMeta?.[roleKey]?.homeRoute || '/';
      navigate(target);
    } finally {
      setSwitchingRole('');
    }
  }

  if (!rbac) {
    return <div className="card card-pad muted">Loading role hierarchy, RBAC matrix & project blueprint…</div>;
  }

  const { roleKeys, roleMeta, permissionMatrix, objectives, keyQuestions, serviceActors, userCounts } = rbac;

  const activeRoleKey = focusRole || user?.role || roleKeys[0];
  const totalRules = permissionMatrix.length * roleKeys.length;
  let verifyRules = 0;
  let scopedRules = 0;
  let deniedRules = 0;
  const roleCoverage = roleKeys.reduce((acc, rk) => {
    let allowed = 0;
    permissionMatrix.forEach((row) => {
      const code = row.perms[rk] || '—';
      if (code === '—') {
        deniedRules += 1;
      } else {
        allowed += 1;
        if (code.includes('V')) verifyRules += 1;
        if (code.includes('*')) scopedRules += 1;
      }
    });
    acc[rk] = allowed;
    return acc;
  }, {});

  const qNorm = moduleQuery.trim().toLowerCase();
  const filteredMatrix = permissionMatrix.filter((row) => {
    const area = (MODULE_AREA[row.module] || '').toLowerCase();
    const matchesSearch = !qNorm || row.module.toLowerCase().includes(qNorm) || area.includes(qNorm);
    if (!matchesSearch) return false;
    if (accessFilter === 'all') return true;
    const targetCode = row.perms[activeRoleKey] || '—';
    const info = classifyPerm(targetCode);
    if (accessFilter === 'approve') return targetCode.includes('V');
    if (accessFilter === 'export') return targetCode.includes('E');
    if (accessFilter === 'own') return targetCode.includes('*');
    if (accessFilter === 'full') return info.tier === 'full' || targetCode.includes('D');
    return info.tier === accessFilter;
  });

  function exportMatrixCsv() {
    const header = ['Platform Module', 'Area', 'Route', ...roleKeys.map((rk) => roleMeta[rk]?.label || rk)];
    const lines = permissionMatrix.map((row) => [
      `"${row.module}"`,
      `"${MODULE_AREA[row.module] || 'General'}"`,
      `"${row.route}"`,
      ...roleKeys.map((rk) => `"${row.perms[rk] || '—'}"`),
    ].join(','));
    const csv = [header.map((h) => `"${h}"`).join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ner-rbac-audit-matrix-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {/* Hero Banner */}
      <div
        className="card card-pad"
        style={{
          background: 'linear-gradient(135deg, #06101f 0%, #0b2538 55%, #0f4c5c 100%)',
          color: '#f8fafc',
          border: 'none',
        }}
      >
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div style={{ maxWidth: 740 }}>
            <div className="flex items-center gap-2 text-xs" style={{ color: '#5eead4', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              <ShieldCheck size={14} /> Project Blueprint · AI + GIS + MERN Stack
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 800, marginTop: 6, letterSpacing: '-0.02em' }}>
              {rbac.platformName}
            </h2>
            <p style={{ color: '#cbd5e1', fontSize: 13.5, marginTop: 6 }}>
              Layered Role-Based Access Control (RBAC) across 8 human user roles, 2 automated AI/GIS service actors,
              9 core project objectives, and 5 strategic intelligence questions covering all 8 North Eastern states.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <div className="hero-stat" style={{ minWidth: 88, textAlign: 'center' }}>
              <strong>{roleKeys.length}</strong>
              <span>Human Roles</span>
            </div>
            <div className="hero-stat" style={{ minWidth: 88, textAlign: 'center' }}>
              <strong>{serviceActors.length}</strong>
              <span>AI/GIS Engines</span>
            </div>
            <div className="hero-stat" style={{ minWidth: 88, textAlign: 'center' }}>
              <strong>{objectives.length}</strong>
              <span>Objectives</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Core Questions — Balanced 2+3 Editorial Grid */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><HelpCircle size={16} color="#0f766e" /> Five Core Questions This Platform Answers</div>
            <div className="card-sub">Key decisions the portal helps teams make every day across the North East</div>
          </div>
          <span className="text-xs muted">{keyQuestions.length} live modules</span>
        </div>
        <div className="card-pad">
          <div className="fq-grid">
            {keyQuestions.map((item, idx) => {
              const meta = QUESTION_META[idx] || QUESTION_META[0];
              const QIcon = meta.Icon;
              return (
                <Link
                  key={item.q}
                  to={item.route}
                  className={`fq-card ${idx < 2 ? 'fq-wide' : ''}`}
                  style={{
                    '--fq-accent': meta.accent,
                    '--fq-soft': meta.soft,
                    '--fq-ring': meta.ring,
                  }}
                >
                  <div>
                    <div className="fq-head">
                      <div className="fq-meta">
                        <span className="fq-icon">
                          <QIcon size={16} strokeWidth={2} />
                        </span>
                        <span className="fq-topic">{meta.topic}</span>
                      </div>
                      <span className="fq-num">{String(idx + 1).padStart(2, '0')}</span>
                    </div>
                    <h3 className="fq-question">{item.q}</h3>
                    <p className="fq-hint">{meta.hint}</p>
                  </div>

                  <div className="fq-footer">
                    <span className="fq-route">{item.route}</span>
                    <span className="fq-action">
                      {item.action} <ArrowRight size={13} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Clean, Simple User Roles & Access List */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><Users size={16} color="#0f766e" /> User Roles &amp; Portal Access</div>
            <div className="card-sub">
              Pick a role below to open its dashboard. Signed in as:{' '}
              <strong>{user ? `${user.name} (${roleMeta[user.role]?.short || user.role})` : 'Guest'}</strong>
            </div>
          </div>
        </div>

        <div className="card-pad" style={{ padding: '8px 20px 18px' }}>
          {ROLE_GROUPS.map((group, gIdx) => {
            const groupRoles = roleKeys.filter((k) => roleMeta[k]?.tier === group.key);
            return (
              <div
                key={group.key}
                style={{
                  paddingTop: gIdx === 0 ? 10 : 18,
                  paddingBottom: 14,
                  borderBottom: gIdx < ROLE_GROUPS.length - 1 ? '1px solid #eceff3' : 'none',
                }}
              >
                <div className="flex justify-between items-baseline flex-wrap gap-2" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#18212f' }}>{group.title}</div>
                  <div className="text-xs muted">{group.note}</div>
                </div>

                <div style={{ display: 'grid', gap: 8 }}>
                  {groupRoles.map((rk) => {
                    const m = roleMeta[rk];
                    const isCurrent = user?.role === rk;
                    return (
                      <div
                        key={rk}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 12,
                          padding: '10px 14px',
                          borderRadius: 10,
                          border: `1px solid ${isCurrent ? '#0f766e' : '#e4e7ec'}`,
                          background: isCurrent ? '#f0fdfa' : '#ffffff',
                        }}
                      >
                        <div className="flex items-center gap-3" style={{ flex: 1, minWidth: 220 }}>
                          <span
                            style={{
                              width: 9,
                              height: 9,
                              borderRadius: '50%',
                              background: m.color || '#64748b',
                              flexShrink: 0,
                            }}
                          />
                          <div>
                            <div style={{ fontSize: 13.5, fontWeight: 600, color: '#18212f' }}>
                              {m.label}
                              {isCurrent && (
                                <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 600, color: '#0f766e' }}>
                                  (Current)
                                </span>
                              )}
                            </div>
                            <div className="text-xs muted" style={{ marginTop: 1 }}>{m.desc}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-xs muted" style={{ whiteSpace: 'nowrap' }}>
                            {userCounts[rk] || 0} user{(userCounts[rk] || 0) === 1 ? '' : 's'}
                          </span>
                          <button
                            type="button"
                            className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-outline'}`}
                            disabled={switchingRole === rk}
                            onClick={() => (isCurrent ? navigate(m.homeRoute || '/') : switchToRole(rk))}
                          >
                            {switchingRole === rk ? 'Opening…' : isCurrent ? 'Open Dashboard' : 'Open'}
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Simple Background Services Note */}
          <div
            style={{
              marginTop: 10,
              padding: '12px 14px',
              borderRadius: 10,
              background: '#f6f7f9',
              border: '1px solid #e4e7ec',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              fontSize: 12.5,
              color: '#475569',
            }}
          >
            <span>
              <strong>Background Services:</strong>{' '}
              {serviceActors.map((svc, idx) => (
                <span key={svc.id}>
                  {idx > 0 && ' · '}
                  {idx === 0 ? <Cpu size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} /> : <MapIcon size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />}
                  {svc.name}
                </span>
              ))}
            </span>
            <span className="text-xs" style={{ color: '#059669', fontWeight: 600 }}>● Running</span>
          </div>
        </div>
      </div>

      {/* Access Control & Permission Matrix (2027 Governance Ready) */}
      <div className="card pm-card">
        <div className="card-header">
          <div>
            <div className="card-title"><ShieldCheck size={16} color="#0f766e" /> Access Control &amp; Permission Matrix</div>
            <div className="card-sub">
              Click any role column to focus or any cell to inspect exact permissions &amp; scope
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="pm-seg" role="group" aria-label="Matrix display mode">
              <button
                type="button"
                className={matrixMode === 'labels' ? 'is-active' : ''}
                onClick={() => setMatrixMode('labels')}
              >
                Plain Labels
              </button>
              <button
                type="button"
                className={matrixMode === 'codes' ? 'is-active' : ''}
                onClick={() => setMatrixMode('codes')}
              >
                CRUD Codes
              </button>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={exportMatrixCsv}>
              <Download size={13} /> Export CSV
            </button>
          </div>
        </div>

        {/* Live Policy Summary */}
        <div className="pm-summary-strip">
          <div className="pm-stat">
            <span className="pm-stat-label">Active Rules</span>
            <strong>{totalRules}</strong>
            <span className="pm-stat-sub">{permissionMatrix.length} modules × {roleKeys.length} roles</span>
          </div>
          <div className="pm-stat">
            <span className="pm-stat-label">Approval Gates</span>
            <strong style={{ color: '#3730a3' }}>{verifyRules}</strong>
            <span className="pm-stat-sub">Require Verify (V) sign-off</span>
          </div>
          <div className="pm-stat">
            <span className="pm-stat-label">Scoped Access (*)</span>
            <strong style={{ color: '#92400e' }}>{scopedRules}</strong>
            <span className="pm-stat-sub">Own or assigned records only</span>
          </div>
          <div className="pm-stat">
            <span className="pm-stat-label">Denied Rules</span>
            <strong style={{ color: '#475569' }}>{deniedRules}</strong>
            <span className="pm-stat-sub">Zero-trust isolation</span>
          </div>
        </div>

        {/* Interactive Toolbar */}
        <div className="pm-toolbar">
          <label className="pm-search">
            <Search size={14} />
            <input
              type="text"
              value={moduleQuery}
              onChange={(e) => setModuleQuery(e.target.value)}
              placeholder="Search module or area…"
            />
            {moduleQuery && (
              <button type="button" className="pm-clear" onClick={() => setModuleQuery('')} aria-label="Clear search">
                <X size={13} />
              </button>
            )}
          </label>

          <div className="pm-filters">
            <span className="text-xs muted" style={{ whiteSpace: 'nowrap' }}>
              Filter for <strong>{roleMeta[activeRoleKey]?.short || activeRoleKey}</strong>:
            </span>
            {ACCESS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`pm-pill ${accessFilter === f.key ? 'is-active' : ''}`}
                onClick={() => setAccessFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap pm-table-wrap">
          <table className="data-table pm-table">
            <thead>
              <tr>
                <th className="pm-sticky-col">Platform Module</th>
                {roleKeys.map((rk) => {
                  const isFocused = activeRoleKey === rk;
                  const isSignedIn = user?.role === rk;
                  const m = roleMeta[rk];
                  return (
                    <th
                      key={rk}
                      className={`pm-role-th ${isFocused ? 'is-focused' : ''}`}
                      onClick={() => setFocusRole(rk)}
                      title={`Click to highlight ${m?.label || rk}`}
                    >
                      <div className="pm-role-head">
                        <span className="pm-role-dot" style={{ background: m?.color || '#64748b' }} />
                        <span>{m?.short || rk}</span>
                      </div>
                      <div className="pm-role-meta">
                        {isSignedIn ? 'You' : `${userCounts[rk] || 0} user${(userCounts[rk] || 0) === 1 ? '' : 's'}`}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filteredMatrix.length === 0 ? (
                <tr>
                  <td colSpan={roleKeys.length + 1} style={{ textAlign: 'center', padding: '28px 16px', color: '#64748b' }}>
                    No modules match your search or filter.{' '}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ marginLeft: 8 }}
                      onClick={() => { setModuleQuery(''); setAccessFilter('all'); }}
                    >
                      Reset Filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredMatrix.map((row) => (
                  <tr key={row.module}>
                    <td className="pm-sticky-col">
                      <div className="pm-mod-cell">
                        <Link to={row.route} className="pm-mod-link">{row.module}</Link>
                        <span className="pm-area-tag">{MODULE_AREA[row.module] || 'Core'}</span>
                      </div>
                    </td>
                    {roleKeys.map((rk) => {
                      const code = row.perms[rk] || '—';
                      const info = classifyPerm(code);
                      const isFocused = activeRoleKey === rk;
                      const isSelected = selectedCell?.module === row.module && selectedCell?.roleKey === rk;
                      return (
                        <td
                          key={rk}
                          className={`pm-td ${isFocused ? 'is-focused' : ''} ${isSelected ? 'is-selected' : ''}`}
                        >
                          <button
                            type="button"
                            className={`pm-badge pm-tier-${info.tier} ${matrixMode === 'codes' ? 'mono' : ''}`}
                            title={`${roleMeta[rk]?.label || rk} on ${row.module}: ${code} — ${describePerm(code)}`}
                            onClick={() => setSelectedCell(isSelected ? null : { module: row.module, route: row.route, roleKey: rk, code })}
                          >
                            {matrixMode === 'codes' ? code : info.label}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr>
                <td className="pm-sticky-col pm-tfoot-label">Accessible Modules</td>
                {roleKeys.map((rk) => {
                  const count = roleCoverage[rk] || 0;
                  const pct = Math.round((count / permissionMatrix.length) * 100);
                  const isFocused = activeRoleKey === rk;
                  return (
                    <td key={rk} className={`pm-tfoot-cell ${isFocused ? 'is-focused' : ''}`}>
                      <strong>{count}/{permissionMatrix.length}</strong>
                      <div className="pm-cov-track">
                        <span style={{ width: `${pct}%`, background: roleMeta[rk]?.color || '#0f766e' }} />
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Click-to-Inspect Permission Drawer */}
        {selectedCell && (
          <div className="pm-inspector">
            <div className="pm-inspector-main">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="pm-role-dot" style={{ background: roleMeta[selectedCell.roleKey]?.color || '#64748b' }} />
                <strong>{roleMeta[selectedCell.roleKey]?.label || selectedCell.roleKey}</strong>
                <span className="muted">→</span>
                <strong>{selectedCell.module}</strong>
                <span className="pm-code-chip mono">{selectedCell.code}</span>
                {selectedCell.code.includes('*') && (
                  <span className="pm-scope-chip">Own / Assigned Scope</span>
                )}
              </div>
              <p className="pm-inspector-desc">{describePerm(selectedCell.code)}</p>
              <div className="pm-flag-row">
                {PERM_FLAGS.map((f) => {
                  const has = selectedCell.code.includes(f.code);
                  return (
                    <span key={f.code} className={`pm-flag ${has ? 'is-on' : 'is-off'}`}>
                      {has ? <Check size={11} /> : <X size={11} />}
                      {f.label}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to={selectedCell.route} className="btn btn-primary btn-sm">
                Open Module <ArrowRight size={13} />
              </Link>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedCell(null)}>
                Close
              </button>
            </div>
          </div>
        )}

        {/* Governance Footer */}
        <div className="pm-footer">
          <div className="pm-legend">
            <span><strong>C</strong> Create</span>
            <span><strong>R</strong> Read</span>
            <span><strong>U</strong> Update</span>
            <span><strong>D</strong> Delete</span>
            <span><strong>V</strong> Verify</span>
            <span><strong>E</strong> Export</span>
            <span><strong>*</strong> Own scope</span>
          </div>
          <div className="pm-audit">
            <Lock size={12} />
            Least-privilege enforced · Synced {syncedAt || 'live'} from MongoDB
          </div>
        </div>
      </div>

      {/* 9 Complete Project Objectives — Balanced 3×3 Real-Time Grid */}
      <div className="card obj-card-shell">
        <div className="card-header">
          <div>
            <div className="card-title"><Target size={16} color="#059669" /> Project Objectives &amp; Live Module Mapping</div>
            <div className="card-sub">All {objectives.length} platform goals connected to working real-time modules across the North East</div>
          </div>
          <span className="obj-live-pill">
            <span className="obj-live-dot" />
            {objectives.length}/{objectives.length} Live
          </span>
        </div>

        <div className="obj-toolbar">
          <div className="pm-filters">
            {OBJECTIVE_TABS.map((t) => {
              const count = t.key === 'all'
                ? objectives.length
                : objectives.filter((o) => (OBJECTIVE_META[o.objective]?.cat || 'operations') === t.key).length;
              return (
                <button
                  key={t.key}
                  type="button"
                  className={`pm-pill ${objFilter === t.key ? 'is-active' : ''}`}
                  onClick={() => setObjFilter(t.key)}
                >
                  {t.label} ({count})
                </button>
              );
            })}
          </div>
          <span className="text-xs muted">Click any card to open its live module</span>
        </div>

        <div className="card-pad">
          <div className="obj-grid">
            {objectives
              .map((o, i) => ({ ...o, idx: i, meta: OBJECTIVE_META[o.objective] || OBJECTIVE_META['Smart logistics'] }))
              .filter((o) => objFilter === 'all' || o.meta.cat === objFilter)
              .map((o) => {
                const ObjIcon = o.meta.Icon;
                return (
                  <Link
                    key={o.objective}
                    to={o.route}
                    className="obj-item"
                    style={{
                      '--obj-accent': o.meta.accent,
                      '--obj-soft': o.meta.soft,
                      '--obj-ring': o.meta.ring,
                    }}
                  >
                    <div>
                      <div className="obj-item-top">
                        <div className="obj-item-meta">
                          <span className="obj-icon">
                            <ObjIcon size={16} strokeWidth={2} />
                          </span>
                          <span className="obj-cat">{o.meta.catLabel}</span>
                        </div>
                        <span className="obj-num">{String(o.idx + 1).padStart(2, '0')}</span>
                      </div>
                      <h3 className="obj-title">{o.objective}</h3>
                      <p className="obj-func">{o.functionality}</p>
                      <p className="obj-impact">{o.meta.impact}</p>
                    </div>

                    <div className="obj-foot">
                      <span className="fq-route">{o.route}</span>
                      <span className="obj-action">
                        Open <ArrowRight size={13} />
                      </span>
                    </div>
                  </Link>
                );
              })}
          </div>
        </div>

        <div className="obj-footer-bar">
          <span>2027 Readiness · Real-time state &amp; corridor data synced across 8 NER states</span>
          <span className="pm-audit">
            <Check size={13} /> All modules operational
          </span>
        </div>
      </div>
    </>
  );
}
