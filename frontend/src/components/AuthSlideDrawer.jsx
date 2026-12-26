import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { LOGIN_ROLE_OPTIONS, ROLE_DASHBOARD_ROUTES, useAuth } from '../context/AuthContext';
import RoleFilterPicker from './RoleFilterPicker';
import { NER_STATES, OTHER_INDIAN_STATES, UNION_TERRITORIES, OTHER_COUNTRY_OPTION } from '../config/regions';

export default function AuthSlideDrawer() {
  const { authDrawer, openAuthDrawer, closeAuthDrawer, user, roleMeta, login, register, demoAccounts } = useAuth();
  const navigate = useNavigate();
  const mode = authDrawer?.mode || 'login';
  const open = Boolean(authDrawer?.open);

  const [email, setEmail] = useState('logistics@ner.gov.in');
  const [password, setPassword] = useState('ner123');
  const [loginRole, setLoginRole] = useState('logistics_manager');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [state, setState] = useState('Assam');
  const [customState, setCustomState] = useState('');
  const [regRole, setRegRole] = useState('citizen');
  const [customRole, setCustomRole] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError('');
  }, [mode, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') closeAuthDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, closeAuthDrawer]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const loggedInUser = await login(email, password, loginRole);
        closeAuthDrawer();
        navigate(ROLE_DASHBOARD_ROUTES[loggedInUser?.role] || '/');
      } else {
        const createdUser = await register({
          name,
          email,
          password,
          state: state === OTHER_COUNTRY_OPTION ? customState.trim() : state,
          role: regRole,
          customRole: regRole === 'other' ? customRole.trim() : '',
        });
        closeAuthDrawer();
        navigate(ROLE_DASHBOARD_ROUTES[createdUser?.role] || '/');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function quickLogin(acc) {
    setError('');
    setBusy(true);
    setLoginRole(acc.role);
    setEmail(acc.email);
    try {
      const loggedInUser = await login(acc.email, 'ner123', acc.role);
      closeAuthDrawer();
      navigate(ROLE_DASHBOARD_ROUTES[loggedInUser?.role] || '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`slide-auth-backdrop ${open ? 'open' : ''}`} onClick={closeAuthDrawer} aria-hidden={!open}>
      <div
        className={`slide-auth-panel ${open ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'login' ? 'Sign In' : 'Create Account'}
      >
        {/* Left Attractive Brand & Quick-Role Strip */}
        <div className="slide-auth-visual">
          <div className="slide-auth-orb orb-a" />
          <div className="slide-auth-orb orb-b" />

          <div className="slide-auth-visual-inner">
            <div className="flex items-center gap-2">
              <div className="brand-mark" style={{ width: 38, height: 38 }}>
                <MapIcon size={19} />
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>NER SmartLogistics</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>Accessibility Intelligence Platform</div>
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2, color: '#f8fafc', letterSpacing: '-0.02em' }}>
                {mode === 'login' ? 'Welcome Back to Command Center' : 'Join the 8-State Network'}
              </div>
              <p style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 8, lineHeight: 1.55 }}>
                Access AI route optimization, live fleet tracking, landslide risk indicators, and emergency logistics coordination.
              </p>
            </div>

            <div className="slide-mini-stats">
              <div><strong>8</strong><span>States</span></div>
              <div><strong>27</strong><span>GIS Hubs</span></div>
              <div><strong>35</strong><span>Corridors</span></div>
            </div>

            {demoAccounts.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div className="flex items-center gap-2" style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#5eead4', marginBottom: 8 }}>
                  <Sparkles size={12} /> 1-Click Role Demo Login
                </div>
                <div className="slide-role-pills">
                  {demoAccounts.map((acc, idx) => (
                    <button
                      key={acc.id || acc.email || idx}
                      type="button"
                      className="slide-role-pill"
                      disabled={busy}
                      onClick={() => quickLogin(acc)}
                      title={`${acc.name} (${acc.state})`}
                    >
                      <span className="legend-dot" style={{ background: acc.meta?.color || '#14b8a6' }} />
                      {acc.meta?.short || acc.role}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sleek Form Column */}
        <div className="slide-auth-form-col">
          <div className="flex justify-between items-center gap-2" style={{ marginBottom: 14 }}>
            <div className="tabs">
              <button
                type="button"
                className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => openAuthDrawer('login')}
              >
                <LogIn size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                Login
              </button>
              <button
                type="button"
                className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
                onClick={() => openAuthDrawer('register')}
              >
                <UserPlus size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                Create Account
              </button>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-icon btn-sm"
              onClick={closeAuthDrawer}
              title="Close (Esc)"
              aria-label="Close login panel"
            >
              <X size={16} />
            </button>
          </div>

          {user && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 11px',
                marginBottom: 12,
                borderRadius: 9,
                background: '#f0fdfa',
                border: '1px solid #99f6e4',
                fontSize: 12,
                color: '#115e59',
              }}
            >
              <span>Active: <strong>{user.name}</strong> ({roleMeta?.short || user.role})</span>
              <span className="badge badge-teal">Signed In</span>
            </div>
          )}

          {error && <div className="alert-banner" style={{ marginBottom: 10 }}>{error}</div>}

          <form key={mode} onSubmit={handleSubmit} className="grid auth-mode-switch" style={{ gap: 11 }}>
            {mode === 'register' && (
              <div className="grid grid-2" style={{ gap: 10 }}>
                <div className="field">
                  <label>Full Name</label>
                  <div className="input-icon-wrap">
                    <User size={14} className="input-left-icon" />
                    <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Devi" />
                  </div>
                </div>
                <div className="field">
                  <label>State</label>
                  <select className="select" value={state} onChange={(e) => setState(e.target.value)}>
                    <optgroup label="North Eastern States (8)">
                      {NER_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </optgroup>
                    <optgroup label="Other Indian States (21)">
                      {OTHER_INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </optgroup>
                    <optgroup label="Union Territories">
                      {UNION_TERRITORIES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </optgroup>
                    <optgroup label="International">
                      <option value={OTHER_COUNTRY_OPTION}>Other Country</option>
                    </optgroup>
                  </select>
                </div>
              </div>
            )}

            {mode === 'register' && state === OTHER_COUNTRY_OPTION && (
              <div className="field">
                <label>Specify Country</label>
                <input
                  className="input"
                  required
                  maxLength={60}
                  value={customState}
                  onChange={(e) => setCustomState(e.target.value)}
                  placeholder="e.g. Bhutan, Nepal, Bangladesh, Singapore, USA"
                />
              </div>
            )}

            {mode === 'login' && (
              <div className="field">
                <label>Select Role</label>
                <select
                  className="select"
                  required
                  value={loginRole}
                  onChange={(e) => setLoginRole(e.target.value)}
                  aria-label="Select your account role"
                >
                  {LOGIN_ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="field">
              <label>Email Address</label>
              <div className="input-icon-wrap">
                <Mail size={14} className="input-left-icon" />
                <input
                  className="input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@ner.gov.in"
                />
              </div>
            </div>

            <div className="grid" style={{ gap: 10 }}>
              <div className="field">
                <label>Password</label>
                <div className="input-icon-wrap">
                  <Lock size={14} className="input-left-icon" />
                  <input
                    className="input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    style={{ paddingRight: 36 }}
                  />
                  <button
                    type="button"
                    className="input-right-btn"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <RoleFilterPicker
                  value={regRole}
                  onChange={setRegRole}
                  customRole={customRole}
                  onCustomRoleChange={setCustomRole}
                  compact
                />
              )}
            </div>

            <button className="slide-submit-btn" type="submit" disabled={busy}>
              <ShieldCheck size={16} />
              {busy ? 'Authenticating…' : mode === 'login' ? 'Sign In to NER-LogiAI' : 'Create Free Account'}
              <ArrowRight size={15} />
            </button>
          </form>

          <div className="flex justify-between items-center text-xs muted" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
            <span>Demo password: <strong className="mono" style={{ color: '#0f172a' }}>ner123</strong></span>
            <Link
              to={mode === 'register' ? '/register' : '/login'}
              onClick={closeAuthDrawer}
              className="flex items-center gap-2"
              style={{ color: '#0f766e', fontWeight: 600 }}
            >
              Full page view <ExternalLink size={12} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
