import { useMemo, useState } from 'react';
import { ArrowRight, Atom, Beaker, Calculator, FlaskConical, Table2, Workflow, ChartNoAxesCombined, Sigma, Activity, Thermometer, MessageCircle, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { elements } from '../data/elements';
import { MetricCard, PageHeader } from '../components/layout/AppShell';

const seoGuides = [
  { href: '/tools/chemical-equation-balancer/', title: 'Chemical equation balancing' },
  { href: '/tools/molecular-weight-calculator/', title: 'Molecular weight' },
  { href: '/tools/chemistry-calculator/', title: 'Chemistry calculations' },
  { href: '/tools/thermodynamics-calculator/', title: 'Thermodynamics' },
  { href: '/tools/chemical-equilibrium-calculator/', title: 'Chemical equilibrium' },
  { href: '/tools/chemical-kinetics-calculator/', title: 'Chemical kinetics' },
  { href: '/tools/ftir-spectrum-analyzer/', title: 'FTIR spectrum analysis' },
  { href: '/tools/nmr-spectrum-analyzer/', title: 'NMR spectrum analysis' },
  { href: '/tools/molecular-structure-viewer/', title: 'Molecular structure viewer' }
];
const quickTools = [
  { to:'/formula', icon:Calculator, title:'Formula calculator', note:'Composition · molar mass', keywords:'formula molar mass composition calculator' },
  { to:'/analytical-calculator', icon:ChartNoAxesCombined, title:'Analytical calculator', note:'Chemistry · statistics · plots', keywords:'analytical statistics data plots titration' },
  { to:'/symmetry', icon:Sigma, title:'Symmetry calculator', note:'Point groups · representations · 3D', keywords:'symmetry point group representations' },
  { to:'/reactions', icon:Workflow, title:'Reaction laboratory', note:'Balance · products · mechanisms', keywords:'reaction equation balance stoichiometry mechanism' },
  { to:'/visualizer', icon:Atom, title:'Molecular visualizer', note:'2D · 3D structures', keywords:'molecule structure smiles sdf 3d' },
  { to:'/compounds', icon:Beaker, title:'Compound explorer', note:'PubChem · properties · identifiers', keywords:'compound pubchem search properties smiles inchi' },
  { to:'/periodic-table', icon:Table2, title:'Periodic table', note:'Elements · atomic properties', keywords:'elements periodic atomic number mass' },
  { to:'/spectroscopy', icon:Activity, title:'Spectroscopy studio', note:'FTIR · UV-Vis · NMR', keywords:'spectroscopy ftir uv vis nmr spectrum peaks' },
  { to:'/thermodynamics', icon:Thermometer, title:'Thermodynamics studio', note:'Enthalpy · equilibrium · kinetics', keywords:'thermodynamics thermochemistry enthalpy equilibrium kinetics gibbs' },
  { to:'/ai-chat', icon:MessageCircle, title:'AI chat room', note:'Scientific questions · research support', keywords:'ai chat assistant research explanation' }
];
export function Dashboard() {
  const [toolQuery, setToolQuery] = useState('');
  const filteredTools = useMemo(() => {
    const query = toolQuery.trim().toLowerCase();
    return query ? quickTools.filter(tool => (tool.title + ' ' + tool.note + ' ' + tool.keywords).toLowerCase().includes(query)) : quickTools.slice(0, 6);
  }, [toolQuery]);
  return <>
    <PageHeader eyebrow="CHEMISTRY WORKBENCH" title="Explore chemistry." description="Find a scientific tool, look up a compound, or move directly to a calculation." />
    <div className="metric-grid"><MetricCard label="ELEMENTS" value="118" note="Local reference" tone="accent" /><MetricCard label="COMPOUNDS" value="PUBCHEM" note="Search on demand" /><MetricCard label="TOOLS" value="10" note="Calculators · analysis · structures" tone="accent" /><MetricCard label="SOURCES" value="SHOWN" note="Missing values stay marked" tone="amber" /></div>
    <div className="grid-hero">
      <section className="card hero-panel"><div className="section-eyebrow">START HERE</div><h2 className="hero-title">What would you like to explore?</h2><p className="hero-description">Search by scientific task or choose a tool below.</p>
        <label className="dashboard-tool-search-label" htmlFor="dashboard-tool-search">Find a tool</label>
        <div className="search-field dashboard-tool-search"><Search size={16} aria-hidden="true" /><input id="dashboard-tool-search" className="search-input" type="search" value={toolQuery} onChange={event => setToolQuery(event.target.value)} placeholder="e.g. molar mass, NMR, equilibrium" autoComplete="off" aria-describedby="dashboard-search-help" /></div>
        <p className="dashboard-search-help" id="dashboard-search-help">Search tool names, methods, or scientific terms.</p>
        <div className="hero-actions"><Link className="btn btn-primary" to="/formula">Open formula calculator <ArrowRight size={14} /></Link></div>
      </section>
      <section className="card quick-panel"><div className="card-title-row"><div><div className="card-kicker">TOOL DIRECTORY</div><div className="card-title">Scientific tools</div></div><FlaskConical size={18} color="var(--accent)" /></div>
        <p className="dashboard-results-count" role="status" aria-live="polite">{toolQuery.trim() ? filteredTools.length + ' matching tools' : 'Popular tools'}</p>
        <div className="quick-list">{filteredTools.map(({ to, icon: Icon, title, note }) => <Link to={to} className="quick-link" key={to}><div className="quick-icon"><Icon size={15} aria-hidden="true" /></div><div><strong>{title}</strong><span>{note}</span></div><ArrowRight size={14} aria-hidden="true" className="quick-link-arrow" /></Link>)}
          {filteredTools.length === 0 && <div className="empty-state dashboard-no-results"><Search size={18} /><strong>No matching tools</strong><p>Try a broader term such as “chemistry”, “spectrum”, or “calculator”.</p><button type="button" className="btn btn-quiet" onClick={() => setToolQuery('')}>Clear search</button></div>}
        </div>
      </section>
    </div>
    <section className="card card-pad seo-guide-panel" aria-labelledby="seo-guides-title">
      <div className="card-title-row"><div><div className="card-kicker">LEARNING GUIDES</div><h2 className="card-title" id="seo-guides-title">Explore chemistry topics</h2></div></div>
      <nav className="seo-guide-grid" aria-label="Chemistry tool guides">{seoGuides.map(guide => <a href={guide.href} key={guide.href}>{guide.title}<ArrowRight size={13} aria-hidden="true" /></a>)}</nav>
    </section>
    <div className="grid-two" style={{ marginTop:20 }}>
      <section className="card periodic-card"><div className="card-title-row"><div><div className="card-kicker">ATOMIC INDEX / 118</div><div className="card-title">Periodic table preview</div></div><Link className="text-link" to="/periodic-table">Open table <ArrowRight size={13} /></Link></div><div className="periodic-preview">{elements.map(element => <Link to="/periodic-table" className={'element-tile cat-' + element.category.replaceAll(' ','-')} key={element.symbol} title={element.name + ' · ' + element.atomicNumber} aria-label={element.name + ', atomic number ' + element.atomicNumber}><span className="atomic">{element.atomicNumber}</span><span className="symbol">{element.symbol}</span><span className="tile-name">{element.name}</span></Link>)}</div><div className="legend" style={{ marginTop:15 }}><span className="legend-item"><i className="legend-dot" style={{ background:'#c7f36b' }} />transition metal</span><span className="legend-item"><i className="legend-dot" style={{ background:'#e5bf65' }} />alkali / earth</span><span className="legend-item"><i className="legend-dot" style={{ background:'#ca99ff' }} />noble gas</span></div></section>
      <section className="card card-pad"><div className="card-title-row"><div><div className="card-kicker">TRY AN EXAMPLE</div><div className="card-title">A familiar reaction</div></div><Table2 size={17} color="var(--accent)" /></div><div className="data-list"><div className="data-field"><div className="data-label">Formula</div><div className="data-value mono">Ca(OH)₂</div></div><div className="data-field"><div className="data-label">Reaction</div><div className="data-value mono">CH₄ + Cl₂ → CH₃Cl + HCl</div></div></div></section>
    </div>
  </>;
}
