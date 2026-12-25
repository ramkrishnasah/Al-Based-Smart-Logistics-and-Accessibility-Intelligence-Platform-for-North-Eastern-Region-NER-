import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

const PHASES = [
  {
    id: 'p1',
    num: 'Phase 1',
    title: 'Foundation',
    duration: '2 weeks',
    weeks: 2,
    color: '#4f46e5',
    bg: '#eef2ff',
    route: '/super-admin/dashboard',
    routeLabel: 'Open Super Admin',
    tasks: [
      { id: 'p1-1', text: 'MERN project setup (React + Vite + Express)', done: true },
      { id: 'p1-2', text: 'Authentication (Login, Register, Forgot Password)', done: true },
      { id: 'p1-3', text: 'Role-based permissions & dynamic sidebars', done: true },
      { id: 'p1-4', text: 'State and district management (8 states, 27 hubs)', done: true },
      { id: 'p1-5', text: 'Common dashboard layout & responsive UI', done: true },
      { id: 'p1-6', text: 'MongoDB Atlas / persistent database migration', done: false },
    ],
  },
  {
    id: 'p2',
    num: 'Phase 2',
    title: 'GIS & Accessibility',
    duration: '2–3 weeks',
    weeks: 3,
    color: '#0284c7',
    bg: '#e0f2fe',
    route: '/map',
    routeLabel: 'Open GIS Map',
    tasks: [
      { id: 'p2-1', text: 'NER interactive map (Night Radar / Atlas / Topo)', done: true },
      { id: 'p2-2', text: 'State and district boundaries', done: true },
      { id: 'p2-3', text: 'Road network layers (35 highway corridors)', done: true },
      { id: 'p2-4', text: 'Warehouse & essential facility locations', done: true },
      { id: 'p2-5', text: 'Weighted accessibility scoring model', done: true },
      { id: 'p2-6', text: 'Geographic & state-level filters', done: true },
    ],
  },
  {
    id: 'p3',
    num: 'Phase 3',
    title: 'Logistics Operations',
    duration: '2–3 weeks',
    weeks: 3,
    color: '#0f766e',
    bg: '#ccfbf1',
    route: '/logistics/shipments',
    routeLabel: 'Open Logistics',
    tasks: [
      { id: 'p3-1', text: 'Shipment management (create, ID, docs, POD)', done: true },
      { id: 'p3-2', text: 'Fleet management (register, fuel, service)', done: true },
      { id: 'p3-3', text: 'Driver dashboard with offline hill-zone queue', done: true },
      { id: 'p3-4', text: 'Warehouse inventory & capacity rings', done: true },
      { id: 'p3-5', text: 'Multi-mode route planning studio', done: true },
      { id: 'p3-6', text: 'Live GPS shipment tracking & tick simulator', done: true },
    ],
  },
  {
    id: 'p4',
    num: 'Phase 4',
    title: 'AI Intelligence',
    duration: '3–4 weeks',
    weeks: 4,
    color: '#ea580c',
    bg: '#ffedd5',
    route: '/analytics/dashboard',
    routeLabel: 'Open Analyst Studio',
    tasks: [
      { id: 'p4-1', text: 'Multi-factor route scoring (A* & Dijkstra)', done: true },
      { id: 'p4-2', text: 'Travel-time (ETA) prediction breakdown', done: true },
      { id: 'p4-3', text: '7-day logistics demand forecasting', done: true },
      { id: 'p4-4', text: 'Accessibility & What-If hub analysis', done: true },
      { id: 'p4-5', text: 'Infrastructure gap & suitability detection', done: true },
      { id: 'p4-6', text: 'Grounded AI Logistics Assistant chatbot', done: true },
    ],
  },
  {
    id: 'p5',
    num: 'Phase 5',
    title: 'Emergency & Gov Analytics',
    duration: '2 weeks',
    weeks: 2,
    color: '#dc2626',
    bg: '#fee2e2',
    route: '/central/dashboard',
    routeLabel: 'Open Gov Portals',
    tasks: [
      { id: 'p5-1', text: 'Emergency incident management & dispatch', done: true },
      { id: 'p5-2', text: 'Disaster detour logistics & supply priority', done: true },
      { id: 'p5-3', text: '12 Government & operational reports', done: true },
      { id: 'p5-4', text: '8-state and district comparison dashboards', done: true },
      { id: 'p5-5', text: 'Infrastructure projects & hub planning', done: true },
      { id: 'p5-6', text: 'Official transport advisory publisher', done: true },
    ],
  },
  {
    id: 'p6',
    num: 'Phase 6',
    title: 'Testing & Deployment',
    duration: '2 weeks',
    weeks: 2,
    color: '#7c3aed',
    bg: '#ede9fe',
    route: '/deployment',
    routeLabel: 'Open Deployment Studio',
    tasks: [
      { id: 'p6-1', text: 'Security testing & failed login monitoring', done: true },
      { id: 'p6-2', text: 'API & HTTP smoke testing across routes', done: true },
      { id: 'p6-3', text: 'Performance & load benchmarking', done: false },
      { id: 'p6-4', text: 'User acceptance testing (all 8 roles)', done: false },
      { id: 'p6-5', text: 'Cloud production deployment (Docker/ECS/Atlas)', done: false },
      { id: 'p6-6', text: 'Final project documentation & viva report', done: true },
    ],
  },
];

