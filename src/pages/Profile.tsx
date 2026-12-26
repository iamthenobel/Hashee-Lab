import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { PageHeader } from '../components/layout/AppShell';
import { getUserProfile, saveUserProfile, recordPrivacyConsent, type UserProfile } from '../lib/neon-data';

const emptyProfile = (userId: string, name: string): UserProfile => ({
  user_id: userId, full_name: name, age: null, primary_use: 'Learning and study',
  discovery_source: '', occupation: '', education_level: '', country: '', marketing_consent: false
});

export function Profile() {
  const { user, getAccessToken } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [initialMarketingConsent, setInitialMarketingConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    if (!user) { setLoading(false); return; }
    void (async () => {
      try {
        const token = await getAccessToken();
        const saved = await getUserProfile(token);
        if (active) { setProfile(saved ?? emptyProfile(user.id, user.name)); setInitialMarketingConsent(saved?.marketing_consent ?? false); }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not load your profile.');
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [user, getAccessToken]);

  const update = <K extends keyof UserProfile,>(key: K, value: UserProfile[K]) => {
    setProfile(current => current ? { ...current, [key]: value } : current);
    setNotice('');
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !profile) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const token = await getAccessToken();
      await saveUserProfile(token, { ...profile, user_id: user.id, full_name: profile.full_name.trim() || user.name });
      if (profile.marketing_consent !== initialMarketingConsent) {
        await recordPrivacyConsent(token, user.id, 'marketing', profile.marketing_consent);
        setInitialMarketingConsent(profile.marketing_consent);
      }
      setNotice('Profile changes saved.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save your profile.'); }
    finally { setSaving(false); }
  };

  if (!user) return <><PageHeader eyebrow="ACCOUNT" title="Your profile" description="Manage your Hashee Lab account information."/><section className="account-panel"><h2>Sign in to manage your profile</h2><p>Your profile details are available after you sign in.</p><Link className="account-primary-link" to="/login">Sign in</Link></section></>;
  return <>
    <PageHeader eyebrow="ACCOUNT" title="Your profile" description="Manage the information associated with your Hashee Lab account."/>
    {loading ? <div className="account-panel account-loading">Loading profile…</div> : profile && <form className="account-form" onSubmit={save}>
      <section className="account-panel">
        <div className="account-section-heading"><div><span>01 / IDENTITY</span><h2>Personal information</h2><p>These details help personalise your workspace.</p></div><div className="account-avatar">{(profile.full_name || user.email || 'U').trim().charAt(0).toUpperCase()}</div></div>
        <div className="account-fields">
          <label>Full name<input value={profile.full_name} onChange={e=>update('full_name',e.target.value)} maxLength={120} required/></label>
          <label>Email address<input value={user.email} readOnly disabled/><small>Email is managed by your sign-in provider.</small></label>
          <label>Age<input type="number" min="13" max="120" value={profile.age ?? ''} onChange={e=>update('age',e.target.value ? Number(e.target.value) : null)}/></label>
          <label>Country<input value={profile.country || ''} onChange={e=>update('country',e.target.value)} autoComplete="country-name" maxLength={100}/></label>
          <label>Occupation<input value={profile.occupation || ''} onChange={e=>update('occupation',e.target.value)} maxLength={120}/></label>
          <label>Education level<select value={profile.education_level || ''} onChange={e=>update('education_level',e.target.value)}><option value="">Prefer not to say</option><option>Secondary school</option><option>Undergraduate</option><option>Graduate</option><option>Postgraduate</option><option>Professional</option></select></label>
          <label className="account-field-wide">Primary use<select value={profile.primary_use || 'Learning and study'} onChange={e=>update('primary_use',e.target.value)}><option>Learning and study</option><option>Academic research</option><option>Teaching and education</option><option>Laboratory and professional work</option><option>Programming and data analysis</option><option>Personal curiosity</option><option>Other</option></select></label>
          <label className="account-field-wide">How did you hear about Hashee Lab?<select value={profile.discovery_source || ''} onChange={e=>update('discovery_source',e.target.value)}><option value="">Select one</option><option>Google search</option><option>Social media</option><option>Friend or colleague</option><option>School or university</option><option>Online community or forum</option><option>Blog, article or newsletter</option><option>Other</option></select></label>
        </div>
      </section>
      <section className="account-panel">
        <div className="account-section-heading"><div><span>02 / COMMUNICATION</span><h2>Product communications</h2><p>Control optional announcements sent to your account email.</p></div></div>
        <label className="account-check-row"><input type="checkbox" checked={profile.marketing_consent} onChange={e=>update('marketing_consent',e.target.checked)}/><span><strong>Product updates and research announcements</strong><small>Receive occasional news about Hashee Lab. This is optional and can be changed at any time.</small></span></label>
      </section>
      {error && <p className="account-feedback is-error" role="alert">{error}</p>}
      {notice && <p className="account-feedback is-success" role="status">{notice}</p>}
      <div className="account-form-actions"><Link to="/settings">Account settings</Link><button className="account-primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button></div>
    </form>}
  </>;
}
