import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Compass,
  Cpu,
  HelpCircle,
  Map as MapIcon,
  Route,
  ShieldCheck,
  Siren,
  Target,
  Users,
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

export default function RbacHierarchyPage() {
  const { user, login, demoAccounts } = useAuth();
  const navigate = useNavigate();
  const [rbac, setRbac] = useState(null);
  const [switchingRole, setSwitchingRole] = useState('');

  useEffect(() => {
    api.getRbac().then(setRbac).catch(console.error);
  }, []);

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

      {/* RBAC Permission Matrix */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><ShieldCheck size={16} color="#6366f1" /> RBAC Permission Matrix</div>
            <div className="card-sub">C = Create · R = Read · U = Update · D = Delete · V = Verify/Approve · E = Export · * = Own/Tracked scope only</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Platform Module</th>
                {roleKeys.map((rk) => (
                  <th
                    key={rk}
                    style={{
                      textAlign: 'center',
                      background: user?.role === rk ? '#ccfbf1' : undefined,
                      color: user?.role === rk ? '#0f766e' : undefined,
                    }}
                  >
                    {roleMeta[rk]?.short || rk}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {permissionMatrix.map((row) => (
                <tr key={row.module}>
                  <td>
                    <Link to={row.route} style={{ fontWeight: 600, color: '#0f172a' }}>
                      {row.module}
                    </Link>
                  </td>
                  {roleKeys.map((rk) => {
                    const code = row.perms[rk] || '—';
                    const isCurrent = user?.role === rk;
                    return (
                      <td
                        key={rk}
                        style={{
                          textAlign: 'center',
                          background: isCurrent ? '#f0fdfa' : undefined,
                        }}
                      >
                        <span
                          className={`mono text-xs ${code === '—' ? 'muted' : ''}`}
                          style={{
                            fontWeight: code === '—' ? 400 : 700,
                            color: code === '—' ? '#94a3b8' : isCurrent ? '#0f766e' : '#0f172a',
                          }}
                        >
                          {code}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 9 Complete Project Objectives */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><Target size={16} color="#059669" /> 2. Complete Project Objectives Mapping</div>
            <div className="card-sub">All 9 objectives implemented across live interactive modules</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>#</th><th>Objective</th><th>Platform Functionality</th><th>Live Module</th></tr>
            </thead>
            <tbody>
              {objectives.map((o, i) => (
                <tr key={o.objective}>
                  <td className="mono muted">{String(i + 1).padStart(2, '0')}</td>
                  <td><strong>{o.objective}</strong></td>
                  <td>{o.functionality}</td>
                  <td>
                    <Link to={o.route} className="btn btn-outline btn-sm">
                      Open <ArrowRight size={12} />
                    </Link>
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
