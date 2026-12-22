import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

export function AuthRecoveryPage({ mode }: { mode: 'request' | 'reset' }) {
  const { requestPasswordReset, resetPassword, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const token = new URLSearchParams(location.search).get('token') || '';
  const invalidToken = new URLSearchParams(location.search).get('error') === 'INVALID_TOKEN';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(invalidToken ? 'This password-reset link is invalid or has expired. Request a new link.' : '');
  const [notice, setNotice] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'request') {
        await requestPasswordReset(email);
        setNotice('If an account exists for that email address, a password-reset message will be sent. Check your inbox and spam folder.');
      } else {
        if (!token) throw new Error('The password-reset token is missing. Request a new reset link.');
        if (password.length < 12) throw new Error('Use a password with at least 12 characters.');
        if (password !== confirmation) throw new Error('The passwords do not match.');
        await resetPassword(token, password);
        try { await signOut(); } catch { /* The reset may already have invalidated this session. */ }
        setNotice('Your password has been reset. Sign in with your new password.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The request could not be completed. Please retry.');
    } finally { setBusy(false); }
  }

  return <main className="auth-page">
    <div className="auth-card">
      <Link to="/login" className="auth-back">← Back to sign in</Link>
      <div className="auth-brand"><div><strong>Hashee Lab</strong><small>ACCOUNT RECOVERY</small></div></div>
      <div className="auth-heading">
        <span>SECURE ACCOUNT ACCESS</span>
        <h1>{mode === 'request' ? 'Reset your password' : 'Choose a new password'}</h1>
        <p>{mode === 'request' ? 'Enter your account email. We will send a reset link if an account matches.' : 'Choose a new password for your Hashee Lab account.'}</p>
      </div>
      <form className="auth-form" onSubmit={submit}>
        {mode === 'request' ? <label>Email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" maxLength={254} required/></label> : <>
          <label>New password<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" minLength={12} maxLength={128} required placeholder="At least 12 characters"/></label>
          <label>Confirm new password<input type="password" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="new-password" minLength={12} maxLength={128} required/></label>
        </>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {notice && <p className="account-feedback is-success" role="status">{notice}</p>}
        <button className="auth-submit" type="submit" disabled={busy || (mode === 'reset' && !token)}>{busy ? 'Please wait…' : mode === 'request' ? 'Send reset link' : 'Reset password'} <span>→</span></button>
      </form>
      {mode === 'request' && <p className="auth-privacy"><Link to="/login">Return to sign in</Link></p>}
      {mode === 'reset' && !token && <p className="auth-privacy"><Link to="/forgot-password">Request a new reset link</Link></p>}
    </div>
  </main>;
}
