import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  GitBranch,
  Globe,
  Lock,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { apiUrl } from '../services/api';

const STACK = [
  { comp: 'Frontend', tech: 'Vercel / AWS S3 + CloudFront', tier: 'Edge CDN', color: '#0284c7', desc: 'Global HTTPS SPA hosting with Brotli compression' },
  { comp: 'Node.js Backend', tech: 'AWS EC2 / ECS / Render', tier: 'API Compute', color: '#0f766e', desc: 'Auto-scaled REST API serving RBAC & live telemetry' },
  { comp: 'MongoDB', tech: 'MongoDB Atlas', tier: 'Document DB', color: '#16a34a', desc: 'Managed replica set with automated daily snapshots' },
  { comp: 'Spatial Database', tech: 'PostgreSQL + PostGIS', tier: 'GIS DB', color: '#4f46e5', desc: 'Road graph topology, state/district polygons & buffers' },
  { comp: 'AI Service', tech: 'Python FastAPI (Isolated)', tier: 'ML Microservice', color: '#ea580c', desc: 'XGBoost ETA, landslide/flood risk & demand forecasting' },
  { comp: 'File Storage', tech: 'AWS S3', tier: 'Object Store', color: '#d97706', desc: 'POD photos, road damage evidence & PDF reports' },
  { comp: 'Maps', tech: 'OpenStreetMap Tiles', tier: 'Basemap', color: '#059669', desc: 'Leaflet/MapLibre GL layers + GeoJSON overlays' },
  { comp: 'Reverse Proxy', tech: 'Nginx', tier: 'Gateway', color: '#475569', desc: 'TLS termination, rate-limiting & /api routing' },
  { comp: 'Containerization', tech: 'Docker', tier: 'Packaging', color: '#0ea5e9', desc: 'Reproducible images for dev, staging & prod' },
  { comp: 'CI/CD', tech: 'GitHub Actions', tier: 'Automation', color: '#7c3aed', desc: 'Lint, test, Docker build & zero-downtime deploy' },
  { comp: 'Monitoring', tech: 'Prometheus + Grafana', tier: 'Observability', color: '#dc2626', desc: 'Latency, CPU/RAM, uptime & SLA alert dashboards' },
  { comp: 'Error Tracking', tech: 'Sentry', tier: 'Diagnostics', color: '#db2777', desc: 'Real-time stack traces, release tags & regressions' },
];

const ENVS = {
  development: {
    label: 'Development',
    url: 'http://localhost:5174',
    api: 'http://localhost:5001/api/health',
    db: 'Local store.json (Instant Seed)',
    ssl: 'HTTP Local',
    replicas: '1 instance',
    backup: 'Manual / Reset Demo',
    color: '#0284c7',
  },
  staging: {
    label: 'Staging',
    url: 'https://staging.ner-smartlogistics.in',
    api: 'https://api-staging.ner-smartlogistics.in/api/health',
    db: 'MongoDB Atlas M0 + PostGIS Staging',
    ssl: 'HTTPS (Let’s Encrypt)',
    replicas: '2 ECS tasks',
    backup: 'Daily snapshot (7d)',
    color: '#d97706',
  },
  production: {
    label: 'Production',
    url: 'https://ner-smartlogistics.in',
    api: 'https://api.ner-smartlogistics.in/api/health',
    db: 'Atlas M10 Replica + Multi-AZ PostGIS',
    ssl: 'HTTPS TLS 1.3 + CloudFront WAF',
    replicas: '3–6 Auto-Scaled ECS tasks',
    backup: 'Hourly PITR + Cross-Region DR',
    color: '#16a34a',
  },
};

const PIPELINE_STAGES = [
  { id: 'push', label: '1. Git Push', detail: 'PR merged to main branch on GitHub' },
  { id: 'test', label: '2. Automated Tests', detail: 'Unit tests, route engine checks & ESLint' },
  { id: 'build', label: '3. Docker Build', detail: 'Build React dist + Node API + FastAPI images' },
  { id: 'stage', label: '4. Staging Deploy', detail: 'Smoke test staging endpoints & PostGIS migrations' },
  { id: 'prod', label: '5. Prod Rollout', detail: 'Zero-downtime blue/green swap behind Nginx' },
  { id: 'health', label: '6. Health Probe', detail: 'Verify /api/health 200 OK & Sentry release tag' },
];

const CHECKLIST = [
  'Dev, staging and production environments separated',
  'Environment-based .env configuration (secrets outside Git)',
  'Automated database backups & point-in-time recovery',
  'Real-time API monitoring (Prometheus + Grafana)',
  'Structured error logging & Sentry alerting',
  'Automated /api/health readiness & liveness probes',
  'Disaster recovery runbook for cross-region failover',
  'Automated CI test suite running before every deploy',
  'HTTPS TLS 1.3 & custom domain configured',
];

