import { useEffect, useState } from 'react';
import { PageHeader } from '../components/layout/AppShell';
const readPref = (key: string, fallback: boolean) => { try { const value = localStorage.getItem(key); return value === null ? fallback : value === 'true'; } catch { return fallback; } };
export function Settings() {
  const [provenance, setProvenance] = useState(() => readPref('hashee.provenance', true));
  const [compact, setCompact] = useState(() => readPref('hashee.compact', false));
  useEffect(() => { localStorage.setItem('hashee.provenance', String(provenance)); document.documentElement.dataset.provenance = provenance ? 'on' : 'off'; }, [provenance]);
  useEffect(() => { localStorage.setItem('hashee.compact', String(compact)); document.documentElement.dataset.compact = compact ? 'on' : 'off'; }, [compact]);
  return <><PageHeader eyebrow="PREFERENCES" title="Settings" description="Display options" /><div className="settings-list"><div className="card setting-row"><div><strong>Source badges</strong><p>Show where data comes from.</p></div><button className={`toggle ${provenance ? 'on' : ''}`} onClick={() => setProvenance((value) => !value)} aria-label="Toggle source badges" aria-pressed={provenance} /></div><div className="card setting-row"><div><strong>Compact readouts</strong><p>Reduce spacing in data panels.</p></div><button className={`toggle ${compact ? 'on' : ''}`} onClick={() => setCompact((value) => !value)} aria-label="Toggle compact readouts" aria-pressed={compact} /></div></div></>;
}
