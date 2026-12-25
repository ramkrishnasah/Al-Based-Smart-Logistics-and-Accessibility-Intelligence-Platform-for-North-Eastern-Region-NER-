import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, LogIn, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RoleProtectedRoute({
  children,
  title = 'Authorized Sign In Required',
  subtitle = 'Sign in to access this regional portal',
  allowedRoles = ['admin'],
  accentColor = '#0f766e',
  badgeLabel = 'Restricted Portal',
  suggestedEmail = '',
}) {
  const { user, login, logout } = useAuth();
  const [email, setEmail] = useState(suggestedEmail);
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (user && allowedRoles.includes(user.role)) {
    return children;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const signedIn = await login(email.trim(), password);
      if (!allowedRoles.includes(signedIn?.role)) {
        setErr(`Access denied for role "${signedIn?.role}". Please sign in with an authorized account.`);
      }
    } catch (error) {
      setErr(error.message || 'Invalid credentials.');
    } finally {
      setBusy(false);
    }
  }

  if (user && !allowedRoles.includes(user.role)) {
    return (
      <div className="card card-pad" style={{ maxWidth: 520, margin: '40px auto', textAlign: 'center', padding: '34px 28px', borderTop: `4px solid ${accentColor}` }}>
        <div style={{ width: 54, height: 54, borderRadius: 16, background: '#fee2e2', color: '#dc2626', display: 'grid', placeItems: 'center', margin: '0 auto 14px' }}>
          <ShieldAlert size={28} />
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#18212f' }}>Access Restricted — {badgeLabel}</h2>
        <p className="muted text-sm" style={{ marginTop: 8, lineHeight: 1.55 }}>
          Signed in as <strong>{user.name}</strong> ({user.role.replace('_', ' ')}). This portal requires{' '}
          <strong>{allowedRoles.map((r) => r.replace('_', ' ')).join(' / ')}</strong> permissions.
        </p>
        <div className="flex justify-center gap-2 flex-wrap" style={{ marginTop: 20 }}>
          <Link to="/" className="btn btn-primary">
            Back to Home <ArrowRight size={15} />
          </Link>
          <button type="button" className="btn btn-outline" onClick={logout}>
            Switch Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ maxWidth: 460, margin: '34px auto', overflow: 'hidden', borderTop: `4px solid ${accentColor}` }}>
      <div style={{ padding: '20px 26px', background: `linear-gradient(125deg, #111927 0%, ${accentColor} 100%)`, color: '#ffffff' }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#e0f2fe', marginBottom: 6 }}>
          {badgeLabel}
        </div>
        <div className="flex items-center gap-3">
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(255,255,255,0.16)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <Lock size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.2 }}>{title}</h2>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.84)', marginTop: 2 }}>{subtitle}</div>
          </div>
        </div>
      </div>

      <div className="card-pad" style={{ padding: '24px 26px' }}>
        <form onSubmit={handleSubmit} className="grid" style={{ gap: 12 }}>
          <div className="field">
            <label>Official Email</label>
            <input
              className="input"
              type="email"
              required
              autoComplete="username"
              placeholder={suggestedEmail || 'officer@ner.gov.in'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ width: '100%', paddingRight: 36 }}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', color: '#64748b', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {err && <div className="alert-banner text-xs">{err}</div>}

          <button
            className="btn"
            type="submit"
            disabled={busy}
            style={{ width: '100%', padding: '10px 16px', background: accentColor, color: '#ffffff', fontWeight: 700, border: 'none' }}
          >
            <LogIn size={15} />
            {busy ? 'Verifying Credentials…' : `Sign In — ${badgeLabel}`}
          </button>
        </form>

        <div className="flex justify-between items-center text-xs muted" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #e4e7ec' }}>
          <span>Verified against MongoDB Atlas</span>
          <Link to="/" style={{ color: accentColor, fontWeight: 600 }}>Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
