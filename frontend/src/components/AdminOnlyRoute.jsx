import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, LogIn, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminOnlyRoute({ children }) {
  const { user, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // Authorized System Administrator only
  if (user?.role === 'admin') {
    return children;
  }

  async function handleAdminSignIn(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const signedIn = await login(email.trim(), password);
      if (signedIn?.role !== 'admin') {
        setErr('This account does not have Administrator privileges.');
      }
    } catch (error) {
      setErr(error.message || 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  }

  // Signed in, but NOT an administrator -> 403 Restricted
  if (user && user.role !== 'admin') {
    return (
      <div className="card card-pad" style={{ maxWidth: 520, margin: '40px auto', textAlign: 'center', padding: '34px 28px', borderTop: '4px solid #dc2626' }}>
        <div style={{ width: 54, height: 54, borderRadius: 16, background: '#fee2e2', color: '#dc2626', display: 'grid', placeItems: 'center', margin: '0 auto 14px' }}>
          <ShieldAlert size={28} />
        </div>
        <h2 style={{ fontSize: 21, fontWeight: 700, color: '#18212f' }}>403 — Administrator Access Only</h2>
        <p className="muted text-sm" style={{ marginTop: 8, lineHeight: 1.55 }}>
          You are currently signed in as <strong>{user.name}</strong> (role: <strong>{user.role.replace('_', ' ')}</strong>).
          Only verified <strong>System Administrators</strong> can open this control panel or read MongoDB Atlas admin records.
        </p>
        <div className="flex justify-center gap-2 flex-wrap" style={{ marginTop: 20 }}>
          <Link to="/dashboard" className="btn btn-primary">
            Go to Operations Desk <ArrowRight size={15} />
          </Link>
          <button type="button" className="btn btn-outline" onClick={logout}>
            Switch Account
          </button>
        </div>
      </div>
    );
  }

  // Guest -> Dedicated Administrator Sign-In Gate
  return (
    <div className="card" style={{ maxWidth: 460, margin: '36px auto', overflow: 'hidden', borderTop: '4px solid #0f766e' }}>
      <div className="card-pad" style={{ padding: '30px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ width: 46, height: 46, borderRadius: 14, background: '#111927', color: '#5eead4', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <Lock size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: 19, fontWeight: 700, color: '#18212f' }}>Admin Sign In Required</h2>
            <div className="text-xs muted">Protected MongoDB Atlas administration portal</div>
          </div>
        </div>

        <form onSubmit={handleAdminSignIn} className="grid" style={{ gap: 12 }}>
          <div className="field">
            <label>Administrator Email</label>
            <input
              className="input"
              type="email"
              required
              autoComplete="username"
              placeholder="admin@ner.gov.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              className="input"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {err && <div className="alert-banner text-xs">{err}</div>}

          <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%', padding: '10px 16px' }}>
            <LogIn size={15} />
            {busy ? 'Verifying…' : 'Sign In to Admin Panel'}
          </button>
        </form>

        <div className="flex justify-between items-center text-xs muted" style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #e4e7ec' }}>
          <span>Strict RBAC enforced by API</span>
          <Link to="/dashboard" style={{ color: '#0f766e', fontWeight: 600 }}>Back to Dashboard</Link>
        </div>
      </div>
    </div>
  );
}
