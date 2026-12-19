import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/AppShell';

type Category = 'bug' | 'feature_request' | 'usability' | 'scientific_concern' | 'suggestion';
type Severity = 'critical' | 'high' | 'medium' | 'low';
const categories: Array<{ value: Category; label: string }> = [
  { value: 'bug', label: 'Bug report' }, { value: 'feature_request', label: 'Feature request' },
  { value: 'usability', label: 'Usability problem' }, { value: 'scientific_concern', label: 'Scientific calculation concern' },
  { value: 'suggestion', label: 'General suggestion' }
];
const severities: Array<{ value: Severity; label: string }> = [
  { value: 'critical', label: 'Critical — blocks testing or risks data/security' },
  { value: 'high', label: 'High — core workflow unusable or serious scientific concern' },
  { value: 'medium', label: 'Medium — workaround exists' }, { value: 'low', label: 'Low — minor inconvenience' }
];
export function BetaFeedbackPage() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [reportedRoute] = useState(() => { try { const source = new URL(document.referrer); return source.origin === window.location.origin ? source.pathname.slice(0, 160) : window.location.pathname; } catch { return window.location.pathname; } });
  const [category, setCategory] = useState<Category>('bug');
  const [severity, setSeverity] = useState<Severity>('medium');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState('');
  const [expected, setExpected] = useState('');
  const [actual, setActual] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => { fetch('/api/beta/status').then((r) => r.ok ? r.json() : null).then((v) => setEnabled(v?.enabled === true)).catch(() => setEnabled(false)); }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitting(true); setMessage('');
    try {
      const response = await fetch('/api/beta/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category, severity, summary, description, steps, expected, actual, route: reportedRoute, app_version: 'beta-1' }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Feedback could not be submitted.');
      setMessage('Feedback received. Thank you for helping test Hashee Lab.');
      setSummary(''); setDescription(''); setSteps(''); setExpected(''); setActual('');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Feedback could not be submitted.'); }
    finally { setSubmitting(false); }
  }
  return <div className="page-stack beta-feedback-page">
    <PageHeader eyebrow="CONTROLLED BETA · FEEDBACK" title="Report a testing finding" description="Send a reproducible issue, scientific concern, usability problem, feature request, or suggestion to the beta team." />
    {enabled === null ? <p role="status">Checking beta feedback availability…</p> : !enabled ? <section className="beta-feedback-notice"><h2>Beta feedback is unavailable</h2><p>This intake is enabled only on the isolated staging environment. Check that you are using the beta test URL.</p></section> : <>
      <div className="beta-feedback-notice"><strong>Privacy and safety</strong><p>Do not include passwords, API keys, personal information, patient data, confidential research, or private chat contents. Do not attach files. Free-text fields are not automatically scanned or redacted, so anything entered may be stored in the staging feedback database. Reports store only the fields below and a page path without query parameters. Feedback is visible to authorized beta project maintainers.</p></div>
      <form className="beta-feedback-form" onSubmit={submit}>
        <label>Report type<select value={category} onChange={(e) => setCategory(e.target.value as Category)}>{categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label>Perceived impact<select value={severity} onChange={(e) => setSeverity(e.target.value as Severity)}>{severities.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><small>The team will independently triage severity.</small></label>
        <label>Short summary<input value={summary} onChange={(e) => setSummary(e.target.value)} minLength={5} maxLength={140} required placeholder="One sentence describing the finding" /></label>
        <label>What happened?<textarea value={description} onChange={(e) => setDescription(e.target.value)} minLength={20} maxLength={4000} required rows={5} placeholder="Describe the observed behaviour and its impact." /></label>
        <label>Steps to reproduce (optional)<textarea value={steps} onChange={(e) => setSteps(e.target.value)} maxLength={3000} rows={4} placeholder="1. Open… 2. Enter… 3. Select…" /></label>
        <label>Expected result (optional)<textarea value={expected} onChange={(e) => setExpected(e.target.value)} maxLength={2000} rows={3} /></label>
        <label>Actual result (optional)<textarea value={actual} onChange={(e) => setActual(e.target.value)} maxLength={2000} rows={3} /></label>
        <p className="beta-feedback-context">Page path: <code>{reportedRoute}</code>. No query string, account ID, email address, or file is collected by this form.</p>
        <button className="primary-button" type="submit" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit feedback'}</button>
        {message && <p role="status" aria-live="polite">{message}</p>}
      </form>
    </>}
    <p className="beta-feedback-back"><Link to="/">Return to Hashee Lab</Link></p>
  </div>;
}
