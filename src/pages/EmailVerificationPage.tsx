import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

export function EmailVerificationPage() {
  const { sendVerificationEmail, verifyEmailOtp } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const initialEmail = new URLSearchParams(location.search).get('email') || '';
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function resend() {
    setBusy(true); setError(''); setNotice('');
    try {
      await sendVerificationEmail(email);
      setNotice('If this address has an unverified account, a verification code has been sent.');
    } catch {
      setError('The verification code could not be sent. Check the address and try again.');
    } finally { setBusy(false); }
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const verifiedUser = await verifyEmailOtp(email, otp);
      if (verifiedUser) navigate('/', { replace: true });
      else {
        setNotice('Your email has been verified. Sign in to continue.');
        navigate('/login', { replace: true, state: { verified: true } });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The verification code is invalid or expired.');
    } finally { setBusy(false); }
  }

  return <main className="auth-page">
    <section className="auth-card">
      <Link to="/login" className="auth-back">← Back to sign in</Link>
      <div className="auth-brand"><div><strong>Hashee Lab</strong><small>EMAIL VERIFICATION</small></div></div>
      <div className="auth-heading"><span>ACCOUNT SECURITY</span><h1>Verify your email</h1><p>Enter the one-time code sent to your email address. Codes expire and have limited verification attempts.</p></div>
      <form className="auth-form" onSubmit={verify}>
        <label>Email address<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" maxLength={254} required/></label>
        <label>Verification code<input inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={event => setOtp(event.target.value.replace(/[^0-9]/g, '').slice(0, 8))} minLength={6} maxLength={8} required placeholder="Enter the code"/></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {notice && <p className="account-feedback is-success" role="status">{notice}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Verifying…' : 'Verify email'} <span>→</span></button>
        <button className="auth-text-button" type="button" onClick={() => void resend()} disabled={busy}>{busy ? 'Please wait…' : 'Resend verification code'}</button>
      </form>
    </section>
  </main>;
}
