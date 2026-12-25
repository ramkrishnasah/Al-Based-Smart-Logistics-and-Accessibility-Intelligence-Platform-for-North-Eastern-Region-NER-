import React, { useEffect } from 'react';
import { CheckCircle2, UserCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthSuccessPopup() {
  const { authPopup, clearAuthPopup, roleMeta } = useAuth();

  useEffect(() => {
    if (!authPopup) return undefined;
    const t = setTimeout(() => clearAuthPopup(), 4500);
    return () => clearTimeout(t);
  }, [authPopup, clearAuthPopup]);

  if (!authPopup) return null;

  const isRegister = authPopup.type === 'register';
  const u = authPopup.user;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-live="polite"
      className="modal-backdrop"
      style={{ zIndex: 200, background: 'rgba(15, 23, 42, 0.36)', backdropFilter: 'blur(3px)' }}
      onClick={clearAuthPopup}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 410,
          width: '92%',
          borderRadius: 20,
          overflow: 'hidden',
          textAlign: 'center',
          padding: '28px 24px 22px',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
          borderTop: `5px solid ${isRegister ? '#0284c7' : '#10b981'}`,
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
            background: isRegister ? 'linear-gradient(135deg, #0284c7, #06b6d4)' : 'linear-gradient(135deg, #059669, #10b981)',
            color: '#ffffff',
            display: 'grid',
            placeItems: 'center',
            boxShadow: isRegister ? '0 12px 26px rgba(2,132,199,0.34)' : '0 12px 26px rgba(16,185,129,0.34)',
          }}
        >
          {isRegister ? <UserCheck size={30} /> : <CheckCircle2 size={30} />}
        </div>

        <h3 style={{ fontSize: 20, fontWeight: 700, color: '#18212f' }}>
          {isRegister ? 'Account Created Successfully!' : 'Login Successful!'}
        </h3>

        <p className="text-sm muted" style={{ marginTop: 6, lineHeight: 1.5 }}>
          {isRegister
            ? `Welcome, ${u?.name || 'User'}! Your account is now saved and signed in.`
            : `Welcome back, ${u?.name || 'User'}! You are signed in securely.`}
        </p>

        {u && (
          <div style={{ marginTop: 14, padding: '9px 12px', borderRadius: 11, background: '#f8fafc', border: '1px solid #e4e7ec', fontSize: 12.5 }}>
            <strong>{u.email}</strong>
            <div className="muted text-xs" style={{ marginTop: 2 }}>
              Role: <strong>{roleMeta?.label || u.role}</strong> &middot; {u.state}
            </div>
          </div>
        )}

        <button
          type="button"
          className="btn btn-primary"
          onClick={clearAuthPopup}
          style={{ marginTop: 16, width: '100%', padding: '10px 16px', borderRadius: 999 }}
        >
          Continue
        </button>
      </div>
    </div>
  );
}
