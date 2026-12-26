import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, Eye, EyeOff, Lock, LogIn, Mail, Map as MapIcon, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { LOGIN_ROLE_OPTIONS, ROLE_DASHBOARD_ROUTES, useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import RoleFilterPicker from '../components/RoleFilterPicker';
import { NER_STATES, OTHER_INDIAN_STATES, UNION_TERRITORIES, OTHER_COUNTRY_OPTION } from '../config/regions';

export default function LoginPage({ initialMode = 'login' }) {
  const { user, roleMeta, login, register, demoAccounts } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    api
      .getOverview(1)
      .then((d) => setNotifications(d.notifications || []))
      .catch(() => {});
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markAllRead() {
    if (user) {
      await api.readAllNotifications().catch(() => {});
    }
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
  }

  function switchMode(nextMode) {
    setError('');
    setMode(nextMode);
    navigate(nextMode === 'register' ? '/register' : '/login', { replace: true });
  }
  const [email, setEmail] = useState('logistics@ner.gov.in');
  const [password, setPassword] = useState('ner123');
  const [loginRole, setLoginRole] = useState('logistics_manager');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [name, setName] = useState('');
  const [state, setState] = useState('Assam');
  const [customState, setCustomState] = useState('');
  const [regRole, setRegRole] = useState('citizen');
  const [customRole, setCustomRole] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const loggedInUser = await login(email, password, loginRole);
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
      navigate(ROLE_DASHBOARD_ROUTES[loggedInUser?.role] || '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#070d19' }}>
      <header
        style={{
          height: 62,
          padding: '0 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(11, 18, 32, 0.9)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <Link to="/" className="flex items-center gap-2" style={{ color: '#f8fafc' }}>
          <div className="brand-mark" style={{ width: 32, height: 32 }}>
            <MapIcon size={17} />
          </div>
          <span style={{ fontSize: 15.5, fontWeight: 800, letterSpacing: '-0.02em' }}>NER SmartLogistics</span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link to="/" className="btn btn-ghost btn-sm" style={{ color: '#cbd5e1' }}>
            Home
          </Link>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-outline'}`}
            style={mode === 'login' ? undefined : { background: 'transparent', color: '#e2e8f0', borderColor: 'rgba(255,255,255,0.22)' }}
            onClick={() => switchMode('login')}
          >
            <LogIn size={14} /> Login
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-outline'}`}
            style={mode === 'register' ? undefined : { background: 'transparent', color: '#e2e8f0', borderColor: 'rgba(255,255,255,0.22)' }}
            onClick={() => switchMode('register')}
          >
            <UserPlus size={14} /> Create Account
          </button>
          <button
            type="button"
            className="btn btn-outline btn-icon btn-sm"
            style={{
              position: 'relative',
              background: 'transparent',
              color: '#e2e8f0',
              borderColor: 'rgba(255,255,255,0.22)',
              width: 34,
              height: 32,
            }}
            onClick={() => setNotifOpen((o) => !o)}
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell size={15} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -5,
                  right: -5,
                  width: 17,
                  height: 17,
                  borderRadius: '50%',
                  background: '#dc2626',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 800,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>
        </nav>

        {notifOpen && (
          <div className="popover" style={{ top: 56, right: 28, color: '#0f172a' }}>
            <div className="card-header" style={{ padding: '11px 14px' }}>
              <strong style={{ fontSize: 13 }}>Alerts & Notifications</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
            </div>
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div className="card-pad muted text-sm">No notifications.</div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: '10px 14px',
                      borderBottom: '1px solid #f1f5f9',
                      background: n.read ? '#fff' : '#f0f9ff',
                    }}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <strong style={{ fontSize: 12.5 }}>{n.title}</strong>
                      <span className={`badge ${n.type === 'danger' ? 'badge-red' : n.type === 'warning' ? 'badge-amber' : 'badge-blue'}`}>
                        {n.type}
                      </span>
                    </div>
                    <div className="muted text-xs" style={{ marginTop: 3 }}>{n.message}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </header>

      <div className="login-page" style={{ flex: 1, minHeight: 'auto' }}>
      <div className="login-hero">
        <div className="flex items-center gap-3">
          <div className="brand-mark" style={{ width: 44, height: 44 }}>
            <MapIcon size={24} />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>NER SmartLogistics</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>Accessibility Intelligence Platform · AI + GIS + MERN</div>
          </div>
        </div>

        <h1>
          AI-Based Smart Logistics &<br />
          <span style={{ color: '#5eead4' }}>Accessibility Intelligence</span><br />
          for North Eastern Region
        </h1>
        <p>
          Unified command platform integrating A*/Dijkstra risk-aware routing, real-time GPS fleet telemetry,
          landslide & flood risk indicators, regional accessibility scoring, smart warehouse inventory, and
          emergency rescue coordination across all eight North Eastern states.
        </p>

        <div className="hero-stats">
          <div className="hero-stat">
            <strong>8</strong>
            <span>NER States</span>
          </div>
          <div className="hero-stat">
            <strong>10</strong>
            <span>System Actors</span>
          </div>
          <div className="hero-stat">
            <strong>67</strong>
            <span>Use Cases</span>
          </div>
          <div className="hero-stat">
            <strong>27</strong>
            <span>GIS Hubs</span>
          </div>
          <div className="hero-stat">
            <strong>35</strong>
            <span>Highway Corridors</span>
          </div>
        </div>
      </div>

      <div key={mode} className="login-card auth-form-reveal">
        <div className="flex justify-between items-center" style={{ marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800 }}>
              {mode === 'login' ? 'Access Platform' : 'Create Account'}
            </h2>
            <p className="muted text-xs">
              {mode === 'login' ? 'Sign in with credentials or pick a 1-click role below' : 'Filter and select your role to register'}
            </p>
          </div>
          <div className="tabs">
            <button className={`tab-btn ${mode === 'login' ? 'active' : ''}`} onClick={() => switchMode('login')}>Login</button>
            <button className={`tab-btn ${mode === 'register' ? 'active' : ''}`} onClick={() => switchMode('register')}>Create Account</button>
          </div>
        </div>

        {user && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '9px 12px',
              marginBottom: 12,
              borderRadius: 10,
              background: '#f0fdfa',
              border: '1px solid #99f6e4',
              fontSize: 12.5,
            }}
          >
            <span>
              Signed in as <strong>{user.name}</strong> ({roleMeta?.short || user.role})
            </span>
            <Link to="/" className="btn btn-primary btn-sm" style={{ padding: '4px 10px' }}>
              Dashboard <ArrowRight size={13} />
            </Link>
          </div>
        )}

        {error && <div className="alert-banner" style={{ marginBottom: 12 }}>{error}</div>}

        <form key={mode} onSubmit={handleSubmit} className="grid auth-mode-switch" style={{ gap: 11 }}>
          {mode === 'register' && (
            <div className="grid grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label>Full Name</label>
                <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Devi" />
              </div>
              <div className="field">
                <label>State</label>
                <select className="select" value={state} onChange={(e) => setState(e.target.value)}>
                  <optgroup label="North Eastern States (8)">
                    {NER_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Other Indian States (21)">
                    {OTHER_INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Union Territories">
                    {UNION_TERRITORIES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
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
            <div style={{ position: 'relative' }}>
              <Mail size={15} color="#64748b" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              <input
                className="input"
                type="email"
                required
                placeholder="name@ner.gov.in"
                style={{ paddingLeft: 34 }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div className="grid" style={{ gap: 10 }}>
            <div className="field">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} color="#64748b" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter password"
                  style={{ paddingLeft: 34, paddingRight: 38 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    color: '#64748b',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'grid',
                    placeItems: 'center',
                  }}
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
              />
            )}
          </div>
          {mode === 'login' && (
            <div className="flex justify-between items-center text-xs" style={{ marginTop: 1 }}>
              <label className="flex items-center gap-2" style={{ color: '#475569', cursor: 'pointer' }}>
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                Remember my session
              </label>
              <Link
                to="/forgot-password"
                style={{ color: '#0f766e', fontWeight: 600 }}
              >
                Forgot password?
              </Link>
            </div>
          )}
          {showHelp && mode === 'login' && (
            <div style={{ padding: '8px 11px', borderRadius: 8, background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: 12, color: '#0c4a6e' }}>
              All demo accounts use password <strong className="mono">ner123</strong>. Or click any role button below for instant sign-in.
            </div>
          )}
          <button className="btn btn-primary" type="submit" disabled={busy} style={{ padding: '10px 14px', marginTop: 4 }}>
            <ShieldCheck size={16} />
            {busy ? 'Authenticating…' : mode === 'login' ? 'Sign In to Command Center' : 'Register & Enter'}
          </button>
        </form>

        {mode === 'login' && demoAccounts.length > 0 && (
          <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
            <div className="flex items-center gap-2 text-xs muted" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <Sparkles size={13} color="#0f766e" />
              1-Click Role Demo Login (password: <span className="mono">ner123</span>)
            </div>
            <div className="role-grid">
              {demoAccounts.map((acc) => (
                <button key={acc.id} className="role-btn" disabled={busy} onClick={() => quickLogin(acc)}>
                  <div className="role-btn-title">
                    <span className="legend-dot" style={{ background: acc.meta?.color || '#0f766e' }} />
                    {acc.meta?.short || acc.role}
                  </div>
                  <div className="role-btn-sub">{acc.name} · {acc.state}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
