import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleAlert, Copy, ExternalLink, Search, ZoomIn, ZoomOut } from 'lucide-react';
import { parseFormula } from '../../chemistry/formula';

declare global { interface Window { $3Dmol?: { createViewer: (element: HTMLElement, options: Record<string, unknown>) => any }; initRDKitModule?: () => Promise<any> } }

const externalScriptLoads = new Map<string, Promise<void>>();
function loadExternalScript(src: string): Promise<void> {
  const existing = externalScriptLoads.get(src);
  if (existing) return existing;
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`) ?? document.createElement('script');
    if (script.dataset.loaded === 'true') { resolve(); return; }
    const onLoad = () => { script.dataset.loaded = 'true'; resolve(); };
    const onError = () => { externalScriptLoads.delete(src); reject(new Error(`Failed to load ${src}`)); };
    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener('error', onError, { once: true });
    if (!script.src) {
      script.src = src;
      script.async = true;
      if (src.includes('rdkit')) script.crossOrigin = 'anonymous';
      document.head.appendChild(script);
    }
  });
  externalScriptLoads.set(src, promise);
  return promise;
}

export function Provenance({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'accent' | 'amber' }) { return <span className={`provenance provenance-${tone}`}><span className="provenance-dot" />{children}</span>; }
export function CopyButton({ value }: { value: string }) { const [copied, setCopied] = useState(false); return <button className="copy-button" onClick={() => { navigator.clipboard?.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1200); }} title="Copy value"><Copy size={13} />{copied ? 'COPIED' : 'COPY'}</button>; }
export function Unavailable({ label = 'Unavailable' }: { label?: string }) { return <span className="unavailable">{label}</span>; }
export function Notice({ children, tone = 'amber' }: { children: React.ReactNode; tone?: 'amber' | 'info' }) { return <div className={`notice notice-${tone}`}><CircleAlert size={16} /> <span>{children}</span></div>; }

const atomColors: Record<string, string> = { C: '#d9e1da', H: '#f0f5f0', O: '#ff8275', N: '#81a9ff', S: '#e3c665', Cl: '#83d994', F: '#95e5c0', Na: '#b9a0ff', K: '#c79bff', Ca: '#a8cfef' };
export function MoleculeStage({ formula, smiles, imageUrl, sdf, mode = '3d', source = 'Generated from formula', compact = false }: { formula: string; smiles?: string; imageUrl?: string; sdf?: string; mode?: '2d' | '3d'; source?: string; compact?: boolean }) {
  const [scale, setScale] = useState(1); const [zoomLevel, setZoomLevel] = useState(0); const [using3dMol, setUsing3dMol] = useState(false); const [rdkitSvg, setRdkitSvg] = useState(''); const viewerRef = useRef<HTMLDivElement>(null); const viewerInstance = useRef<any>(null);
  const adjustZoom = (direction: -1 | 1) => {
    if (mode === '3d' && viewerInstance.current) {
      const next = Math.max(-4, Math.min(4, zoomLevel + direction));
      if (next === zoomLevel) return;
      viewerInstance.current.zoom(direction > 0 ? 1.25 : 0.8, 0);
      viewerInstance.current.render();
      setZoomLevel(next);
      return;
    }
    setScale((value) => Math.max(.75, Math.min(1.5, value + direction * .1)));
  };
  const composition = useMemo(() => { try { return parseFormula(formula).composition; } catch { return {}; } }, [formula]);
  useEffect(() => {
    if (mode !== '3d' || !sdf || !viewerRef.current) { setUsing3dMol(false); return; }
    let viewer: any;
    let disposed = false;
    setUsing3dMol(false);
    loadExternalScript('https://cdn.jsdelivr.net/npm/3dmol@2.5.5/build/3Dmol-min.js').then(() => {
      if (disposed || !viewerRef.current || !window.$3Dmol) return;
      try {
        // 3Dmol.js expects a concrete color value; CSS `transparent` is not supported.
        viewer = window.$3Dmol.createViewer(viewerRef.current, { backgroundColor: '#171b17', lowerZoomLimit: 2, upperZoomLimit: 180 });
        viewerInstance.current = viewer;
        viewer.addModel(sdf, 'sdf'); viewer.setStyle({}, { stick: { radius: 0.14 }, sphere: { scale: 0.28 } }); viewer.zoomTo(); viewer.render();
        if (!disposed) { setZoomLevel(0); setUsing3dMol(true); }
      } catch {
        viewerInstance.current = null;
        viewer?.clear?.();
        setUsing3dMol(false);
      }
    }).catch(() => setUsing3dMol(false));
    return () => {
      disposed = true;
      if (viewerInstance.current === viewer) viewerInstance.current = null;
      viewer?.clear?.();
    };
  }, [mode, sdf]);
  useEffect(() => {
    let cancelled = false;
    setRdkitSvg('');
    if (mode !== '2d' || !smiles) return;
    loadExternalScript('https://unpkg.com/@rdkit/rdkit@2026.9.3/dist/RDKit_minimal.js')
      .then(() => window.initRDKitModule?.())
      .then((RDKit) => {
        if (cancelled || !RDKit) return;
        const mol = RDKit.get_mol(smiles);
        if (!mol) return;
        setRdkitSvg(mol.get_svg());
        mol.delete();
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [mode, smiles]);
  const rendererLabel = using3dMol ? '3D structure' : mode === '2d' && rdkitSvg ? '2D structure' : mode === '2d' && imageUrl ? '2D reference' : source;
  return <div className={`molecule-stage ${compact ? 'is-compact' : ''} mode-${mode}`}>
    <div className="molecule-toolbar"><div className="molecule-mode"><span className={mode === '2d' ? 'active' : ''}>2D</span><span className={mode === '3d' ? 'active' : ''}>3D</span></div><div className="molecule-controls"><button onClick={() => adjustZoom(-1)} aria-label="Zoom out"><ZoomOut size={13} /></button><button onClick={() => adjustZoom(1)} aria-label="Zoom in"><ZoomIn size={13} /></button></div></div>
    <div className="molecule-viewport" style={{ transform: mode === '3d' ? undefined : `scale(${scale})` }}>
      {mode === '2d' && rdkitSvg ? <div className="molecule-rdkit" dangerouslySetInnerHTML={{ __html: rdkitSvg }} aria-label={`RDKit 2D structure for ${formula}`} /> : mode === '2d' && imageUrl ? <img className="molecule-image" src={imageUrl} alt={`2D molecular structure for ${formula}`} width={320} height={240} loading="lazy" decoding="async" /> : mode === '3d' && sdf ? <div ref={viewerRef} className="mol3d-viewer" role="region" aria-label={`Interactive 3D conformer for ${formula}`} /> : <div className="composition-illustration" aria-label={`Element composition for ${formula}; no molecular connectivity shown`}><strong>{formula}</strong><span>Element composition</span><div>{Object.entries(composition).map(([symbol, count]) => <span className="composition-chip" key={symbol}><i style={{ background: atomColors[symbol] ?? '#a9b5ad' }} />{symbol}<small>×{count}</small></span>)}</div></div>}
      
    </div>
    <div className="molecule-footer"><span className="mono">{formula}</span><span>{rendererLabel}</span></div>
  </div>;
}

export function DataField({ label, value, copyable = false }: { label: string; value?: string; copyable?: boolean }) { return <div className="data-field"><div className="data-label">{label}</div><div className="data-value">{value ? <>{value}{copyable && <CopyButton value={value} />}</> : <Unavailable />}</div></div>; }
export function EmptyState({ title, description, icon: Icon = Search }: { title: string; description: string; icon?: typeof Search }) { return <div className="empty-state"><Icon size={18} /><strong>{title}</strong><p>{description}</p></div>; }
export function ExternalLinkButton({ href, children }: { href: string; children: React.ReactNode }) { return <a className="text-link" href={href} target="_blank" rel="noreferrer">{children}<ExternalLink size={13} /></a>; }
