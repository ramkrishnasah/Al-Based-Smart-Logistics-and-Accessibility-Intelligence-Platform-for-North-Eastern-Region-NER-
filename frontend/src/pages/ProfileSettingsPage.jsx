import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, Globe, ShieldCheck, Sliders, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user, roleMeta, openAuthDrawer } = useAuth();

  if (!user) {
    return (
      <div className="card card-pad" style={{ textAlign: 'center', padding: 36 }}>
        <User size={34} color="#64748b" />
        <h3 style={{ marginTop: 10, fontSize: 18, fontWeight: 800 }}>Viewing as Guest</h3>
        <p className="muted text-sm" style={{ margin: '6px 0 16px' }}>
          Sign in to view your role profile, assigned NER state, and authorized navigation modules.
        </p>
        <div className="flex gap-2" style={{ justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={() => openAuthDrawer('login')}>Sign In</button>
          <button className="btn btn-outline" onClick={() => openAuthDrawer('register')}>Create Account</button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-main-side">
      <div className="card card-pad">
        <div className="flex items-center gap-4">
          <div className="user-avatar" style={{ width: 64, height: 64, fontSize: 22, background: roleMeta?.color || '#0f766e' }}>
            {user.name.split(' ').map((p) => p[0]).join('').slice(0, 2)}
          </div>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>{user.name}</h2>
            <div className="text-sm muted">{user.email} · {user.phone || '+91-NER-PORTAL'}</div>
            <div className="flex gap-2" style={{ marginTop: 8 }}>
              <span className="badge badge-teal">{roleMeta?.tier || 'User'} · {roleMeta?.short || user.role}</span>
              <span className="badge badge-blue">{user.state}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-2" style={{ gap: 12, marginTop: 22 }}>
          <div style={{ padding: 13, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="text-xs muted">Assigned Home Route</div>
            <strong className="mono">{roleMeta?.homeRoute || '/'}</strong>
          </div>
          <div style={{ padding: 13, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className="text-xs muted">Account Status</div>
            <strong style={{ color: '#16a34a' }}>{user.active ? 'Active & Verified' : 'Suspended'}</strong>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <Link to={roleMeta?.homeRoute || '/dashboard'} className="btn btn-primary btn-sm">
            Open My Role Dashboard
          </Link>
        </div>
      </div>

      <div className="card card-pad" style={{ alignSelf: 'start' }}>
        <div className="card-title" style={{ marginBottom: 10 }}><ShieldCheck size={16} color="#0f766e" /> Role Responsibilities</div>
        <p className="text-sm muted">{roleMeta?.desc || 'Authorized platform access.'}</p>
        <button className="btn btn-outline btn-sm" style={{ marginTop: 14 }} onClick={() => openAuthDrawer('login')}>
          Switch Role Account
        </button>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { rainfallMultiplier, setRainfallMultiplier } = useAuth();
  const [lang, setLang] = useState('English');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [saved, setSaved] = useState(false);

  function save() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2600);
  }

  return (
    <div className="grid grid-2">
      <div className="card">
        <div className="card-header"><div className="card-title"><Sliders size={16} color="#4f46e5" /> Display & Telemetry Preferences</div></div>
        <div className="card-pad grid" style={{ gap: 13 }}>
          <div className="field">
            <label><Globe size={13} style={{ verticalAlign: '-2px' }} /> Preferred Language</label>
            <select className="select" value={lang} onChange={(e) => setLang(e.target.value)}>
              <option>English</option>
              <option>Assamese (অসমীয়া)</option>
              <option>Hindi (हिन्दी)</option>
              <option>Bengali (বাংলা)</option>
              <option>Manipuri (মৈতৈলোন্)</option>
            </select>
          </div>
          <div className="field">
            <label>Default Monsoon Simulation Factor: <strong>{Math.round(rainfallMultiplier * 100)}%</strong></label>
            <input type="range" min="0.6" max="1.8" step="0.1" value={rainfallMultiplier} onChange={(e) => setRainfallMultiplier(parseFloat(e.target.value))} />
          </div>
          <button className="btn btn-primary" onClick={save}>Save Preferences</button>
          {saved && <div className="text-xs" style={{ color: '#15803d', fontWeight: 700 }}><CheckCircle2 size={13} style={{ verticalAlign: '-2px' }} /> Settings saved locally!</div>}
        </div>
      </div>

      <div className="card">
        <div className="card-header"><div className="card-title"><Bell size={16} color="#ea580c" /> Notification Channels</div></div>
        <div className="card-pad grid" style={{ gap: 12 }}>
          <label className="flex justify-between items-center" style={{ padding: 11, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', cursor: 'pointer' }}>
            <span><strong>Email Disaster Advisories</strong><div className="text-xs muted">Landslide, flood & closure alerts</div></span>
            <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} />
          </label>
          <label className="flex justify-between items-center" style={{ padding: 11, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', cursor: 'pointer' }}>
            <span><strong>SMS / Field Alerts</strong><div className="text-xs muted">Low-bandwidth mountain zone fallback</div></span>
            <input type="checkbox" checked={smsAlerts} onChange={(e) => setSmsAlerts(e.target.checked)} />
          </label>
        </div>
      </div>
    </div>
  );
}
