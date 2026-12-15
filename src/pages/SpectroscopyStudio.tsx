import { useMemo, useRef, useState } from 'react';
import { Activity, BarChart3, FileUp, FlaskConical, Info, Upload, X } from 'lucide-react';
import { PageHeader } from '../components/layout/AppShell';

type Technique = 'FTIR' | 'UV-Vis' | '¹H NMR' | '¹³C NMR' | 'Mass spectrometry';
type Point = { x: number; y: number };
const techniques: Technique[] = ['FTIR', 'UV-Vis', '¹H NMR', '¹³C NMR', 'Mass spectrometry'];
function parseSpectrum(text: string): Point[] {
  return text.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).flatMap(line => {
    const cells = line.split(/[;,\t ]+/);
    if (cells.length < 2) return [];
    const x = Number(cells[0]); const y = Number(cells[1]);
    return Number.isFinite(x) && Number.isFinite(y) ? [{ x, y }] : [];
  }).sort((a, b) => a.x - b.x);
}
export function SpectroscopyStudio() {
  const [technique, setTechnique] = useState<Technique>('FTIR');
  const [raw, setRaw] = useState(''); const [fileName, setFileName] = useState('');
  const [error, setError] = useState(''); const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const points = useMemo(() => parseSpectrum(raw), [raw]);
  const xUnit = technique === 'FTIR' ? 'cm⁻¹' : technique.includes('NMR') ? 'ppm' : technique === 'UV-Vis' ? 'nm' : 'm/z';
  async function importFile(file?: File) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setError('File exceeds the 10 MB limit.'); return; }
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'txt', 'dat', 'xy'].includes(ext ?? '')) { setError('This import stage supports CSV, TXT, DAT and XY files with two numeric columns. JCAMP-DX is planned for a later stage.'); return; }
    const text = await file.text();
    if (parseSpectrum(text).length < 3) { setError('At least three numeric X/Y data pairs are required.'); return; }
    setRaw(text); setFileName(file.name); setError('');
  }
  function clear() { setRaw(''); setFileName(''); setError(''); if (fileRef.current) fileRef.current.value = ''; }
  return <div className="spectroscopy-page">
    <PageHeader eyebrow="ANALYTICAL WORKSPACE" title="Spectroscopy Studio" description="Import experimental spectra, inspect numerical data and prepare it for analysis." action={<span className="spectroscopy-status"><i/> PHASE 1 · DATA INTAKE</span>} />
    <div className="spectroscopy-techniques" role="tablist" aria-label="Spectroscopy technique">{techniques.map(t => <button key={t} role="tab" aria-selected={technique === t} className={technique === t ? 'active' : ''} onClick={() => setTechnique(t)}>{t}</button>)}</div>
    <div className="spectroscopy-intro card"><Activity size={20}/><div><strong>{technique} workspace</strong><p>{technique === 'FTIR' ? 'Infrared wavenumber and signal intensity.' : technique === 'UV-Vis' ? 'Absorbance or transmittance against wavelength.' : technique.includes('NMR') ? 'Chemical-shift data for NMR analysis.' : 'Mass-to-charge ratio against ion intensity.'}</p></div></div>
    <div className="spectroscopy-grid">
      <section className="card spectroscopy-panel">
        <div className="spectroscopy-heading"><div><span className="section-eyebrow">01 / IMPORT</span><h2>Upload spectrum data</h2></div><FileUp size={18}/></div>
        <input ref={fileRef} hidden type="file" accept=".csv,.txt,.dat,.xy" onChange={e => void importFile(e.target.files?.[0])}/>
        <button className={`spectroscopy-dropzone ${dragging ? 'dragging' : ''}`} onClick={() => fileRef.current?.click()} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); void importFile(e.dataTransfer.files?.[0]); }}>
          <Upload size={23}/><strong>Drop a spectrum file here</strong><span>or click to browse your device</span><small>CSV · TXT · DAT · XY · Maximum 10 MB</small>
        </button>
        {error && <p className="spectroscopy-error" role="alert">{error}</p>}
        {fileName && <div className="spectroscopy-file"><FileUp size={15}/><span>{fileName}</span><button onClick={clear} aria-label="Remove file"><X size={15}/></button></div>}
        <p className="spectroscopy-note"><Info size={15}/> Two numeric columns are required: X coordinate and Y intensity. Header rows are allowed. Original values are preserved.</p>
        <label htmlFor="spectrum-data">Or paste X/Y data</label>
        <textarea id="spectrum-data" rows={7} value={raw} onChange={e => { setRaw(e.target.value); setFileName('Pasted spectrum data'); setError(''); }} placeholder={'Wavenumber,Transmittance\n4000,98.2\n3990,97.8\n3980,96.5'}/>
        <div className="spectroscopy-actions"><button className="secondary-button" onClick={clear} disabled={!raw}>Clear data</button><span>{points.length.toLocaleString()} valid points</span></div>
      </section>
      <section className="card spectroscopy-panel">
        <div className="spectroscopy-heading"><div><span className="section-eyebrow">02 / VALIDATION</span><h2>Data preview</h2></div><BarChart3 size={18}/></div>
        {points.length ? <><div className="spectroscopy-metrics"><div><span>DATA POINTS</span><strong>{points.length.toLocaleString()}</strong></div><div><span>X RANGE ({xUnit})</span><strong>{points[0].x} – {points.at(-1)?.x}</strong></div><div><span>Y RANGE</span><strong>{Math.min(...points.map(p => p.y)).toPrecision(4)} – {Math.max(...points.map(p => p.y)).toPrecision(4)}</strong></div></div><div className="spectroscopy-table-wrap"><table><thead><tr><th>#</th><th>X ({xUnit})</th><th>Y</th></tr></thead><tbody>{points.slice(0, 10).map((p, i) => <tr key={i}><td>{i + 1}</td><td>{p.x}</td><td>{p.y}</td></tr>)}</tbody></table></div><p className="spectroscopy-success"><FlaskConical size={15}/> Data parsed. Interactive plotting is the next segment.</p></> : <div className="spectroscopy-empty"><BarChart3 size={28}/><strong>No spectrum loaded</strong><span>Upload a file or paste X/Y values to preview the data.</span></div>}
      </section>
    </div>
    <section className="card spectroscopy-roadmap"><span className="section-eyebrow">IMPLEMENTATION ROADMAP</span><h2>Development progress</h2><div className="spectroscopy-progress"><div><span style={{width:'12.5%'}}/></div><strong>1 / 8 segments · 12.5%</strong></div><ol><li className="done">Workspace and data intake</li><li>Interactive spectrum visualization</li><li>Peak detection and annotations</li><li>Signal processing tools</li><li>FTIR and UV-Vis interpretation</li><li>NMR analysis</li><li>Reference matching and AI assistant</li><li>Reports, persistence and QA</li></ol></section>
  </div>;
}