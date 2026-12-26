import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, UserCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthSuccessPopup() {
  const { authPopup, clearAuthPopup, roleMeta } = useAuth();

  useEffect(() => {
    if (!authPopup) return undefined;
    const ms = authPopup.type === 'role_mismatch' ? 8000 : 4500;
    const t = setTimeout(() => clearAuthPopup(), ms);
    return () => clearTimeout(t);
  }, [authPopup, clearAuthPopup]);

  if (!authPopup) return null;

  const isMismatch = authPopup.type === 'role_mismatch';
  const isRegister = authPopup.type === 'register';
  const u = authPopup.user;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-live="assertive"
      className="modal-backdrop"
      style={{ zIndex: 250, background: 'rgba(15, 23, 42, 0.48)', backdropFilter: 'blur(3px)' }}
      onClick={clearAuthPopup}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 420,
          width: '92%',
          borderRadius: 20,
          overflow: 'hidden',
          textAlign: 'center',
          padding: '28px 24px 22px',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.32)',
          borderTop: `5px solid ${isMismatch ? '#dc2626' : isRegister ? '#0284c7' : '#10b981'}`,
          position: 'relative',
          animation: 'slideDownCard 0.28s cubic-bezier(0.22, 1, 0.36, 1) both',
        }}
      >
        <button
          type="button"
          onClick={clearAuthPopup}
          aria-label="Close popup"
          style={{ position: 'absolute', top: 12, right: 12, border: 'none', background: '#f1f5f9', color: '#475569', width: 28, height: 28, borderRadius: '50%', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
        >
          <X size={15} />
        </button>

        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: '50%',
            margin: '0 auto 14px',
            background: isMismatch
              ? 'linear-gradient(135deg, #be123c, #ef4444)'
              : isRegister
                ? 'linear-gradient(135deg, #0284c7, #06b6d4)'
                : 'linear-gradient(135deg, #059669, #10b981)',
            color: '#ffffff',
            display: 'grid',
            placeItems: 'center',
            boxShadow: isMismatch
              ? '0 12px 26px rgba(220,38,38,0.34)'
              : isRegister
                ? '0 12px 26px rgba(2,132,199,0.34)'
                : '0 12px 26px rgba(16,185,129,0.34)',
          }}
        >
          {isMismatch ? <AlertTriangle size={30} /> : isRegister ? <UserCheck size={30} /> : <CheckCircle2 size={30} />}
        </div>

        <h3 style={{ fontSize: 20, fontWeight: 700, color: isMismatch ? '#be123c' : '#18212f' }}>
          {isMismatch
            ? 'Wrong Role Selected!'
            : isRegister
              ? 'Account Created Successfully!'
              : 'Login Successful!'}
        </h3>

        <p className="text-sm muted" style={{ marginTop: 6, lineHeight: 1.5 }}>
          {isMismatch
            ? authPopup.message || 'The role you selected does not match this account.'
            : isRegister
              ? `Welcome, ${u?.name || 'User'}! Your account is now saved and signed in.`
              : `Welcome back, ${u?.name || 'User'}! Redirecting to your dashboard…`}
        </p>

        {isMismatch && (
          <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, textAlign: 'left' }}>
            <div style={{ padding: '9px 10px', borderRadius: 10, background: '#fff1f2', border: '1px solid #fecdd3', fontSize: 12 }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#be123c' }}>You Selected</div>
              <strong style={{ color: '#881337' }}>{authPopup.selectedRoleLabel}</strong>
            </div>
            <div style={{ padding: '9px 10px', borderRadius: 10, background: '#f0fdfa', border: '1px solid #99f6e4', fontSize: 12 }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#0f766e' }}>Registered Role</div>
              <strong style={{ color: '#115e59' }}>{authPopup.actualRoleLabel}</strong>
            </div>
          </div>
        )}

        {!isMismatch && u && (
          <div style={{ marginTop: 14, padding: '9px 12px', borderRadius: 11, background: '#f8fafc', border: '1px solid #e4e7ec', fontSize: 12.5 }}>
            <strong>{u.email}</strong>
            <div className="muted text-xs" style={{ marginTop: 2 }}>
              Role: <strong>{roleMeta?.label || u.role}</strong> &middot; {u.state}
            </div>
          </div>
        )}

        <button
          type="button"
          className="btn"
          onClick={clearAuthPopup}
          style={{
            marginTop: 16,
            width: '100%',
            padding: '10px 16px',
            borderRadius: 999,
            background: isMismatch ? '#be123c' : '#0f766e',
            color: '#ffffff',
            border: 'none',
            fontWeight: 700,
          }}
        >
          {isMismatch ? 'Choose Correct Role' : 'Continue'}
        </button>
      </div>
    </div>
  );
}
