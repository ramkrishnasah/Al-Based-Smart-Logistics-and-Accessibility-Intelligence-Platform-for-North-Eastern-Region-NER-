import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Layers,
  MapPin,
  Route,
  ShieldCheck,
  Siren,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react';
import { api } from '../services/api';
import useLiveRefresh from '../hooks/useLiveRefresh';
import PublicNavbar from '../components/PublicNavbar';
import AuthSlideDrawer from '../components/AuthSlideDrawer';
import AiChatbot from '../components/AiChatbot';
import SiteFooter from '../components/SiteFooter';
import '../styles/HomePage.css';
import '../styles/PublicPages.css';

const PILLARS = [
  {
    Icon: Route,
    title: 'Safer Mountain Routing',
    desc: 'We compare distance, travel time, road restrictions, and monsoon hazards so trucks avoid blocked passes before departing.',
    color: '#0f766e',
    bg: '#f0fdfa',
  },
  {
    Icon: Compass,
    title: 'Village & District Accessibility',
    desc: 'Every district gets a plain-language accessibility score combining road links, essential services, and nearby warehouse reach.',
    color: '#1d4ed8',
    bg: '#eff6ff',
  },
  {
    Icon: Siren,
    title: 'Monsoon Relief Coordination',
    desc: 'During landslides or valley floods, district desks locate the nearest stocked depot and dispatch medicines and rations faster.',
    color: '#be123c',
    bg: '#fff1f2',
  },
  {
    Icon: Warehouse,
    title: 'Balanced Regional Storage',
    desc: 'Track capacity, perishable inventory, and dispatch readiness across hubs from Guwahati to Gangtok and Aizawl.',
    color: '#7c3aed',
    bg: '#f5f3ff',
  },
  {
    Icon: Truck,
    title: 'Simple Tools for Drivers & Fleets',
    desc: 'Clear route handoffs, live GPS updates when permitted, breakdown reporting, and offline-ready trip confirmations.',
    color: '#0369a1',
    bg: '#f0f9ff',
  },
  {
    Icon: Users,
    title: 'Built for Every Stakeholder',
    desc: 'Separate workspaces for central and state admins, district officers, operators, drivers, analysts, and local citizens.',
    color: '#b45309',
    bg: '#fffbeb',
  },
];

const PHASES = [
  {
    phase: 'Stage 01',
    title: 'Unified Portal & RBAC',
    desc: 'Eight role-specific dashboards, MongoDB Atlas storage, and role-verified login across the network.',
    color: '#0f766e',
  },
  {
    phase: 'Stage 02',
    title: 'Live GIS & Road Watch',
    desc: 'Interactive 8-state map with corridor blockage alerts, detours, and district accessibility rankings.',
    color: '#1d4ed8',
  },
  {
    phase: 'Stage 03',
    title: 'Fleet, Stock & Citizen Desk',
    desc: 'End-to-end parcel tracking, warehouse stock monitoring, and multilingual citizen support tools.',
    color: '#7c3aed',
  },
  {
    phase: 'Stage 04 · 2027',
    title: 'Forecasts & Field Scale-Up',
    desc: 'Seasonal demand planning, bridge maintenance tracking, and offline mobile sync for remote districts.',
    color: '#b45309',
  },
];

const STATES_COVERED = [
  { name: 'Assam', note: 'Main rail-road gateway & Brahmaputra valley hubs' },
  { name: 'Arunachal Pradesh', note: 'High-altitude passes & border supply corridors' },
  { name: 'Meghalaya', note: 'NH-6 ridge links connecting Guwahati to Barak Valley' },
  { name: 'Nagaland', note: 'Hill district distribution & cold-chain access' },
  { name: 'Manipur', note: 'Valley freight staging & eastern corridor tracking' },
  { name: 'Mizoram', note: 'Southern hill routes & essential goods resilience' },
  { name: 'Tripura', note: 'Multi-modal warehousing & regional parcel flow' },
  { name: 'Sikkim', note: 'Landslide-aware mountain routing & relief staging' },
];

