import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { PageHeader } from '../components/layout/AppShell';
import { exportAccountData, listPrivacyConsentEvents, listPrivacyRequests, recordPrivacyConsent, submitPrivacyRequest, type PrivacyConsentEvent, type PrivacyRequest, type PrivacyRequestType } from '../lib/neon-data';
import { setAnalyticsConsent } from '../lib/analytics';

const requestLabels: Record<PrivacyRequestType, string> = {
  access: 'Access / copy of personal data',
  rectification: 'Correct personal data',
  erasure: 'Delete account / erase personal data',
  restriction: 'Restrict processing',
  objection: 'Object to processing',
  portability: 'Data portability',
  consent_withdrawal: 'Withdraw consent',
  other: 'Other privacy request'
};

export function PrivacyRequestsPage() {
  const { user, getAccessToken } = useAuth();
  const [requests, setRequests] = useState<PrivacyRequest[]>([]);
  const [consentEvents, setConsentEvents] = useState<PrivacyConsentEvent[]>([]);
  const [requestType, setRequestType] = useState<PrivacyRequestType>('erasure');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    if (!user) { setLoading(false); return; }
    try {
      const token = await getAccessToken();
      const [nextRequests, nextConsentEvents] = await Promise.all([listPrivacyRequests(token), listPrivacyConsentEvents(token)]);
      setRequests(nextRequests);
      setConsentEvents(nextConsentEvents);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load privacy requests.');
    } finally { setLoading(false); }
  }

  useEffect(() => { void refresh(); }, [user?.id]);

  async function downloadCopy() {
    if (!user) return;
    setExporting(true); setError(''); setNotice('');
    try {
      const token = await getAccessToken();
      const data = await exportAccountData(token, user);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'hashee-lab-personal-data.json';
      anchor.click();
      URL.revokeObjectURL(url);
      setNotice('Your account data export has been prepared.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The data export could not be prepared.');
    } finally { setExporting(false); }
  }

  async function withdrawAnalytics() {
    setAnalyticsConsent(false);
    if (user) {
      try {
        const token = await getAccessToken();
        await recordPrivacyConsent(token, user.id, 'analytics', false);
        setNotice('Optional analytics consent withdrawn. Future analytics events are disabled in this browser.');
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Consent was withdrawn locally, but the audit record could not be saved.');
      }
    } else setNotice('Optional analytics consent withdrawn in this browser.');
  }

  async function submitRequest(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const token = await getAccessToken();
      await submitPrivacyRequest(token, user.id, requestType, details);
      setDetails('');
      setNotice('Your request has been recorded. It is pending identity and scope review; submission does not itself delete your account.');
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The privacy request could not be submitted.');
    } finally { setBusy(false); }
  }

  if (!user) return <>
    <PageHeader eyebrow="ACCOUNT / DATA PROTECTION" title="Privacy requests" description="Access, correct, export or request deletion of personal information."/>
    <section className="account-panel"><h2>Sign in required</h2><p>Sign in to verify account ownership before submitting a personal-data request.</p><Link className="account-primary-link" to="/login?next=%2Fprivacy-requests">Sign in</Link></section>
  </>;

  return <>
    <PageHeader eyebrow="ACCOUNT / DATA PROTECTION" title="Privacy requests" description="Manage your personal information and exercise privacy rights."/>
    <div className="settings-page">
      <section className="settings-category">
        <div className="settings-category-heading"><span><Download size={16}/></span><div><h2>Access and portability</h2><p>Download a machine-readable copy of the account data available through Hashee Lab.</p></div></div>
        <div className="settings-option-row"><div><strong>Download my data</strong><small>Includes account identity, profile, workspace preferences, saved conversation titles and saved messages. Passwords, session tokens, provider-internal records and server security logs are excluded.</small></div><button className="btn btn-secondary" type="button" onClick={() => void downloadCopy()} disabled={exporting}><Download size={14}/>{exporting ? 'Preparing…' : 'Export JSON'}</button></div>
      </section>

      <section className="settings-category">
        <div className="settings-category-heading"><span><ShieldCheck size={16}/></span><div><h2>Correct and manage</h2><p>Update information directly where self-service is available.</p></div></div>
        <Link className="settings-link-row" to="/profile"><span><strong>Correct profile information</strong><small>Update name, age, country, occupation, education and communication preferences.</small></span><b>Open profile →</b></Link>
        <Link className="settings-link-row" to="/settings"><span><strong>Privacy and analytics preferences</strong><small>Manage optional analytics and workspace preferences.</small></span><b>Open settings →</b></Link>
        <div className="settings-option-row"><div><strong>Withdraw optional analytics consent</strong><small>Stops future first-party analytics events in this browser and clears local pseudonymous identifiers.</small></div><button className="btn btn-secondary" type="button" onClick={() => void withdrawAnalytics()}>Withdraw consent</button></div>
      </section>

      <section className="settings-category">
        <div className="settings-category-heading"><span><Trash2 size={16}/></span><div><h2>Submit a privacy request</h2><p>Requests are linked to your authenticated account and can be reviewed by the operator.</p></div></div>
        <form className="account-form" onSubmit={submitRequest}>
          <label>Request type<select value={requestType} onChange={event => setRequestType(event.target.value as PrivacyRequestType)}>{Object.entries(requestLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Details (optional)<textarea value={details} onChange={event => setDetails(event.target.value)} maxLength={4000} rows={4} placeholder="Describe the data or processing concerned. Do not include passwords, identity documents or sensitive information unless specifically requested through a verified channel."/></label>
          <button className="account-primary-button" type="submit" disabled={busy}>{busy ? 'Submitting…' : requestType === 'erasure' ? 'Submit deletion request' : 'Submit privacy request'}</button>
        </form>
        <p className="settings-note">A deletion request is not an immediate account deletion. The operator must verify the request, assess legal retention exceptions, delete or anonymise application records, revoke sessions, and use supported Neon Auth/provider deletion procedures. You will be notified of the outcome through the verified privacy contact channel once the operator's contact details are published.</p>
      </section>

      <section className="settings-category">
        <div className="settings-category-heading"><span><ShieldCheck size={16}/></span><div><h2>Consent history</h2><p>Review the recorded analytics and marketing choices associated with this account.</p></div></div>
        {consentEvents.length === 0 ? <p className="settings-note">No account-linked consent changes have been recorded yet. Anonymous browser choices are stored locally and are not linked to your account.</p> : <div className="privacy-request-list">{consentEvents.map(event => <div className="settings-link-row" key={event.id}><span><strong>{event.consent_type === 'analytics' ? 'Optional analytics' : 'Product marketing'} · {event.granted ? 'Granted' : 'Withdrawn'}</strong><small>{new Date(event.recorded_at).toLocaleString()} · Notice {event.notice_version}</small></span><b>{event.granted ? 'Opted in' : 'Opted out'}</b></div>)}</div>}
      </section>

      <section className="settings-category">
        <div className="settings-category-heading"><span><ShieldCheck size={16}/></span><div><h2>Request history</h2><p>Only requests associated with your signed-in account are shown.</p></div></div>
        {loading ? <p className="settings-note">Loading requests…</p> : requests.length === 0 ? <p className="settings-note">You have not submitted any privacy requests.</p> : <div className="privacy-request-list">{requests.map(request => <div className="settings-link-row" key={request.id}><span><strong>{requestLabels[request.request_type]}</strong><small>Submitted {new Date(request.created_at).toLocaleString()} · Reference {request.id}</small></span><b>{request.status.replaceAll('_', ' ')}</b></div>)}</div>}
      </section>
      {error && <p className="account-feedback is-error" role="alert">{error}</p>}
      {notice && <p className="account-feedback is-success" role="status">{notice}</p>}
    </div>
  </>;
}
