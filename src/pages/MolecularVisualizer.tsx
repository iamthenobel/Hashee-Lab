import { FormEvent, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Atom, Search } from 'lucide-react';
import { searchCompound } from '../api';
import { DataField, MoleculeStage, Notice, Provenance } from '../components/shared/ScientificUI';
import { PageHeader } from '../components/layout/AppShell';

export function MolecularVisualizer() {
  const [query, setQuery] = useState('caffeine'); const [submitted, setSubmitted] = useState('caffeine'); const [mode, setMode] = useState<'2d'|'3d'>('3d');
  const result = useQuery({ queryKey:['visual-compound', submitted], queryFn:() => searchCompound(submitted), enabled:Boolean(submitted) });
  const submit = (event: FormEvent) => { event.preventDefault(); if (query.trim()) setSubmitted(query.trim()); };
  const formula = result.data?.formula || 'C8H10N4O2';
  return <><PageHeader eyebrow="STRUCTURES" title="Molecular visualizer" description="Search and explore a molecule in 2D or 3D." />
    <section className="card input-panel" style={{ marginBottom:20 }}><form onSubmit={submit} style={{ display:'flex', gap:8 }}><div className="search-field" style={{ flex:1 }}><Search size={15} aria-hidden="true" /><input aria-label="Search compound to visualize" className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a compound to visualize" /></div><button className="btn btn-primary" type="submit">Load structure <Atom size={14} aria-hidden="true" /></button></form></section>
    {result.isError && <div style={{ marginBottom:20 }}><Notice>Structure lookup failed. Check the compound name and try again.</Notice></div>}
    <div className="visualizer-layout"><section className="card visualizer-panel"><div className="card-title-row"><div><div className="card-kicker">STRUCTURE</div><div className="card-title">{result.data?.iupacName || submitted}</div></div><div className="molecule-mode"><button className={`chip ${mode === '2d' ? 'active' : ''}`} onClick={() => setMode('2d')}>2D</button><button className={`chip ${mode === '3d' ? 'active' : ''}`} onClick={() => setMode('3d')}>3D</button></div></div><MoleculeStage formula={formula} smiles={result.data?.canonicalSmiles} imageUrl={result.data?.imageUrl} sdf={result.data?.sdf} mode={mode} source={mode === '2d' ? 'Structure unavailable' : '3D structure unavailable'} /></section><aside className="card card-pad"><div className="card-title-row"><div><div className="card-kicker">COMPOUND</div><div className="card-title">{formula}</div></div><Provenance>{result.data?.source === 'PubChem' ? 'PUBCHEM' : 'LOCAL'}</Provenance></div><div className="data-list"><DataField label="Formula" value={formula} /><DataField label="Canonical SMILES" value={result.data?.canonicalSmiles} copyable /><DataField label="Coordinates" value={result.data?.coordinates === 'PubChem conformer' ? 'Available' : undefined} /></div></aside></div>
  </>;
}
