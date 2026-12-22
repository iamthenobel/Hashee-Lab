import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { hasAnalyticsConsent, setAnalyticsConsent } from '../lib/analytics';
import { recordPrivacyConsent } from '../lib/neon-data';

const CONSENT_KEY = 'hashee.cookie.notice.2026-12-22';
const CONSENT_VERSION = '2026-12-22-v1';

export function CookieConsent() {
  const { user, getAccessToken } = useAuth();
  const [visible, setVisible] = useState(false);
  const [customising, setCustomising] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    try {
      setVisible(localStorage.getItem(CONSENT_KEY) !== 'saved');
      setAnalytics(hasAnalyticsConsent());
    } catch {
      setVisible(true);
      setAnalytics(false);
    }
  }, []);

  async function saveChoice(granted: boolean) {
    setAnalyticsConsent(granted);
    setAnalytics(granted);
    try { localStorage.setItem(CONSENT_KEY, 'saved'); } catch { /* The current choice still applies in memory. */ }
    setVisible(false);
    if (user) {
      try {
        const token = await getAccessToken();
        await recordPrivacyConsent(token, user.id, 'analytics', granted);
      } catch {
        // The browser preference is authoritative for this browser. Do not block the user's choice.
      }
    }
  }

  if (!visible) return null;

  return <div className="cookie-consent-backdrop" role="presentation">
    <section className="cookie-consent-dialog" role="dialog" aria-modal="true" aria-labelledby="cookie-consent-title" aria-describedby="cookie-consent-description">
      <span className="cookie-consent-eyebrow">PRIVACY / COOKIE NOTICE</span>
      <h2 id="cookie-consent-title">Your privacy choices</h2>
      <p id="cookie-consent-description">Hashee Lab uses necessary browser storage for sign-in, security and basic preferences. Optional first-party analytics measures allowlisted page and tool events using random pseudonymous identifiers. It does not intentionally collect chat prompts, chemical inputs, uploaded files, account email or passwords. No advertising pixel or third-party analytics SDK was identified in the reviewed application source.</p>
      <div className="cookie-consent-category">
        <div><strong>Necessary storage</strong><small>Authentication session and essential workspace/security preferences. Always active; no optional tracking choice is attached to these functions.</small></div>
        <span className="cookie-consent-always">Always active</span>
      </div>
      <div className="cookie-consent-category">
        <div><strong>Optional analytics</strong><small>First-party event counts and pseudonymous browser/session identifiers. Off unless you affirmatively enable it.</small></div>
        {customising && <label className="cookie-consent-toggle"><input type="checkbox" checked={analytics} onChange={event => setAnalytics(event.target.checked)}/> Allow analytics</label>}
      </div>
      <div className="cookie-consent-actions">
        <button type="button" className="cookie-consent-reject" onClick={() => void saveChoice(false)}>Reject optional</button>
        <button type="button" className="cookie-consent-manage" onClick={() => customising ? void saveChoice(analytics) : setCustomising(true)}>{customising ? 'Save preferences' : 'Manage choices'}</button>
        <button type="button" className="cookie-consent-accept" onClick={() => void saveChoice(true)}>Accept all</button>
      </div>
      <p className="cookie-consent-footnote">You can change this choice later in Settings or the <a href="/cookies">Cookie Policy</a>. Necessary authentication storage may still be used if you reject analytics.</p>
    </section>
    <style>{`
      .cookie-consent-backdrop{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:20px;background:rgba(5,10,18,.72);backdrop-filter:blur(5px)}
      .cookie-consent-dialog{width:min(620px,100%);max-height:min(88vh,760px);overflow:auto;padding:28px;border:1px solid var(--border);border-radius:18px;background:var(--surface,#111827);color:var(--text);box-shadow:0 24px 90px rgba(0,0,0,.42)}
      .cookie-consent-eyebrow{font-size:10px;letter-spacing:.14em;color:var(--muted)}
      .cookie-consent-dialog h2{margin:10px 0;font-size:25px}
      .cookie-consent-dialog p{font-size:13px;line-height:1.7;color:var(--muted)}
      .cookie-consent-category{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 0;border-top:1px solid var(--border)}
      .cookie-consent-category strong,.cookie-consent-category small{display:block}
      .cookie-consent-category small{margin-top:5px;color:var(--muted);font-size:12px;line-height:1.55}
      .cookie-consent-always{white-space:nowrap;font-size:11px;color:var(--muted)}
      .cookie-consent-toggle{display:flex;gap:8px;align-items:center;white-space:nowrap;font-size:12px}
      .cookie-consent-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:16px}
      .cookie-consent-actions button{min-height:40px;padding:0 13px;border:1px solid var(--border);border-radius:9px;background:transparent;color:var(--text);font:inherit;font-size:12px;cursor:pointer}
      .cookie-consent-actions .cookie-consent-accept{background:var(--accent);border-color:var(--accent);color:#fff}
      .cookie-consent-footnote{margin-bottom:0;font-size:11px!important}
      .cookie-consent-footnote a{color:var(--accent)}
      @media(max-width:560px){.cookie-consent-dialog{padding:20px}.cookie-consent-actions{display:grid;grid-template-columns:1fr}.cookie-consent-actions button{width:100%}}
    `}</style>
  </div>;
}