const STORAGE_KEY = 'ner_roadmap_checked_v1';

function buildInitialMap() {
  const map = {};
  PHASES.forEach((p) => p.tasks.forEach((t) => { map[t.id] = t.done; }));
  return map;
}

export default function RoadmapPage() {
  const [checked, setChecked] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return saved || buildInitialMap();
    } catch {
      return buildInitialMap();
    }
  });
  const [filter, setFilter] = useState('all'); // all | completed | active
  const [selectedPhaseId, setSelectedPhaseId] = useState('');

  function persist(next) {
    setChecked(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  }

  function toggleTask(taskId) {
    persist({ ...checked, [taskId]: !checked[taskId] });
  }

  function resetDefaults() {
    persist(buildInitialMap());
    setSelectedPhaseId('');
    setFilter('all');
  }

  const summary = useMemo(() => {
    const allTasks = PHASES.flatMap((p) => p.tasks);
    const doneCount = allTasks.filter((t) => checked[t.id]).length;
    const totalWeeks = PHASES.reduce((s, p) => s + p.weeks, 0);
    return {
      doneCount,
      totalTasks: allTasks.length,
      pct: Math.round((doneCount / allTasks.length) * 100),
      totalWeeks,
      completedPhases: PHASES.filter((p) => p.tasks.every((t) => checked[t.id])).length,
    };
  }, [checked]);

  const visiblePhases = PHASES.filter((p) => {
    if (selectedPhaseId && p.id !== selectedPhaseId) return false;
    const allDone = p.tasks.every((t) => checked[t.id]);
    if (filter === 'completed') return allDone;
    if (filter === 'active') return !allDone;
    return true;
  });

  return (
    <div className="grid" style={{ gap: 18 }}>
      {/* Hero Progress Banner */}
      <div
        className="card card-pad"
        style={{
          background: 'linear-gradient(125deg, #1e1b4b 0%, #0f766e 56%, #ea580c 100%)',
          color: '#ffffff',
          border: 'none',
          padding: '22px 24px',
        }}
      >
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div style={{ maxWidth: 680 }}>
            <div className="flex items-center gap-2 text-xs" style={{ color: '#a5f3fc', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              <Calendar size={14} /> 6-Phase Implementation Timeline (13–16 Weeks)
            </div>
            <h2 style={{ fontSize: 25, fontWeight: 800, marginTop: 5 }}>Interactive Development Roadmap</h2>
            <p style={{ color: '#e0e7ff', fontSize: 13.5, marginTop: 4 }}>
              Track every deliverable across Foundation, GIS, Logistics, AI, Emergency/Gov Analytics, and Production Deployment. Click any task checkbox to update live progress.
            </p>
          </div>
          <div className="flex gap-2">
            <div className="hero-stat" style={{ minWidth: 92, textAlign: 'center' }}>
              <strong>{summary.pct}%</strong>
              <span>Complete</span>
            </div>
            <div className="hero-stat" style={{ minWidth: 92, textAlign: 'center' }}>
              <strong>{summary.doneCount}/{summary.totalTasks}</strong>
              <span>Deliverables</span>
            </div>
            <div className="hero-stat" style={{ minWidth: 92, textAlign: 'center' }}>
              <strong>{summary.completedPhases}/6</strong>
              <span>Phases Done</span>
            </div>
          </div>
        </div>

        {/* Overall Progress Track */}
        <div style={{ height: 9, borderRadius: 999, background: 'rgba(255,255,255,0.22)', overflow: 'hidden', marginTop: 18 }}>
          <div style={{ width: `${summary.pct}%`, height: '100%', background: '#5eead4', transition: 'width 0.3s ease' }} />
        </div>
      </div>

      {/* Visual Proportional Gantt-Style Timeline Strip */}
      <div className="card card-pad">
        <div className="flex justify-between items-center flex-wrap gap-2" style={{ marginBottom: 10 }}>
          <strong style={{ fontSize: 14 }}>Visual Implementation Timeline (Click any phase to focus)</strong>
          {selectedPhaseId && (
            <button className="btn btn-outline btn-sm" onClick={() => setSelectedPhaseId('')}>Show All Phases</button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap', overflowX: 'auto' }}>
          {PHASES.map((p) => {
            const pDone = p.tasks.filter((t) => checked[t.id]).length;
            const pPct = Math.round((pDone / p.tasks.length) * 100);
            const active = selectedPhaseId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPhaseId((cur) => (cur === p.id ? '' : p.id))}
                style={{
                  flex: p.weeks,
                  minWidth: 118,
                  padding: '10px 11px',
                  borderRadius: 11,
                  border: `2px solid ${active ? p.color : 'transparent'}`,
                  background: p.bg,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div className="flex justify-between items-center text-xs" style={{ fontWeight: 800, color: p.color }}>
                  <span>{p.num}</span>
                  <span>{pPct}%</span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{p.title}</div>
                <div className="text-xs muted">{p.duration}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="tabs">
          <button className={`tab-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All Phases (6)</button>
          <button className={`tab-btn ${filter === 'completed' ? 'active' : ''}`} onClick={() => setFilter('completed')}>Completed ({summary.completedPhases})</button>
          <button className={`tab-btn ${filter === 'active' ? 'active' : ''}`} onClick={() => setFilter('active')}>In Progress ({6 - summary.completedPhases})</button>
        </div>
        <button className="btn btn-outline btn-sm" onClick={resetDefaults}>
          <RotateCcw size={13} /> Reset to Prototype Status
        </button>
      </div>

      {/* 6 Interactive Phase Cards */}
      <div className="grid grid-2" style={{ gap: 16 }}>
        {visiblePhases.map((p) => {
          const pDone = p.tasks.filter((t) => checked[t.id]).length;
          const pPct = Math.round((pDone / p.tasks.length) * 100);
          return (
            <div
              key={p.id}
              className="card"
              style={{
                borderTop: `4px solid ${p.color}`,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div className="card-header">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="badge" style={{ background: p.bg, color: p.color }}>{p.num}</span>
                    <span className="text-xs muted">{p.duration}</span>
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 800, marginTop: 5 }}>{p.title}</h3>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: 20, color: p.color }}>{pPct}%</strong>
                  <div className="text-xs muted">{pDone}/{p.tasks.length} done</div>
                </div>
              </div>

              <div className="card-pad" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="progress-track" style={{ marginBottom: 4 }}>
                  <div className="progress-fill" style={{ width: `${pPct}%`, background: p.color }} />
                </div>

                {p.tasks.map((t) => {
                  const isDone = Boolean(checked[t.id]);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTask(t.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: '8px 10px',
                        borderRadius: 9,
                        border: '1px solid #e2e8f0',
                        background: isDone ? '#f8fafc' : '#ffffff',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontSize: 13,
                        color: isDone ? '#475569' : '#0f172a',
                      }}
                    >
                      {isDone ? <CheckCircle2 size={16} color={p.color} style={{ flexShrink: 0 }} /> : <Circle size={16} color="#94a3b8" style={{ flexShrink: 0 }} />}
                      <span style={{ textDecoration: isDone ? 'line-through' : 'none' }}>{t.text}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ padding: '11px 18px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge ${pPct === 100 ? 'badge-green' : 'badge-amber'}`}>
                  {pPct === 100 ? 'Phase Complete' : 'In Progress'}
                </span>
                <Link to={p.route} className="btn btn-outline btn-sm">
                  <Sparkles size={12} /> {p.routeLabel} <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
