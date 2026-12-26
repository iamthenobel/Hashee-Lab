import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { getUserProfile, saveUserProfile } from '../lib/neon-data';

export function OnboardingPage() {
  const { user, loading, getAccessToken, signOut } = useAuth();
  const navigate = useNavigate();
  const [age, setAge] = useState('');
  const [primaryUse, setPrimaryUse] = useState('Learning and study');
  const [discoverySource, setDiscoverySource] = useState('');
  const [occupation, setOccupation] = useState('');
  const [education, setEducation] = useState('');
  const [country, setCountry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (!loading && !user) navigate('/signup', { replace: true }); }, [loading, user, navigate]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (!user) return;
    if (!Number.isInteger(Number(age)) || Number(age) < 18 || Number(age) > 120) { setError('You must be at least 18 to continue.'); return; }
    setBusy(true); setError('');
    try {
      const token = await getAccessToken();
      const existing = await getUserProfile(token);
      await saveUserProfile(token, {
        user_id: user.id, full_name: user.name || 'Hashee Lab user',
        age: Number(age), primary_use: primaryUse, discovery_source: discoverySource,
        occupation, education_level: education, country, marketing_consent: existing?.marketing_consent || false
      });
      navigate('/ai-chat', { replace: true });
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save your profile.'); }
    finally { setBusy(false); }
  };
  if (loading || !user) return <main className="auth-page"><div className="auth-card">Loading your account…</div></main>;
  return <main className="auth-page"><div className="auth-card">
    <div className="auth-brand"><strong>Hashee Lab</strong></div>
    <div className="auth-heading"><span>ONE LAST STEP</span><h1>Complete your profile</h1><p>Tell us a little about how you use Hashee Lab. This helps us improve the workspace.</p></div>
    <form className="auth-form" onSubmit={submit}>
      <label>Full name<input value={user.name} readOnly/></label>
      <div className="auth-form-row"><label>Age<input type="number" min="18" max="120" value={age} onChange={e=>setAge(e.target.value)} required/></label><label>Country<input value={country} onChange={e=>setCountry(e.target.value)} placeholder="Your country" required/></label></div>
      <label>What will you mainly use Hashee Lab for?<select value={primaryUse} onChange={e=>setPrimaryUse(e.target.value)}><option>Learning and study</option><option>Academic research</option><option>Teaching and education</option><option>Laboratory and professional work</option><option>Programming and data analysis</option><option>Personal curiosity</option><option>Other</option></select></label>
      <label>How did you hear about us?<select value={discoverySource} onChange={e=>setDiscoverySource(e.target.value)} required><option value="">Select one</option><option>Google search</option><option>Social media</option><option>Friend or colleague</option><option>School or university</option><option>Online community or forum</option><option>Blog, article or newsletter</option><option>Other</option></select></label>
      <div className="auth-form-row"><label>Occupation<input value={occupation} onChange={e=>setOccupation(e.target.value)} placeholder="Your occupation" required/></label><label>Education level<select value={education} onChange={e=>setEducation(e.target.value)} required><option value="">Select education level</option><option>Prefer not to say</option><option>Secondary school</option><option>Undergraduate</option><option>Graduate</option><option>Postgraduate</option><option>Professional</option></select></label></div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="auth-submit" disabled={busy}>{busy?'Saving…':'Save profile and continue'} <span>→</span></button>
    </form>
    <button className="auth-text-button" onClick={()=>void signOut().then(()=>navigate('/login'))}>Sign out</button>
  </div></main>;
}
