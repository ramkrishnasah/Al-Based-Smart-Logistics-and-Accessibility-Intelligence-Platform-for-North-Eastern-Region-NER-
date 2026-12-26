import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Globe2,
  HeartHandshake,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import useLiveRefresh from '../hooks/useLiveRefresh';
import PublicNavbar from '../components/PublicNavbar';
import AuthSlideDrawer from '../components/AuthSlideDrawer';
import AiChatbot from '../components/AiChatbot';
import SiteFooter from '../components/SiteFooter';
import '../styles/HomePage.css';
import '../styles/PublicPages.css';

const PERKS = [
  { Icon: Globe2, title: 'Regional + Remote Flexibility', desc: 'Work from Guwahati, Shillong, Gangtok, Imphal, Aizawl, or remote for engineering roles.', color: '#1d4ed8', bg: '#eff6ff' },
  { Icon: Wallet, title: 'Competitive Pay & Allowances', desc: 'Transparent salary bands, field travel allowance, and learning stipend for certifications.', color: '#0f766e', bg: '#f0fdfa' },
  { Icon: HeartHandshake, title: 'Work That Reaches Real Towns', desc: 'Every route fix helps medicines, food grains, and school supplies reach hill communities faster.', color: '#7c3aed', bg: '#f5f3ff' },
  { Icon: ShieldCheck, title: 'Health & Team Support', desc: 'Comprehensive medical cover for employees and families plus monsoon field safety gear.', color: '#b45309', bg: '#fffbeb' },
];

