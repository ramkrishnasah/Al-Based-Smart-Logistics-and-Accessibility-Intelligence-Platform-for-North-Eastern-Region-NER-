import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Mail, Map as MapIcon, ShieldCheck } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1); // 1=email, 2=otp+password, 3=done
  const [email, setEmail] = useState('logistics@ner.gov.in');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');

  function sendOtp(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setError('');
    setStep(2);
  }

  function resetPw(e) {
    e.preventDefault();
    if (otp.trim() !== '246810') {
      setError('Invalid demo OTP. Enter 246810 to continue.');
      return;
    }
    if (newPassword.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    setError('');
    setStep(3);
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(145deg,#070d19 0%,#0f172a 55%,#0c2432 100%)', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div className="login-card" style={{ maxWidth: 440, width: '100%' }}>
        <div className="flex items-center gap-2" style={{ marginBottom: 14 }}>
          <div className="brand-mark" style={{ width: 34, height: 34 }}>
            <MapIcon size={17} />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>NER SmartLogistics</div>
            <div className="text-xs muted">Password Recovery & OTP Check</div>
          </div>
        </div>

        <h2 style={{ fontSize: 21, fontWeight: 800, marginBottom: 4 }}>Forgot Password</h2>
        <p className="text-xs muted" style={{ marginBottom: 14 }}>
          {step === 1 && 'Enter your registered email to receive a one-time recovery code.'}
          {step === 2 && `Enter demo OTP 246810 sent to ${email} and set a new password.`}
          {step === 3 && 'Your recovery check is verified. You can now return to sign in.'}
        </p>

        {error && <div className="alert-banner" style={{ marginBottom: 10 }}>{error}</div>}

        {step === 1 && (
          <form onSubmit={sendOtp} className="grid" style={{ gap: 12 }}>
            <div className="field">
              <label>Registered Email</label>
              <div className="input-icon-wrap">
                <Mail size={14} className="input-left-icon" />
                <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <button className="slide-submit-btn" type="submit">
              <KeyRound size={15} /> Send Recovery OTP
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={resetPw} className="grid" style={{ gap: 12 }}>
            <div style={{ padding: '8px 11px', borderRadius: 8, background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: 12, color: '#0c4a6e' }}>
              Demo OTP code: <strong className="mono">246810</strong>
            </div>
            <div className="field">
              <label>6-Digit OTP</label>
              <input className="input mono" required placeholder="246810" value={otp} onChange={(e) => setOtp(e.target.value)} />
            </div>
            <div className="field">
              <label>New Password</label>
              <input className="input" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter new password" />
            </div>
            <button className="slide-submit-btn" type="submit">
              <ShieldCheck size={15} /> Verify & Reset Password
            </button>
          </form>
        )}

        {step === 3 && (
          <div style={{ padding: 14, borderRadius: 10, background: '#dcfce7', color: '#15803d', fontSize: 13 }}>
            <CheckCircle2 size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
            Demo recovery complete! (Demo accounts keep password <strong className="mono">ner123</strong>.)
          </div>
        )}

        <div className="flex justify-between items-center text-xs" style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
          <Link to="/login" className="flex items-center gap-2" style={{ color: '#0f766e', fontWeight: 700 }}>
            <ArrowLeft size={13} /> Back to Login
          </Link>
          <Link to="/" style={{ color: '#475569', fontWeight: 600 }}>Home</Link>
        </div>
      </div>
    </div>
  );
}
