import type { CSSProperties } from 'react';

type SkeletonBlockProps = {
  className?: string;
  width?: string;
  height?: string;
  radius?: string;
};

export function SkeletonBlock({ className = '', width = '100%', height = '14px', radius = '6px' }: SkeletonBlockProps) {
  return <span className={`skeleton-block ${className}`} style={{ '--skeleton-width': width, '--skeleton-height': height, '--skeleton-radius': radius } as CSSProperties} aria-hidden="true" />;
}

export function PageLoadingSkeleton() {
  return (
    <main className="loading-screen" role="status" aria-label="Loading Hashee Lab">
      <span className="sr-only">Loading page content…</span>
      <aside className="loading-rail" aria-hidden="true">
        <div className="loading-brand"><SkeletonBlock width="38px" height="38px" radius="8px" /><div><SkeletonBlock width="88px" height="10px" /><SkeletonBlock width="70px" height="6px" /></div></div>
        {['WORKSPACE', 'LEARNING', 'CHEMISTRY', 'CALCULATORS', 'ANALYSIS'].map((group) => <div className="loading-nav-group" key={group}><SkeletonBlock width="68px" height="7px" /><SkeletonBlock width="78%" height="10px" /><SkeletonBlock width="64%" height="10px" /></div>)}
      </aside>
      <section className="loading-main" aria-hidden="true">
        <header className="loading-topbar"><SkeletonBlock width="150px" height="8px" /><div><SkeletonBlock width="30px" height="30px" radius="7px" /><SkeletonBlock width="30px" height="30px" radius="7px" /></div></header>
        <div className="loading-content">
          <div className="loading-heading"><SkeletonBlock width="130px" height="7px" /><SkeletonBlock width="min(360px, 75%)" height="34px" /><SkeletonBlock width="min(520px, 90%)" height="10px" /></div>
          <div className="loading-metrics">{[1, 2, 3, 4].map((item) => <div className="loading-card" key={item}><SkeletonBlock width="55%" height="7px" /><SkeletonBlock width="42%" height="25px" /><SkeletonBlock width="68%" height="7px" /></div>)}</div>
          <div className="loading-panels"><div className="loading-card loading-panel-large"><SkeletonBlock width="32%" height="9px" /><SkeletonBlock width="74%" height="23px" /><SkeletonBlock width="92%" height="9px" /><SkeletonBlock width="85%" height="9px" /><SkeletonBlock width="130px" height="34px" /></div><div className="loading-card loading-panel-small"><SkeletonBlock width="55%" height="9px" />{[1, 2, 3].map((item) => <SkeletonBlock key={item} height="42px" radius="7px" />)}</div></div>
        </div>
      </section>
    </main>
  );
}

export function CompoundLoadingSkeleton() {
  return <section className="card compound-result loading-compound" role="status" aria-label="Loading compound details">
    <span className="sr-only">Searching compound database…</span>
    <div className="loading-compound-head"><div><SkeletonBlock width="86px" height="8px" /><SkeletonBlock width="220px" height="22px" /><SkeletonBlock width="170px" height="9px" /></div><SkeletonBlock width="72px" height="24px" radius="20px" /></div>
    <div className="loading-compound-grid"><SkeletonBlock height="250px" radius="9px" /><div className="loading-properties">{[1, 2, 3, 4, 5, 6].map((item) => <div key={item}><SkeletonBlock width="44%" height="7px" /><SkeletonBlock width="82%" height="12px" /></div>)}</div></div>
  </section>;
}
