import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun, UserRound, ShieldCheck, SlidersHorizontal, FileText, Scale } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { PageHeader } from '../components/layout/AppShell';
import { getUserSettings, saveUserSettings, recordPrivacyConsent, type UserSettings } from '../lib/neon-data';
import { hasAnalyticsConsent, setAnalyticsConsent } from '../lib/analytics';

const readPref = (key: string, fallback: boolean) => { try { const value = localStorage.getItem(key); return value === null ? fallback : value === 'true'; } catch { return fallback; } };
const readTheme = (): 'dark' | 'light' => { try { return localStorage.getItem('hashee.theme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } };
const defaults = (): UserSettings => ({ theme: readTheme(), show_source_badges: readPref('hashee.provenance', true), compact_readouts: readPref('hashee.compact', false), save_chat_history: true });

export function Settings() {
  const { user, getAccessToken } = useAuth();
  const [settings, setSettings] = useState<UserSettings>(defaults);
  const [loading, setLoading] = useState(Boolean(user));
  const [syncStatus, setSyncStatus] = useState(user ? 'Loading account preferences…' : 'Guest preferences are stored on this device.');
  const [error, setError] = useState('');
  const [analyticsConsent, setAnalyticsConsentState] = useState(hasAnalyticsConsent);
  useEffect(() => {
    let active = true;
    if (!user) { setLoading(false); setSyncStatus('Guest preferences are stored on this device.'); return; }
    setLoading(true);
    void (async () => {
      try {
        const token = await getAccessToken();
        const saved = await getUserSettings(token);
        if (!active) return;
        const next = saved ?? defaults();
        setSettings(next); applyLocalSettings(next);
        setSyncStatus('Preferences are connected to your account.');
      } catch (e) {
        if (active) { setError(e instanceof Error ? e.message : 'Could not load account preferences.'); setSyncStatus('Database sync unavailable.'); }
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [user, getAccessToken]);
  const updateAnalyticsConsent = async (granted: boolean) => {\n    setAnalyticsConsent(granted);\n    setAnalyticsConsentState(granted);\n    setError('');\n    if (user) {\n      try { const token = await getAccessToken(); await recordPrivacyConsent(token, user.id, 'analytics', granted); }\n      catch (e) { setError(e instanceof Error ? e.message : 'The consent choice could not be recorded.'); }\n    }\n  };\n  const change = async (patch: Partial<UserSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next); setError(''); applyLocalSettings(next);
    if (!user) { setSyncStatus('Saved on this device.'); return; }
    try {
      const token = await getAccessToken();
      await saveUserSettings(token, user.id, next);
      setSyncStatus('Changes saved to your account.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save preferences.');
      setSyncStatus('Changes are local until database sync succeeds.');
    }
  };
  return <>
    <PageHeader eyebrow="ACCOUNT / PREFERENCES" title="Settings" description="Manage your account, workspace behaviour, and privacy preferences."/>
    <div className="settings-page">
      <section className="settings-category">
        <div className="settings-category-heading"><span><UserRound size={16}/></span><div><h2>Account</h2><p>Personal details and account information.</p></div></div>
        <Link className="settings-link-row" to="/profile"><span><strong>Profile information</strong><small>Update your name, country, education and product communication preferences.</small></span><b>Manage profile →</b></Link>
        <div className="settings-link-row"><span><strong>Signed-in account</strong><small>{user ? user.email : 'You are using Hashee Lab as a guest.'}</small></span><b>{user ? 'Connected' : <Link to="/login">Sign in →</Link>}</b></div>
      </section>
      <section className="settings-category">
        <div className="settings-category-heading"><span><SlidersHorizontal size={16}/></span><div><h2>Workspace</h2><p>Control the appearance and density of scientific tools.</p></div></div>
        <div className="settings-option-row"><div><strong>Appearance</strong><small>Choose the colour theme used throughout the workspace.</small></div><div className="settings-choice-group"><button className={settings.theme === 'dark' ? 'is-selected' : ''} onClick={()=>void change({theme:'dark'})} aria-pressed={settings.theme==='dark'}><Moon size={14}/> Dark</button><button className={settings.theme === 'light' ? 'is-selected' : ''} onClick={()=>void change({theme:'light'})} aria-pressed={settings.theme==='light'}><Sun size={14}/> Light</button></div></div>
        <div className="settings-option-row"><div><strong>Source badges</strong><small>Show provenance labels on data and reference panels.</small></div><button className={'toggle ' + (settings.show_source_badges ? 'on' : '')} onClick={()=>void change({show_source_badges:!settings.show_source_badges})} aria-label="Toggle source badges" aria-pressed={settings.show_source_badges}/></div>
        <div className="settings-option-row"><div><strong>Compact readouts</strong><small>Reduce spacing in data panels and scientific readouts.</small></div><button className={'toggle ' + (settings.compact_readouts ? 'on' : '')} onClick={()=>void change({compact_readouts:!settings.compact_readouts})} aria-label="Toggle compact readouts" aria-pressed={settings.compact_readouts}/></div>
      </section>
      <section className="settings-category">
        <div className="settings-category-heading"><span><ShieldCheck size={16}/></span><div><h2>Product analytics</h2><p>Optional, privacy-conscious usage measurement.</p></div></div>
        <div className="settings-option-row"><div><strong>Share anonymous usage events</strong><small>When enabled, Hashee Lab records page and tool usage counts using a pseudonymous identifier. Scientific inputs, documents, prompts, account details and credentials are not collected.</small></div><button className={'toggle ' + (analyticsConsent ? 'on' : '')} onClick={() => { const next = !analyticsConsent; void updateAnalyticsConsent(next); }} aria-label="Toggle anonymous product analytics" aria-pressed={analyticsConsent}/></div>
        <p className="settings-note">Analytics is off until you enable it. You can withdraw consent here at any time. Previously aggregated totals cannot be linked back to you.</p>
      </section>
      <section className="settings-category">
        <div className="settings-category-heading"><span><ShieldCheck size={16}/></span><div><h2>Privacy and legal</h2><p>Review how account data is used and managed.</p></div></div>
        <Link className="settings-link-row" to="/privacy"><span><strong>Privacy policy</strong><small>Information collected, processing, storage and your choices.</small></span><b><FileText size={14}/> Read policy →</b></Link>
        <Link className="settings-link-row" to="/terms"><span><strong>Terms and conditions</strong><small>Rules and conditions for using Hashee Lab.</small></span><b><Scale size={14}/> Read terms →</b></Link>
        <Link className="settings-link-row" to="/profile"><span><strong>Communication consent</strong><small>Review your optional product updates preference.</small></span><b>Manage →</b></Link>\n        <Link className="settings-link-row" to="/cookies"><span><strong>Cookie and storage policy</strong><small>Review necessary storage and optional analytics choices.</small></span><b>Read policy →</b></Link>\n        <Link className="settings-link-row" to="/privacy-requests"><span><strong>Data protection requests</strong><small>Download your data or request correction, restriction or deletion.</small></span><b>Manage requests →</b></Link>
      </section>
      <div className="settings-sync-line"><span className={user ? 'sync-indicator is-account' : 'sync-indicator'}/><span>{loading ? 'Loading…' : syncStatus}</span></div>
      {error && <p className="account-feedback is-error" role="alert">{error}</p>}
      {!user && <p className="settings-note">Sign in to synchronise workspace preferences across devices. Guest settings remain local to this browser.</p>}
    </div>
  </>;
}
function applyLocalSettings(settings: UserSettings) {
  try {
    localStorage.setItem('hashee.theme', settings.theme);
    localStorage.setItem('hashee.provenance', String(settings.show_source_badges));
    localStorage.setItem('hashee.compact', String(settings.compact_readouts));
  } catch { /* The active document still receives the preference. */ }
  document.documentElement.dataset.theme = settings.theme;
  document.documentElement.dataset.provenance = settings.show_source_badges ? 'on' : 'off';
  document.documentElement.dataset.compact = settings.compact_readouts ? 'on' : 'off';
  window.dispatchEvent(new CustomEvent('hashee:theme-change', { detail: settings.theme }));
}