export default function CareerPage() {
  const [roles, setRoles] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [dept, setDept] = useState('All');
  const [query, setQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState(null);
  const [appForm, setAppForm] = useState({
    name: '',
    email: '',
    phone: '',
    state: 'Assam',
    experience: '2-4 years',
    portfolioUrl: '',
    coverNote: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  const loadRoles = useCallback(() => {
    api.getCareerRoles()
      .then((res) => setRoles(res.roles || []))
      .catch(() => {})
      .finally(() => setLoadingRoles(false));
  }, []);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  useLiveRefresh(loadRoles, 30000);

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(roles.map((r) => r.department)))],
    [roles]
  );

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roles.filter((role) => {
      const okDept = dept === 'All' || role.department === dept;
      const okQ =
        !q ||
        role.title.toLowerCase().includes(q) ||
        role.location.toLowerCase().includes(q) ||
        (role.skills || []).some((s) => s.toLowerCase().includes(q));
      return okDept && okQ;
    });
  }, [roles, dept, query]);

  function openApplyModal(role) {
    setSelectedRole(role);
    setSubmitted(null);
    setError('');
  }

  async function handleApply(e) {
    e.preventDefault();
    if (!selectedRole) return;
    setError('');
    setBusy(true);
    try {
      const res = await api.applyCareer({
        roleId: selectedRole.id,
        roleTitle: selectedRole.title,
        ...appForm,
      });
      setSubmitted(res.application || { id: 'APP-OK', roleTitle: selectedRole.title });
      setAppForm({
        name: '',
        email: '',
        phone: '',
        state: 'Assam',
        experience: '2-4 years',
        portfolioUrl: '',
        coverNote: '',
      });
    } catch (err) {
      setError(err.message || 'Could not submit application right now.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gov-page">
      <PublicNavbar />

      <section className="pub-hero is-career">
        <div className="gov-wrap pub-hero-inner">
          <div className="pub-eyebrow">
            <Briefcase size={13} /> We&apos;re Hiring Across North East India
          </div>
          <h1>Build Reliable Logistics &amp; Road Intelligence for the North East</h1>
          <p>
            Join GIS engineers, platform developers, emergency planners, and regional coordinators working on real terrain challenges across eight states.
          </p>
          <div className="pub-hero-actions">
            <a href="#open-positions" className="btn btn-primary" style={{ background: '#fde047', color: '#1e1b4b', fontWeight: 800 }}>
              View {roles.length} Open Roles <ArrowRight size={14} />
            </a>
            <Link to="/about" className="btn btn-outline" style={{ borderColor: 'rgba(255,255,255,0.48)', color: '#ffffff', background: 'rgba(255,255,255,0.08)' }}>
              About Our Mission
            </Link>
          </div>
        </div>
      </section>

      <div className="gov-wrap">
        <div className="pub-kpi-strip">
          <div className="pub-kpi-card">
            <strong>{loadingRoles ? '—' : `${roles.length} Roles`}</strong>
            <span>Currently open across {Math.max(1, departments.length - 1)} teams</span>
          </div>
          <div className="pub-kpi-card">
            <strong>5 Hubs</strong>
            <span>Guwahati, Shillong, Gangtok, Imphal, Aizawl</span>
          </div>
          <div className="pub-kpi-card">
            <strong>Hybrid / Remote</strong>
            <span>Flexible setups where field work permits</span>
          </div>
          <div className="pub-kpi-card">
            <strong>~2 Weeks</strong>
            <span>Typical hiring review timeline</span>
          </div>
        </div>
      </div>

      <section id="open-positions" className="pub-section">
        <div className="gov-wrap">
          <div className="pub-section-head">
            <h2>Open Positions</h2>
            <p>Filter by team or search by city and skill, then apply directly online.</p>
          </div>

          <div className="pub-role-filters">
            {departments.map((d) => (
              <button
                key={d}
                type="button"
                className={`pub-filter-pill ${dept === d ? 'is-active' : ''}`}
                onClick={() => setDept(d)}
              >
                {d}
              </button>
            ))}
            <div style={{ marginLeft: 'auto', position: 'relative', minWidth: 220 }}>
              <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                className="input"
                style={{ paddingLeft: 32, height: 36, fontSize: 13 }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search skill or city..."
              />
            </div>
          </div>

          {loadingRoles && roles.length === 0 ? (
            <div className="pub-info-card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ fontSize: 14.5 }}>Loading live open positions from MongoDB Atlas…</p>
            </div>
          ) : filteredRoles.length === 0 ? (
            <div className="pub-info-card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ fontSize: 14.5 }}>No matching positions right now. Try clearing your filter or send a general profile via the Contact page.</p>
            </div>
          ) : (
            <div className="pub-grid-2">
              {filteredRoles.map((role) => (
                <div key={role.id} className="pub-job-card">
                  <div className="pub-job-top">
                    <div>
                      <div className="pub-job-dept">{role.department} · {role.id}</div>
                      <h3 className="pub-job-title">{role.title}</h3>
                    </div>
                    <span className="badge badge-blue" style={{ flexShrink: 0 }}>{role.workMode}</span>
                  </div>

                  <p style={{ margin: 0, fontSize: 13.3, lineHeight: 1.55, color: '#475569' }}>{role.summary}</p>

                  <div className="pub-job-meta">
                    <span><MapPin size={13} /> {role.location}</span>
                    <span><Clock size={13} /> {role.experience}</span>
                    <span><Briefcase size={13} /> {role.type}</span>
                    <span style={{ color: '#0f766e', fontWeight: 700 }}>{role.salary}</span>
                  </div>

                  <div className="pub-job-skills">
                    {role.skills.map((s) => (
                      <span key={s} className="pub-skill-chip">{s}</span>
                    ))}
                  </div>

                  <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ background: '#4c1d95' }}
                      onClick={() => openApplyModal(role)}
                    >
                      Apply for this Role <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="pub-section is-alt">
        <div className="gov-wrap">
          <div className="pub-section-head">
            <h2>Why Work With Us</h2>
            <p>A grounded engineering and operations team focused on real reliability.</p>
          </div>
          <div className="pub-grid-4">
            {PERKS.map((perk) => {
              const Icon = perk.Icon;
              return (
                <div key={perk.title} className="pub-info-card">
                  <div className="pub-ico-badge" style={{ background: perk.bg, color: perk.color }}>
                    <Icon size={20} />
                  </div>
                  <h3>{perk.title}</h3>
                  <p>{perk.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Apply Modal */}
      {selectedRole && (
        <div className="modal-backdrop" style={{ zIndex: 140 }} onClick={() => setSelectedRole(null)}>
          <div className="modal-box" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header" style={{ background: 'linear-gradient(135deg, #4c1d95 0%, #1d4ed8 100%)', color: '#ffffff', borderBottom: 'none' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.85 }}>{selectedRole.id} · {selectedRole.location}</div>
                <strong style={{ fontSize: 15.5 }}>{selectedRole.title}</strong>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: '#ffffff' }}
                onClick={() => setSelectedRole(null)}
                aria-label="Close apply modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="card-pad">
              {submitted ? (
                <div className="pub-success-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 16 }}>
                    <CheckCircle2 size={20} color="#16a34a" /> Application Submitted!
                  </div>
                  <div style={{ fontSize: 13.5 }}>
                    Application ID: <strong className="mono">{submitted.id}</strong> for <strong>{submitted.roleTitle}</strong>.
                  </div>
                  <div style={{ fontSize: 12.6, color: '#166534' }}>
                    We&apos;ve saved your application and our hiring desk will contact you after reviewing your profile.
                  </div>
                  <div>
                    <button type="button" className="btn btn-primary btn-sm" style={{ background: '#15803d', marginTop: 4 }} onClick={() => setSelectedRole(null)}>
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleApply} style={{ display: 'grid', gap: 11 }}>
                  <div className="pub-grid-2" style={{ gap: 10 }}>
                    <div className="pub-field">
                      <label htmlFor="a-name">Full Name *</label>
                      <input
                        id="a-name"
                        className="input"
                        required
                        value={appForm.name}
                        onChange={(e) => setAppForm({ ...appForm, name: e.target.value })}
                        placeholder="Your full name"
                      />
                    </div>
                    <div className="pub-field">
                      <label htmlFor="a-email">Email *</label>
                      <input
                        id="a-email"
                        type="email"
                        className="input"
                        required
                        value={appForm.email}
                        onChange={(e) => setAppForm({ ...appForm, email: e.target.value })}
                        placeholder="you@email.com"
                      />
                    </div>
                  </div>
                  <div className="pub-grid-2" style={{ gap: 10 }}>
                    <div className="pub-field">
                      <label htmlFor="a-phone">Phone</label>
                      <input
                        id="a-phone"
                        className="input"
                        value={appForm.phone}
                        onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })}
                        placeholder="+91 98XXX XXXXX"
                      />
                    </div>
                    <div className="pub-field">
                      <label htmlFor="a-exp">Experience</label>
                      <select
                        id="a-exp"
                        className="select"
                        value={appForm.experience}
                        onChange={(e) => setAppForm({ ...appForm, experience: e.target.value })}
                      >
                        <option value="0-1 years">0–1 years</option>
                        <option value="1-2 years">1–2 years</option>
                        <option value="2-4 years">2–4 years</option>
                        <option value="4-7 years">4–7 years</option>
                        <option value="7+ years">7+ years</option>
                      </select>
                    </div>
                  </div>
                  <div className="pub-grid-2" style={{ gap: 10 }}>
                    <div className="pub-field">
                      <label htmlFor="a-state">Current State</label>
                      <select
                        id="a-state"
                        className="select"
                        value={appForm.state}
                        onChange={(e) => setAppForm({ ...appForm, state: e.target.value })}
                      >
                        {['Assam', 'Arunachal Pradesh', 'Meghalaya', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Sikkim', 'Other'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div className="pub-field">
                      <label htmlFor="a-url">LinkedIn / Portfolio / Resume URL</label>
                      <input
                        id="a-url"
                        className="input"
                        value={appForm.portfolioUrl}
                        onChange={(e) => setAppForm({ ...appForm, portfolioUrl: e.target.value })}
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                  <div className="pub-field">
                    <label htmlFor="a-note">Short Note</label>
                    <textarea
                      id="a-note"
                      className="textarea"
                      rows={3}
                      value={appForm.coverNote}
                      onChange={(e) => setAppForm({ ...appForm, coverNote: e.target.value })}
                      placeholder="Tell us briefly about relevant work you've done..."
                    />
                  </div>
                  {error && <div className="alert-banner">{error}</div>}
                  <div className="flex justify-end gap-2" style={{ marginTop: 4 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedRole(null)}>Cancel</button>
                    <button type="submit" disabled={busy} className="btn btn-primary btn-sm" style={{ background: '#4c1d95' }}>
                      <Send size={13} /> {busy ? 'Submitting…' : 'Submit Application'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      <SiteFooter />
      <AuthSlideDrawer />
      <AiChatbot />
    </div>
  );
}
