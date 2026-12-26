import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Download, LockKeyhole, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { publicConfig } from '../lib/public-config';
import { PageHeader } from '../components/layout/AppShell';

type Lead = {
  userId: string;
  email: string;
  name: string;
  registeredAt: string;
  country: string | null;
  occupation: string | null;
  educationLevel: string | null;
  primaryUse: string | null;
  discoverySource: string | null;
  marketingConsent: boolean;
};
type Directory = {
  generatedAt: string;
  totalUsers: number;
  marketingOptIns: number;
  leads: Lead[];
};
type AdminPrivacyRequest = {
  id: string;
  userId: string | null;
  email: string | null;
  requestType: string;
  details: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
};

const ADMIN_EMAIL = 'iamtheboss357286@gmail.com';

function csvCell(value: unknown) {
  const text = value == null ? '' : String(value);
  return '"' + text.replaceAll('"', '""') + '"';
}

export function AnalyticsDashboard() {
  const { user, loading: authLoading, getAccessToken } = useAuth();
  const [directory, setDirectory] = useState<Directory | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [privacyRequests, setPrivacyRequests] = useState<AdminPrivacyRequest[]>([]);
  const [privacyError, setPrivacyError] = useState('');
  const [privacyBusyId, setPrivacyBusyId] = useState('');

  async function loadPrivacyRequests() {
    if (!user) return;
    try {
      const token = await getAccessToken();
      const response = await fetch(publicConfig.neonDataApiUrl.replace(/\/$/, '') + '/rpc/admin_privacy_request_directory', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: '{}',
        cache: 'no-store'
      });
      if (!response.ok) throw new Error('The privacy request queue could not be loaded. Apply migration 0006 and retry.');
      const payload = await response.json() as { requests?: AdminPrivacyRequest[] };
      setPrivacyRequests(payload.requests ?? []);
      setPrivacyError('');
    } catch (cause) {
      setPrivacyError(cause instanceof Error ? cause.message : 'Unable to load privacy requests.');
    }
  }

  async function updatePrivacyStatus(requestId: string, status: 'in_review' | 'completed' | 'partially_completed' | 'rejected') {
    setPrivacyBusyId(requestId);
    setPrivacyError('');
    try {
      const token = await getAccessToken();
      const response = await fetch(publicConfig.neonDataApiUrl.replace(/\/$/, '') + '/rpc/admin_update_privacy_request', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ p_request_id: requestId, p_status: status }),
        cache: 'no-store'
      });
      if (!response.ok) throw new Error('The privacy request status could not be updated.');
      await loadPrivacyRequests();
    } catch (cause) {
      setPrivacyError(cause instanceof Error ? cause.message : 'Unable to update the privacy request.');
    } finally {
      setPrivacyBusyId('');
    }
  }

  async function loadDirectory() {
    if (!user) return;
    const dataApiUrl = publicConfig.neonDataApiUrl.replace(/\/$/, '');
    if (!dataApiUrl) {
      setError('Neon Data API is not configured.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const token = await getAccessToken();
      const response = await fetch(dataApiUrl + '/rpc/admin_lead_directory', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: '{}',
        cache: 'no-store'
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error('Access denied. Sign in with the verified administrator account.');
        }
        throw new Error('The lead directory could not be loaded. Check the database migration and try again.');
      }
      setDirectory(await response.json() as Directory);
      await loadPrivacyRequests();
    } catch (cause) {
      setDirectory(null);
      setError(cause instanceof Error ? cause.message : 'Unable to load the admin dashboard.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (user) void loadDirectory();
    else setDirectory(null);
  }, [user?.id]);

  const filteredLeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return directory?.leads ?? [];
    return (directory?.leads ?? []).filter((lead) =>
      [lead.name, lead.email, lead.country, lead.occupation, lead.educationLevel,
        lead.primaryUse, lead.discoverySource].some((value) => value?.toLowerCase().includes(query))
    );
  }, [directory, search]);

  function exportCsv() {
    if (!directory) return;
    const columns: Array<keyof Lead> = [
      'name', 'email', 'registeredAt', 'country', 'occupation', 'educationLevel',
      'primaryUse', 'discoverySource', 'marketingConsent', 'userId'
    ];
    const rows = [columns.map(csvCell).join(',')];
    for (const lead of filteredLeads) rows.push(columns.map((column) => csvCell(lead[column])).join(','));
    const blob = new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'hashee-lab-leads.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const metric = (label: string, value: number, icon: React.ReactNode) => (
    <div className="metric-card"><div className="metric-label">{icon}{label}</div><div className="metric-value">{value}</div></div>
  );

  return <>
    <PageHeader
      eyebrow="PRIVATE / ADMINISTRATION"
      title="Admin dashboard"
      description="Registered accounts and signup lead details. Anonymous visits are not identified as people."
      action={<button className="btn btn-secondary" onClick={() => void loadDirectory()} disabled={!user || busy}><RefreshCw size={14}/>{busy ? 'Refreshing…' : 'Refresh'}</button>}
    />

    {authLoading && <section className="card card-pad"><p>Checking your Hashee Lab session…</p></section>}

    {!authLoading && !user && <section className="card card-pad analytics-gate">
      <div className="analytics-gate-icon"><LockKeyhole size={20}/></div>
      <h2>Administrator sign-in required</h2>
      <p>Sign in with your existing Hashee Lab account. No separate admin password is used.</p>
      <Link className="btn btn-primary" to="/login?next=%2Fanalytics">Sign in</Link>
    </section>}

    {!authLoading && user && user.email.toLowerCase() !== ADMIN_EMAIL && <section className="card card-pad analytics-gate">
      <div className="analytics-gate-icon"><LockKeyhole size={20}/></div>
      <h2>Administrator access only</h2>
      <p>This account is not on the administrator allowlist. Sign out and use the authorized account.</p>
    </section>}

    {user && user.email.toLowerCase() === ADMIN_EMAIL && <>
      <div className="analytics-status"><ShieldCheck size={15}/> Database-enforced admin access · signed in as {user.email}</div>
      {directory && <div className="metric-grid">
        {metric('REGISTERED ACCOUNTS', directory.totalUsers, <Users size={14}/>)}
        {metric('MARKETING OPT-INS', directory.marketingOptIns, <Activity size={14}/>)}
        {metric('LEADS MATCHING FILTER', filteredLeads.length, <Search size={14}/>)}
      </div>}
      <section className="card card-pad analytics-route-table">
        <div className="card-title-row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div><h2 className="card-title">Registered users and leads</h2><p className="input-hint">Signup information only. Passwords and chat contents are never included.</p></div>
          <button className="btn btn-secondary" onClick={exportCsv} disabled={!directory || !filteredLeads.length}><Download size={14}/> Export CSV</button>
        </div>
        <label className="admin-search"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, country, occupation…" aria-label="Search leads"/></label>
        {busy && !directory && <p className="empty-state">Loading registered accounts…</p>}
        <div className="analytics-table-wrap">
          <table>
            <thead><tr><th>Name / email</th><th>Registered</th><th>Country</th><th>Occupation</th><th>Education</th><th>Primary use</th><th>Discovery source</th><th>Marketing</th></tr></thead>
            <tbody>{filteredLeads.map((lead) => <tr key={lead.userId}>
              <td><strong>{lead.name || '—'}</strong><br/><span className="input-hint">{lead.email}</span></td>
              <td>{lead.registeredAt ? new Date(lead.registeredAt).toLocaleDateString() : '—'}</td>
              <td>{lead.country || '—'}</td>
              <td>{lead.occupation || '—'}</td>
              <td>{lead.educationLevel || '—'}</td>
              <td>{lead.primaryUse || '—'}</td>
              <td>{lead.discoverySource || '—'}</td>
              <td>{lead.marketingConsent ? 'Opted in' : 'No'}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {directory && !filteredLeads.length && <p className="empty-state">No registered users match this search.</p>}
        {directory && <p className="input-hint">Updated {new Date(directory.generatedAt).toLocaleString()} · {directory.leads.length} registered accounts.</p>}
      </section>
      <section className="card card-pad analytics-route-table">
        <div className="card-title-row"><div><h2 className="card-title">Data protection requests</h2><p className="input-hint">Review authenticated data-subject requests. Status changes are administrative records only; they do not execute account deletion or processor erasure.</p></div><button className="btn btn-secondary" onClick={() => void loadPrivacyRequests()} disabled={busy}>Refresh requests</button></div>
        {privacyError && <p className="account-feedback is-error" role="alert">{privacyError}</p>}
        {!privacyRequests.length && !privacyError && <p className="empty-state">No privacy requests are currently recorded.</p>}
        <div className="privacy-request-admin-list">
          {privacyRequests.map(request => <article className="privacy-request-admin-item" key={request.id}>
            <div className="privacy-request-admin-heading"><strong>{request.requestType.replaceAll('_', ' ')}</strong><span>{request.status.replaceAll('_', ' ')}</span></div>
            <p className="input-hint">{request.email || 'Account identity unavailable'} · {new Date(request.createdAt).toLocaleString()} · {request.id}</p>
            {request.details && <p className="privacy-request-admin-details">{request.details}</p>}
            <div className="privacy-request-admin-actions">
              <button className="btn btn-secondary" disabled={privacyBusyId === request.id || request.status === 'in_review'} onClick={() => void updatePrivacyStatus(request.id, 'in_review')}>Mark in review</button>
              <button className="btn btn-secondary" disabled={privacyBusyId === request.id || request.status === 'completed'} onClick={() => void updatePrivacyStatus(request.id, 'completed')}>Complete</button>
              <button className="btn btn-secondary" disabled={privacyBusyId === request.id || request.status === 'partially_completed'} onClick={() => void updatePrivacyStatus(request.id, 'partially_completed')}>Partially complete</button>
              <button className="btn btn-secondary" disabled={privacyBusyId === request.id || request.status === 'rejected'} onClick={() => void updatePrivacyStatus(request.id, 'rejected')}>Reject</button>
            </div>
          </article>)}
        </div>
      </section>
    </>}
    {error && <p role="alert" className="account-feedback is-error">{error}</p>}
    <style>{`
      .admin-search{display:flex;align-items:center;gap:10px;max-width:520px;margin:16px 0;padding:0 12px;border:1px solid var(--border);border-radius:10px;color:var(--muted)}
      .admin-search input{width:100%;min-width:0;border:0!important;outline:0!important;background:transparent!important;color:var(--text);padding:11px 0}
      .admin-search:focus-within{border-color:var(--accent)}
      .analytics-table-wrap{overflow-x:auto}
      .analytics-table-wrap table{min-width:980px}
      .metric-label{display:flex;align-items:center;gap:7px}
      .privacy-request-admin-item{padding:16px 0;border-top:1px solid var(--border)}
      .privacy-request-admin-heading{display:flex;justify-content:space-between;gap:12px;text-transform:capitalize}
      .privacy-request-admin-details{font-size:13px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
      .privacy-request-admin-actions{display:flex;gap:8px;flex-wrap:wrap}
    `}</style>
  </>;
}
