import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

export function AuthRecoveryPage({ mode }: { mode: 'request' | 'reset' }) {
  const { requestPasswordReset, resetPassword, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [otpSent, setOtpSent] = useState(mode === 'reset');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (!otpSent) {
        try { await requestPasswordReset(email); } catch { /* Keep the response independent of account existence. */ }
        setOtpSent(true);
        setNotice('If an account exists for that email address, a password-reset code has been sent. Check your inbox and spam folder.');
      } else {
        if (!/^[0-9]{6,8}$/.test(otp.trim())) throw new Error('Enter the verification code from your email.');
        if (password.length < 12 || password.length > 128) throw new Error('Use a password between 12 and 128 characters.');
        if (password !== confirmation) throw new Error('The passwords do not match.');
        await resetPassword(email, otp, password);
        try { await signOut(); } catch { /* The reset may already have revoked active sessions. */ }
        setNotice('Your password has been reset. Sign in with your new password.');
        setOtp('');
        setPassword('');
        setConfirmation('');
      }
    } catch {
      setError('The code is invalid or expired, or the reset could not be completed. Request a new code and retry.');
    } finally { setBusy(false); }
  }

  return <main className="auth-page">
    <div className="auth-card">
      <Link to="/login" className="auth-back">← Back to sign in</Link>
      <div className="auth-brand"><div><strong>Hashee Lab</strong><small>ACCOUNT RECOVERY</small></div></div>
      <div className="auth-heading">
        <span>SECURE ACCOUNT ACCESS</span>
        <h1>{otpSent ? 'Set a new password' : 'Reset your password'}</h1>
        <p>{otpSent ? 'Enter the one-time code sent to your email and choose a new password.' : 'Enter your account email. If an account matches, we will send a one-time reset code.'}</p>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <label>Email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" maxLength={254} required/></label>
        {otpSent && <>
          <label>Email verification code<input inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={event => setOtp(event.target.value.replace(/[^0-9]/g, '').slice(0, 8))} minLength={6} maxLength={8} required placeholder="Enter the code"/></label>
          <label>New password<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" minLength={12} maxLength={128} required placeholder="At least 12 characters"/></label>
          <label>Confirm new password<input type="password" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="new-password" minLength={12} maxLength={128} required/></label>
        </>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {notice && <p className="account-feedback is-success" role="status">{notice}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : otpSent ? 'Reset password' : 'Send reset code'} <span>→</span></button>
        {otpSent && <button className="auth-text-button" type="button" disabled={busy} onClick={() => { setOtpSent(false); setOtp(''); setNotice(''); setError(''); }}>Request another code</button>}
      </form>
      <p className="auth-privacy"><Link to="/login">Return to sign in</Link></p>
    </div>
  </main>;
}
