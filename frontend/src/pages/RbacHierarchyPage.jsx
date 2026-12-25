import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  HelpCircle,
  Layers,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TIER_GROUPS = [
  { key: 'Tier 0', title: 'Tier 0 — System Governance', color: '#6366f1', desc: 'Platform-wide configuration, security, RBAC & audit control' },
  { key: 'Tier 1', title: 'Tier 1 — Governance, Planning & Crisis Response', color: '#0284c7', desc: 'Regional monitoring, accessibility planning & emergency command' },
  { key: 'Tier 2', title: 'Tier 2 — Logistics & Warehouse Operations', color: '#0f766e', desc: 'Freight dispatch, fleet tracking, routing & inventory depots' },
  { key: 'Tier 3', title: 'Tier 3 — Field Execution & Public Access', color: '#d97706', desc: 'Driver delivery execution, GPS pings & citizen services' },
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

      {/* 5 Core Questions */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><HelpCircle size={16} color="#0284c7" /> Five Core Questions This Platform Answers</div>
            <div className="card-sub">Every question links directly to a live module in this application</div>
          </div>
        </div>
        <div className="card-pad grid grid-3" style={{ gap: 12 }}>
          {keyQuestions.map((item, idx) => (
            <div
              key={idx}
              style={{
                padding: 14,
                borderRadius: 11,
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <span className="badge badge-teal" style={{ marginBottom: 7 }}>Question {idx + 1}</span>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', lineHeight: 1.4 }}>{item.q}</div>
              </div>
              <Link to={item.route} className="btn btn-outline btn-sm" style={{ alignSelf: 'flex-start' }}>
                {item.action} <ArrowRight size={13} />
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Tiered Role Hierarchy */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><Layers size={16} color="#0f766e" /> 3.1 Layered Role Hierarchy (Click Any Role to Enter Dashboard)</div>
            <div className="card-sub">Currently viewing as: <strong>{user ? `${user.name} (${roleMeta[user.role]?.short || user.role})` : 'Guest'}</strong></div>
          </div>
        </div>
        <div className="card-pad grid" style={{ gap: 14 }}>
          {TIER_GROUPS.map((tier) => {
            const tierRoles = roleKeys.filter((k) => roleMeta[k]?.tier === tier.key);
            return (
              <div
                key={tier.key}
                style={{
                  border: '1px solid #e2e8f0',
                  borderLeft: `4px solid ${tier.color}`,
                  borderRadius: 11,
                  padding: '13px 15px',
                  background: '#fff',
                }}
              >
                <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 10 }}>
                  <div>
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>{tier.title}</strong>
                    <div className="text-xs muted">{tier.desc}</div>
                  </div>
                  <span className="badge badge-slate">{tierRoles.length} {tierRoles.length === 1 ? 'Role' : 'Roles'}</span>
                </div>
                <div className="grid grid-3" style={{ gap: 10 }}>
                  {tierRoles.map((rk) => {
                    const m = roleMeta[rk];
                    const isCurrent = user?.role === rk;
                    return (
                      <div
                        key={rk}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          border: `1px solid ${isCurrent ? m.color : '#e2e8f0'}`,
                          background: isCurrent ? '#f0fdfa' : '#f8fafc',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="flex items-center gap-2" style={{ fontWeight: 700, fontSize: 13 }}>
                              <span className="legend-dot" style={{ background: m.color }} />
                              {m.label}
                            </span>
                            {isCurrent && <span className="badge badge-teal">Active</span>}
                          </div>
                          <div className="text-xs muted" style={{ marginTop: 4 }}>{m.desc}</div>
                        </div>
                        <div className="flex justify-between items-center gap-2" style={{ marginTop: 4 }}>
                          <span className="text-xs muted">{userCounts[rk] || 0} account(s)</span>
                          <button
                            className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-outline'}`}
                            disabled={switchingRole === rk}
                            onClick={() => (isCurrent ? navigate(m.homeRoute || '/') : switchToRole(rk))}
                          >
                            <Sparkles size={12} />
                            {switchingRole === rk ? 'Switching…' : isCurrent ? 'Open Home' : 'Try Role'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Service Actors */}
          <div className="grid grid-2" style={{ gap: 12 }}>
            {serviceActors.map((svc, idx) => (
              <div
                key={svc.id}
                style={{
                  border: '1px dashed #94a3b8',
                  borderRadius: 11,
                  padding: '12px 15px',
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 11,
                }}
              >
                <div className="kpi-icon" style={{ background: idx === 0 ? '#ede9fe' : '#e0f2fe', color: idx === 0 ? '#7c3aed' : '#0284c7', flexShrink: 0 }}>
                  {idx === 0 ? <Cpu size={18} /> : <MapIcon size={18} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div className="flex justify-between items-center gap-2">
                    <strong style={{ fontSize: 13.5 }}>{svc.name}</strong>
                    <span className="badge badge-green">Online</span>
                  </div>
                  <div className="text-xs muted" style={{ marginTop: 3 }}>{svc.desc}</div>
                </div>
              </div>
            ))}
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