const STARTER_FILES = {
  'docker-compose.yml': `version: "3.9"
services:
  backend:
    build: ./backend
    ports: ["5001:5001"]
    env_file: ./backend/.env
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5001/api/health"]
      interval: 30s
  frontend:
    build: ./frontend
    ports: ["80:80"]
    depends_on: [backend]
  postgis:
    image: postgis/postgis:16-3.4
    environment:
      POSTGRES_DB: ner_gis
      POSTGRES_PASSWORD: change_me
`,
  'nginx.conf': `server {
  listen 443 ssl http2;
  server_name ner-smartlogistics.in;

  location / {
    root /usr/share/nginx/html;
    try_files $uri /index.html;
  }

  location /api/ {
    proxy_pass http://backend:5001/api/;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto https;
  }
}
`,
  'github-actions-deploy.yml': `name: Deploy NER SmartLogistics
on:
  push:
    branches: [main]
jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm --prefix frontend ci && npm --prefix frontend run build
      - run: echo "Build Docker images, run health probe & roll out to ECS/Render"
`,
};

export default function DeploymentPage() {
  const [env, setEnv] = useState('production');
  const [health, setHealth] = useState({ status: 'checking', latencyMs: null, timestamp: '' });
  const [pipelineIdx, setPipelineIdx] = useState(-1);
  const [pipelineRunning, setPipelineRunning] = useState(false);
  const [checked, setChecked] = useState(() => CHECKLIST.map(() => true));
  const [activeFile, setActiveFile] = useState('docker-compose.yml');

  async function probeHealth() {
    setHealth((h) => ({ ...h, status: 'checking' }));
    const t0 = performance.now();
    try {
      const res = await fetch(apiUrl('/health'));
      const data = await res.json();
      const ms = Math.round(performance.now() - t0);
      setHealth({ status: res.ok && data.status === 'ok' ? 'ok' : 'degraded', latencyMs: ms, timestamp: new Date().toLocaleTimeString() });
    } catch {
      setHealth({ status: 'offline', latencyMs: null, timestamp: new Date().toLocaleTimeString() });
    }
  }

  useEffect(() => {
    probeHealth();
  }, []);

  function runPipeline() {
    if (pipelineRunning) return;
    setPipelineRunning(true);
    setPipelineIdx(0);
    let step = 0;
    const iv = setInterval(() => {
      step += 1;
      if (step >= PIPELINE_STAGES.length) {
        clearInterval(iv);
        setPipelineRunning(false);
        setPipelineIdx(PIPELINE_STAGES.length);
        probeHealth();
      } else {
        setPipelineIdx(step);
      }
    }, 650);
  }

  function downloadSnippet(name) {
    const blob = new Blob([STARTER_FILES[name]], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  const curEnv = ENVS[env];
  const readyPct = Math.round((checked.filter(Boolean).length / CHECKLIST.length) * 100);

  return (
    <div className="grid" style={{ gap: 18 }}>
      {/* Hero Banner with Real-Time Health Probe */}
      <div
        className="card card-pad"
        style={{
          background: 'linear-gradient(125deg, #0b1426 0%, #103253 55%, #0f766e 100%)',
          color: '#f8fafc',
          border: 'none',
          padding: '22px 24px',
        }}
      >
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs" style={{ color: '#5eead4', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              <Cloud size={14} /> Section 19 · Production Deployment & Infrastructure
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 800, marginTop: 5 }}>
              Cloud Deployment Blueprint & Live Health Studio
            </h2>
            <p style={{ color: '#cbd5e1', fontSize: 13.5, marginTop: 4 }}>
              Compare Dev / Staging / Production topologies, probe your live backend /api/health, simulate a CI/CD rollout, and download starter Docker/Nginx/Actions configs.
            </p>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.10)',
              border: '1px solid rgba(255,255,255,0.20)',
              borderRadius: 14,
              padding: '12px 16px',
              minWidth: 230,
            }}
          >
            <div className="flex justify-between items-center gap-2">
              <span className="text-xs" style={{ color: '#bae6fd', fontWeight: 700 }}>LIVE API PROBE</span>
              <span className={`badge ${health.status === 'ok' ? 'badge-green' : health.status === 'checking' ? 'badge-amber' : 'badge-red'}`}>
                {health.status.toUpperCase()}
              </span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
              {health.latencyMs != null ? `${health.latencyMs} ms` : '—'}
            </div>
            <div className="flex justify-between items-center text-xs" style={{ color: '#cbd5e1', marginTop: 4 }}>
              <span>{health.timestamp || 'Probing…'}</span>
              <button
                type="button"
                onClick={probeHealth}
                style={{ border: 'none', background: 'rgba(255,255,255,0.16)', color: '#fff', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}
              >
                <RefreshCw size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} /> Ping
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Environment Switcher */}
      <div className="card card-pad">
        <div className="flex justify-between items-center flex-wrap gap-3" style={{ marginBottom: 14 }}>
          <div className="card-title"><Globe size={16} color="#0284c7" /> Environment Topology Switcher</div>
          <div className="tabs">
            {Object.entries(ENVS).map(([k, v]) => (
              <button key={k} className={`tab-btn ${env === k ? 'active' : ''}`} onClick={() => setEnv(k)}>
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-3" style={{ gap: 12 }}>
          <div style={{ padding: 12, borderRadius: 11, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="text-xs muted">Frontend Domain</div>
            <strong className="mono text-xs">{curEnv.url}</strong>
          </div>
          <div style={{ padding: 12, borderRadius: 11, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="text-xs muted">Backend Health Endpoint</div>
            <strong className="mono text-xs">{curEnv.api}</strong>
          </div>
          <div style={{ padding: 12, borderRadius: 11, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="text-xs muted">Database Tier</div>
            <strong className="text-xs">{curEnv.db}</strong>
          </div>
          <div style={{ padding: 12, borderRadius: 11, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="text-xs muted"><Lock size={11} /> Security / TLS</div>
            <strong className="text-xs">{curEnv.ssl}</strong>
          </div>
          <div style={{ padding: 12, borderRadius: 11, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="text-xs muted"><Server size={11} /> Compute Scaling</div>
            <strong className="text-xs">{curEnv.replicas}</strong>
          </div>
          <div style={{ padding: 12, borderRadius: 11, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="text-xs muted"><Database size={11} /> Backups / DR</div>
            <strong className="text-xs">{curEnv.backup}</strong>
          </div>
        </div>
      </div>

      {/* Interactive CI/CD Pipeline Simulator */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><GitBranch size={16} color="#7c3aed" /> Interactive CI/CD Pipeline Simulator (GitHub Actions)</div>
            <div className="card-sub">Run a live simulated rollout from git push to production /api/health probe</div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={runPipeline} disabled={pipelineRunning}>
            <Play size={13} /> {pipelineRunning ? 'Deploying…' : 'Run Deployment Pipeline'}
          </button>
        </div>
        <div className="card-pad grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          {PIPELINE_STAGES.map((s, idx) => {
            const done = pipelineIdx > idx;
            const active = pipelineIdx === idx && pipelineRunning;
            return (
              <div
                key={s.id}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  border: `1.5px solid ${done ? '#16a34a' : active ? '#7c3aed' : '#e2e8f0'}`,
                  background: done ? '#f0fdf4' : active ? '#f5f3ff' : '#ffffff',
                }}
              >
                <div className="flex justify-between items-center">
                  <strong style={{ fontSize: 12.5 }}>{s.label}</strong>
                  {done && <CheckCircle2 size={14} color="#16a34a" />}
                  {active && <Activity size={14} color="#7c3aed" />}
                </div>
                <div className="text-xs muted" style={{ marginTop: 4 }}>{s.detail}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 12-Component Production Infrastructure Matrix */}
      <div className="card">
        <div className="card-header"><div className="card-title"><Cloud size={16} color="#0f766e" /> 12-Component Production Stack</div></div>
        <div className="card-pad grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
          {STACK.map((item) => (
            <div key={item.comp} style={{ padding: 14, borderRadius: 12, border: '1px solid #e2e8f0', borderTop: `3px solid ${item.color}`, background: '#ffffff' }}>
              <div className="flex justify-between items-center">
                <strong style={{ fontSize: 14 }}>{item.comp}</strong>
                <span className="badge badge-slate">{item.tier}</span>
              </div>
              <div className="text-xs" style={{ fontWeight: 700, color: item.color, marginTop: 5 }}>{item.tech}</div>
              <div className="text-xs muted" style={{ marginTop: 4 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Readiness Checklist + Starter Config Downloads */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <div className="card-title"><ShieldCheck size={16} color="#16a34a" /> Production Readiness Checklist</div>
            <span className="badge badge-green">{readyPct}% Ready</span>
          </div>
          <div className="card-pad grid" style={{ gap: 8 }}>
            {CHECKLIST.map((item, i) => (
              <label key={item} className="flex items-center gap-2 text-sm" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checked[i]}
                  onChange={() => setChecked((arr) => arr.map((v, idx) => (idx === i ? !v : v)))}
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title"><Terminal size={16} color="#0f172a" /> Downloadable Starter Configs</div>
            <button className="btn btn-outline btn-sm" onClick={() => downloadSnippet(activeFile)}>
              <Download size={13} /> Download {activeFile}
            </button>
          </div>
          <div className="card-pad">
            <div className="tabs" style={{ marginBottom: 10 }}>
              {Object.keys(STARTER_FILES).map((fn) => (
                <button key={fn} className={`tab-btn ${activeFile === fn ? 'active' : ''}`} onClick={() => setActiveFile(fn)}>
                  {fn}
                </button>
              ))}
            </div>
            <pre
              className="mono"
              style={{
                background: '#0b1220',
                color: '#e2e8f0',
                padding: 14,
                borderRadius: 10,
                fontSize: 11.5,
                overflowX: 'auto',
                margin: 0,
                lineHeight: 1.5,
              }}
            >
              {STARTER_FILES[activeFile]}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
