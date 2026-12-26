import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Atom, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { getUserProfile, saveUserProfile, recordPrivacyConsent } from '../lib/neon-data';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signUp, signIn, signInWithGoogle, getAccessToken } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState('');
  const [primaryUse, setPrimaryUse] = useState('Learning and study');
  const [discoverySource, setDiscoverySource] = useState('');
  const [occupation, setOccupation] = useState('');
  const [education, setEducation] = useState('');
  const [country, setCountry] = useState('');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestedNext = new URLSearchParams(location.search).get('next') || '/ai-chat';
  const next = requestedNext.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '/ai-chat';
  const finishLogin = async () => {
    const token = await getAccessToken();
    const profile = await getUserProfile(token);
    navigate(profile && profile.age !== null && profile.age >= 18 ? next : '/onboarding', { replace: true });
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'signup') {
        if (!Number.isInteger(Number(age)) || Number(age) < 18 || Number(age) > 120) { setError('You must be at least 18 to register.'); return; }
        const createdUser = await signUp({ name: name.trim(), email: email.trim(), password });
        if (!createdUser?.id || createdUser.emailVerified !== true) {
          setNotice('If this address is eligible for registration, a verification code has been sent. Verify your email before signing in.');
          return;
        }
        const token = await getAccessToken();
        await saveUserProfile(token, {
          user_id: createdUser.id, full_name: name.trim(), age: Number(age), primary_use: primaryUse,
          discovery_source: discoverySource, occupation, education_level: education, country,
          marketing_consent: marketingConsent
        });
        if (marketingConsent) await recordPrivacyConsent(token, createdUser.id, 'marketing', true);
      } else {
        const signedInUser = await signIn({ email: email.trim(), password });
        if (signedInUser?.emailVerified === false) {
          setNotice('Your email address is not verified. Check your inbox for the verification code before signing in.');
          return;
        }
      }
      await finishLogin();
    } catch { setError(mode === 'login' ? 'Unable to sign in. Check your credentials or verify your email address.' : 'Unable to create an account with those details. Check the form and try again.'); }
    finally { setBusy(false); }
  };
  const google = async () => {
    setBusy(true); setError('');
    try { await signInWithGoogle(window.location.origin + '/auth/callback'); }
    catch { setError('Google sign-in could not be completed. Please retry.'); setBusy(false); }
  };
  return <main className="auth-page">
    <div className="auth-card">
      <Link to="/ai-chat" className="auth-back"><ArrowLeft size={15}/> Back to Hashee Lab</Link>
      <div className="auth-brand"><span><Atom size={22}/></span><div><strong>Hashee Lab</strong><small>SCIENTIFIC WORKSPACE</small></div></div>
      <div className="auth-heading"><span>YOUR WORKSPACE, CONTINUED</span><h1>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1><p>{mode === 'signup' ? 'Save your AI conversations and keep your research in one place.' : 'Sign in to retrieve your saved conversations.'}</p></div>
      <button className="auth-google-button" type="button" onClick={() => void google()} disabled={busy}><strong>G</strong> Continue with Google</button>
      <div className="auth-divider"><span>or continue with email</span></div>
      <form className="auth-form" onSubmit={submit}>
        {mode === 'signup' && <label>Full name<input value={name} onChange={e=>setName(e.target.value)} autoComplete="name" required maxLength={120} placeholder="Your name"/></label>}
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required maxLength={254} placeholder="you@example.com"/></label>
        <label>Password<div className="auth-password-field"><input type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='signup'?'new-password':'current-password'} minLength={mode === 'signup' ? 12 : undefined} maxLength={128} required placeholder={mode === 'signup' ? 'At least 12 characters' : 'Your password'}/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Hide password':'Show password'}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></label>
        {mode === 'login' && <p className="auth-privacy"><Link to="/forgot-password">Forgot your password?</Link> · <Link to="/verify-email">Verify email</Link></p>}
        {mode === 'signup' && <div className="auth-lead-fields">
          <div className="auth-form-row"><label>Age<input type="number" min="18" max="120" value={age} onChange={e=>setAge(e.target.value)} required/></label><label>Country<input value={country} onChange={e=>setCountry(e.target.value)} autoComplete="country-name" placeholder="Optional"/></label></div>
          <label>What will you mainly use Hashee Lab for?<select value={primaryUse} onChange={e=>setPrimaryUse(e.target.value)}><option>Learning and study</option><option>Academic research</option><option>Teaching and education</option><option>Laboratory and professional work</option><option>Programming and data analysis</option><option>Personal curiosity</option><option>Other</option></select></label>
          <label>How did you hear about us?<select value={discoverySource} onChange={e=>setDiscoverySource(e.target.value)} required><option value="">Select one</option><option>Google search</option><option>Social media</option><option>Friend or colleague</option><option>School or university</option><option>Online community or forum</option><option>Blog, article or newsletter</option><option>Other</option></select></label>
          <div className="auth-form-row"><label>Occupation<input value={occupation} onChange={e=>setOccupation(e.target.value)} placeholder="Optional"/></label><label>Education level<select value={education} onChange={e=>setEducation(e.target.value)}><option value="">Prefer not to say</option><option>Secondary school</option><option>Undergraduate</option><option>Graduate</option><option>Postgraduate</option><option>Professional</option></select></label></div>
          <label className="auth-consent"><input type="checkbox" checked={marketingConsent} onChange={e=>setMarketingConsent(e.target.checked)}/> I agree to receive occasional product updates and research-related announcements. (Optional)</label>
        </div>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {notice && <p className="account-feedback is-success" role="status">{notice} <Link to={'/verify-email?email=' + encodeURIComponent(email.trim())}>Enter verification code</Link></p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} <span>→</span></button>
      </form>
      <p className="auth-switch">{mode === 'signup' ? 'Already have an account?' : 'New to Hashee Lab?'} <Link to={mode === 'signup' ? '/login' : '/signup'}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</Link></p>
      <p className="auth-privacy">By continuing, you agree to the <Link to="/terms">Terms and Conditions</Link> and acknowledge the <Link to="/privacy">Privacy Policy</Link> and <Link to="/cookies">Cookie Policy</Link>.</p><p className="auth-privacy">Guest access remains available. Creating an account is only required to save chat history.</p>
    </div>
  </main>;
}
