import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Table2, X } from 'lucide-react';
import { elementCategories, elements as localElements, elementMatches, type ElementRecord } from '../data/elements';
import { fetchElements } from '../api';
import { DataField, Provenance } from '../components/shared/ScientificUI';
import { PageHeader } from '../components/layout/AppShell';

const categoryColors: Record<string, string> = {
  'alkali metal': '#ff6b6b', 'alkaline earth metal': '#ffad5a', 'transition metal': '#f0ce45',
  'post-transition metal': '#a8d94a', metalloid: '#45c89a', nonmetal: '#35bfd0',
  halogen: '#559cff', 'noble gas': '#aa7af0', lanthanide: '#ed79b8', actinide: '#dc70ed'
};

function tileStyle(element: ElementRecord) {
  const position = element.atomicNumber <= 2 ? element.atomicNumber === 1 ? { '--column':1, '--row':1 } : { '--column':18, '--row':1 } : element.group ? { '--column':element.group, '--row':element.period } : { '--column': element.atomicNumber >= 89 ? (element.atomicNumber - 88) : (element.atomicNumber - 56), '--row':element.atomicNumber >= 89 ? 11 : 10 };
  return { ...position, '--element-color': categoryColors[element.category] } as React.CSSProperties;
}

export function PeriodicTable() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<ElementRecord | null>(null);
  const [elementData, setElementData] = useState<ElementRecord[]>(localElements);
  useEffect(() => { let active = true; fetchElements().then((data) => { if (active && data.length === 118) { setElementData(data); setSelected((current) => current ? data[current.atomicNumber - 1] ?? current : null); } }).catch(() => undefined); return () => { active = false; }; }, []);
  const panelRef = useRef<HTMLElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const filtered = useMemo(() => elementData.filter((element) => (category === 'all' || element.category === category) && elementMatches(element, query)), [query, category, elementData]);

  const moveSelection = (delta: -1 | 1) => {
    if (!selected) return;
    setSelected(elementData[(selected.atomicNumber - 1 + delta + elementData.length) % elementData.length]);
  };

  useEffect(() => {
    if (!selected) { returnFocusRef.current?.focus(); returnFocusRef.current = null; return; }
    panelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
      if (event.key === 'ArrowLeft') { event.preventDefault(); moveSelection(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); moveSelection(1); }
      if (event.key === 'Tab') {
        const focusable = panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!focusable?.length) return;
        const first = focusable[0]; const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  const onTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    const touch = event.changedTouches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };
  const onTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) moveSelection(dx < 0 ? 1 : -1);
  };

  return <>
    <PageHeader eyebrow="ATOMIC INDEX / 118 RECORDS" title="Periodic table" description="Search and select an element to inspect its properties." action={<Provenance tone="accent">PUBCHEM · NIH DATA</Provenance>} />
    <div className="periodic-layout"><section className="card periodic-main periodic-card">
      <div className="filter-row" style={{ marginBottom:18 }}><div className="search-field" style={{ flex:'1 1 230px' }}><Search size={15} aria-hidden="true" /><input aria-label="Search elements by name, symbol, or atomic number" className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, symbol, or atomic number" /></div><label className="sr-only" htmlFor="element-category">Filter by element category</label><select id="element-category" className="select-input" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{elementCategories.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
      <div className="card-title-row"><div className="card-kicker">{filtered.length} ELEMENTS</div><div className="legend category-legend">{elementCategories.map((item) => <span className="legend-item" key={item}><i className="legend-dot" style={{ background:categoryColors[item] }} />{item}</span>)}</div></div>
      <div className="periodic-scroll"><div className="periodic-grid">{filtered.filter((element) => !['lanthanide','actinide'].includes(element.category)).map((element) => <button key={element.symbol} className={`element-tile cat-${element.category.replaceAll(' ','-')} ${selected?.symbol === element.symbol ? 'is-selected' : ''}`} style={tileStyle(element)} onClick={(event) => { returnFocusRef.current = event.currentTarget; setSelected(element); }} aria-label={`${element.name}, atomic number ${element.atomicNumber}`}><span className="atomic">{element.atomicNumber}</span><span className="symbol">{element.symbol}</span><span className="tile-name">{element.name}</span></button>)}</div><div className="f-block-row">{filtered.filter((item) => ['lanthanide','actinide'].includes(item.category)).map((element) => <button key={element.symbol} className={`element-tile cat-${element.category} ${selected?.symbol === element.symbol ? 'is-selected' : ''}`} style={tileStyle(element)} onClick={(event) => { returnFocusRef.current = event.currentTarget; setSelected(element); }} aria-label={`${element.name}, atomic number ${element.atomicNumber}`}><span className="atomic">{element.atomicNumber}</span><span className="symbol">{element.symbol}</span><span className="tile-name">{element.name}</span></button>)}</div></div>
    </section></div>
    {selected && <div className="element-modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
      <aside ref={panelRef} className="card detail-panel element-modal" role="dialog" aria-modal="true" aria-labelledby="element-modal-title" tabIndex={-1} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="element-modal-top"><div className="card-kicker">ELEMENT {selected.atomicNumber} OF 118</div><div className="element-modal-actions"><button className="element-nav-button" onClick={() => moveSelection(-1)} aria-label="Previous element"><ChevronLeft size={17} /></button><button className="element-nav-button" onClick={() => moveSelection(1)} aria-label="Next element"><ChevronRight size={17} /></button><button className="element-nav-button" onClick={() => setSelected(null)} aria-label="Close element details"><X size={16} /></button></div></div>
        <div className="element-detail-symbol" style={{ color:categoryColors[selected.category] }}>{selected.symbol}</div><h2 id="element-modal-title" className="element-detail-name">{selected.name}</h2><div className="element-detail-meta">ATOMIC NUMBER {selected.atomicNumber} · PERIOD {selected.period} · GROUP {selected.group ?? 'F-BLOCK'}</div><div className="element-category-pill" style={{ '--element-color':categoryColors[selected.category] } as React.CSSProperties}>{selected.category}</div><div style={{ marginTop:14 }}><Provenance tone="accent">{selected.source === 'PubChem' ? 'PUBCHEM · NIH' : 'LOCAL FALLBACK'}</Provenance></div>
        <div className="detail-section"><div className="data-list"><DataField label="Atomic mass" value={`${selected.atomicMass} u`} /><DataField label="Category" value={selected.category} /><DataField label="Electron configuration" value={selected.electronConfiguration} /><DataField label="Electronegativity (Pauling)" value={selected.electronegativity} /><DataField label="Oxidation states" value={selected.oxidationStates} /><DataField label="Atomic radius" value={selected.atomicRadius} /><DataField label="First ionization energy" value={selected.ionizationEnergy} /><DataField label="Electron affinity" value={selected.electronAffinity} /></div></div>
        <div className="detail-section"><div className="card-kicker" style={{ marginBottom:13 }}>PHYSICAL / DISCOVERY</div><div className="data-list"><DataField label="Melting point" value={selected.meltingPoint} /><DataField label="Boiling point" value={selected.boilingPoint} /><DataField label="Density" value={selected.density} /><DataField label="Standard state" value={selected.standardState} /><DataField label="Year discovered" value={selected.yearDiscovered} /><DataField label="Discovery note" value={selected.discovery} /></div></div>
        <div className="element-modal-foot"><button className="btn btn-quiet" onClick={() => moveSelection(-1)}><ChevronLeft size={15} /> Previous</button><span>Use ← → or swipe</span><button className="btn btn-quiet" onClick={() => moveSelection(1)}>Next <ChevronRight size={15} /></button></div>
      </aside>
    </div>}
  </>;
}