export default function AboutPage() {
  const [liveOverview, setLiveOverview] = useState(null);
  const load = useCallback(() => {
    api.getOverview().then(setLiveOverview).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);
  useLiveRefresh(load, 25000);
  const kpis = liveOverview?.kpis;
  const liveStates = liveOverview?.stateSummary || [];

  return (
    <div className="gov-page">
      <PublicNavbar />

      <section className="pub-hero is-about">
        <div className="gov-wrap pub-hero-inner">
          <div className="pub-eyebrow">
            <ShieldCheck size={13} /> About NER Logistics Network
          </div>
          <h1>Connecting India&apos;s Eight North Eastern States with Practical Logistics Intelligence</h1>
          <p>
            Transport in the North East runs through steep ridges, river valleys, and heavy monsoon belts.
            We built one calm, dependable workspace where planners, transporters, emergency teams, and citizens
            can share verified road status and move essential goods reliably.
          </p>
          <div className="pub-hero-actions">
            <Link to="/map" className="btn btn-primary" style={{ background: '#ffffff', color: '#0b2545', fontWeight: 800 }}>
              <MapPin size={15} /> Explore GIS Map
            </Link>
            <Link to="/contact" className="btn btn-outline" style={{ borderColor: 'rgba(255,255,255,0.5)', color: '#ffffff', background: 'rgba(255,255,255,0.08)' }}>
              Talk to Our Desk <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <div className="gov-wrap">
        <div className="pub-kpi-strip">
          <div className="pub-kpi-card">
            <strong>{kpis ? `${kpis.totalStates} States` : '—'}</strong>
            <span>Unified North Eastern corridor view</span>
          </div>
          <div className="pub-kpi-card">
            <strong>{kpis ? `${kpis.totalNodes} GIS Hubs` : '—'}</strong>
            <span>Connected towns, depots &amp; checkpoints</span>
          </div>
          <div className="pub-kpi-card">
            <strong>{kpis ? `${kpis.totalRoads} Corridors` : '—'}</strong>
            <span>Live highway segments tracked in Atlas</span>
          </div>
          <div className="pub-kpi-card">
            <strong>{kpis ? `${kpis.totalWarehouses} Depots` : '—'}</strong>
            <span>Active storage hubs ready for dispatch</span>
          </div>
        </div>
      </div>

      <section className="pub-section">
        <div className="gov-wrap">
          <div className="pub-section-head">
            <h2>What This Platform Solves</h2>
            <p>
              Instead of scattering road updates across spreadsheets and chat groups, every team reads from the same verified map and shipment ledger.
            </p>
          </div>

          <div className="pub-grid-3">
            {PILLARS.map((item) => {
              const Icon = item.Icon;
              return (
                <div key={item.title} className="pub-info-card">
                  <div className="pub-ico-badge" style={{ background: item.bg, color: item.color }}>
                    <Icon size={21} />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pub-section is-alt">
        <div className="gov-wrap">
          <div className="pub-section-head">
            <h2>Across All Eight States</h2>
            <p>Local road conditions differ sharply between valley highways and mountain passes. Each state has dedicated monitoring.</p>
          </div>

          <div className="pub-grid-4">
            {STATES_COVERED.map((st) => {
              const live = liveStates.find((x) => x.state === st.name);
              return (
                <div key={st.name} className="pub-info-card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7, marginBottom: 6 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={15} color="#0f766e" />
                      <strong style={{ fontSize: 14.5, color: '#0f172a' }}>{st.name}</strong>
                    </span>
                    {live && (
                      <span className="badge badge-green" style={{ fontSize: 10 }}>
                        {live.avgAccessibility}%
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: 12.6 }}>{st.note}</p>
                  {live && (
                    <div style={{ marginTop: 8, fontSize: 11.2, fontWeight: 700, color: '#475569' }}>
                      {live.locations} hubs · {live.shipments} shipments · {live.blockedRoads} blocked
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="gov-wrap">
          <div className="pub-section-head">
            <h2>Rollout Milestones</h2>
            <p>Step-by-step rollout focused on operational clarity first, then deeper regional forecasting.</p>
          </div>

          <div className="pub-timeline">
            {PHASES.map((p) => (
              <div key={p.phase} className="pub-phase-card" style={{ borderTopColor: p.color }}>
                <div className="pub-phase-tag" style={{ color: p.color }}>{p.phase}</div>
                <h4>{p.title}</h4>
                <p>{p.desc}</p>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 28, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/architecture" className="btn btn-outline">
              <Layers size={14} /> View Architecture
            </Link>
            <Link to="/rbac" className="btn btn-outline">
              <ShieldCheck size={14} /> Roles &amp; Permissions
            </Link>
            <Link to="/career" className="btn btn-primary" style={{ background: '#0f766e' }}>
              Join Our Team <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
      <AuthSlideDrawer />
      <AiChatbot />
    </div>
  );
}
