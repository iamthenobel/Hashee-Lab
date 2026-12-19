import { useState } from 'react';
import { Activity, BarChart3, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/layout/AppShell';

type Summary = {
  generatedAt: string;
  retention: 'process_memory_only';
  product: { totalEvents: number; eventsByName: Record<string, number>; eventsByRoute: Record<string, number>; sessions: number; pseudonymousVisitors: number; daily: Array<{ date: string; events: number }> };
  operations: { requests: number; errors: number; errorRate: number; averageResponseMs: number; p95ResponseMs: number; byRoute: Array<{ route: string; requests: number; errors: number; averageMs: number }> };
  dependencies: { pubchem: string; neonProbeLatencyMs: number | null; uptimeSeconds: number; cacheEntries: number; memoryRssMb: number; heapUsedMb: number };
};
export function AnalyticsDashboard() {
  const [token, setToken] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function load() {
    if (!token.trim()) { setError('Enter the analytics admin token configured on the API server.'); return; }
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/analytics/summary', { headers: { Authorization: 'Bearer ' + token.trim() }, cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Access denied. Check the admin token.' : 'Analytics summary is unavailable.');
      setSummary(await response.json() as Summary);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load analytics.'); }
    finally { setBusy(false); }
  }
  const metric = (label: string, value: string | number) => <div className="metric-card"><div className="metric-label">{label}</div><div className="metric-value">{value}</div></div>;
  return <>
    <PageHeader eyebrow="PRODUCT INTELLIGENCE / PRIVATE" title="Analytics & monitoring" description="Operational telemetry and consented product events. No historical data is fabricated." action={<button className="btn btn-secondary" onClick={() => void load()} disabled={busy}><RefreshCw size={14}/> {busy ? 'Refreshing…' : 'Refresh'}</button>} />
    {!summary && <section className="card card-pad analytics-gate"><div className="analytics-gate-icon"><LockKeyhole size={20}/></div><h2>Restricted dashboard</h2><p>Configure <code>ANALYTICS_ADMIN_TOKEN</code> on the Render API service, then enter it here. The token is held only in this page's memory.</p><label htmlFor="analytics-admin-token">Admin token</label><input id="analytics-admin-token" type="password" autoComplete="off" value={token} onChange={e => setToken(e.target.value)} placeholder="Analytics admin token"/><button className="btn btn-primary" onClick={() => void load()} disabled={busy || !token.trim()}>{busy ? 'Loading…' : 'Unlock dashboard'}</button>{error && <p role="alert" className="account-feedback is-error">{error}</p>}</section>}
    {summary && <>
      <div className="analytics-status"><ShieldCheck size={15}/> In-memory telemetry · since latest API process start · generated {new Date(summary.generatedAt).toLocaleString()}</div>
      <div className="metric-grid">{metric('PRODUCT EVENTS',summary.product.totalEvents)}{metric('PSEUDONYMOUS VISITORS',summary.product.pseudonymousVisitors)}{metric('SESSIONS',summary.product.sessions)}{metric('API REQUESTS',summary.operations.requests)}{metric('API ERROR RATE',summary.operations.errorRate+'%')}{metric('AVG RESPONSE',summary.operations.averageResponseMs+' ms')}{metric('P95 RESPONSE',summary.operations.p95ResponseMs+' ms')}{metric('PROCESS UPTIME',Math.round(summary.dependencies.uptimeSeconds/60)+' min')}</div>
      <div className="grid-two analytics-columns">
        <section className="card card-pad"><div className="card-title-row"><h2 className="card-title"><BarChart3 size={16}/> Product events</h2></div><p className="input-hint">Counted only after explicit analytics consent.</p>{Object.entries(summary.product.eventsByName).sort((a,b)=>b[1]-a[1]).map(([name,count])=><div className="analytics-row" key={name}><span>{name.replaceAll('_',' ')}</span><strong>{count}</strong></div>)}{!summary.product.totalEvents && <p className="empty-state">No consented events received yet.</p>}</section>
        <section className="card card-pad"><div className="card-title-row"><h2 className="card-title"><Activity size={16}/> API dependency health</h2></div><div className="analytics-row"><span>PubChem</span><strong>{summary.dependencies.pubchem}</strong></div><div className="analytics-row"><span>Neon Data API probe</span><strong>{summary.dependencies.neonProbeLatencyMs === null ? 'not checked' : summary.dependencies.neonProbeLatencyMs + ' ms'}</strong></div><div className="analytics-row"><span>Process RSS / heap</span><strong>{summary.dependencies.memoryRssMb} / {summary.dependencies.heapUsedMb} MB</strong></div><div className="analytics-row"><span>Process cache entries</span><strong>{summary.dependencies.cacheEntries}</strong></div><div className="analytics-row"><span>Uptime</span><strong>{Math.round(summary.dependencies.uptimeSeconds/60)} min</strong></div><p className="input-hint">Neon probe measures Data API edge reachability, not SQL query latency. Memory is the current Node process snapshot.</p></section>
      </div>
      <section className="card card-pad analytics-route-table"><h2 className="card-title">API performance by route</h2><div className="analytics-table-wrap"><table><thead><tr><th>Route</th><th>Requests</th><th>Errors</th><th>Average</th></tr></thead><tbody>{summary.operations.byRoute.map(row=><tr key={row.route}><td><code>{row.route}</code></td><td>{row.requests}</td><td>{row.errors}</td><td>{row.averageMs} ms</td></tr>)}</tbody></table></div></section>
      <p className="input-hint">Retention: {summary.retention}. Counts reset when the Render process restarts or scales to another instance. This is live process telemetry, not a historical warehouse.</p>
    </>}
    {summary && error && <p role="alert" className="account-feedback is-error">{error}</p>}
  </>;
}
