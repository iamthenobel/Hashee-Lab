import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Activity, BarChart3, FileUp, FlaskConical, Info, Upload, X, ZoomIn, ZoomOut, RotateCcw, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { PageHeader } from '../components/layout/AppShell';
import { analyzeSpectrum } from '../api';
import type { SpectroscopyAdvice } from '../api';

type Technique = 'FTIR' | 'UV-Vis' | '¹H NMR' | '¹³C NMR' | 'Mass spectrometry';
type Point = { x: number; y: number };
type Peak = Point & { index: number; kind: 'maximum' | 'minimum' };
export function detectPeaks(points: Point[], kind: 'maximum' | 'minimum', threshold: number): Peak[] {
  if (points.length < 3) return [];
  const values = points.map(p => p.y);
  const low = Math.min(...values), high = Math.max(...values);
  const cutoff = (high - low) * threshold / 100;
  const candidates: Peak[] = [];
  for (let i = 1; i < points.length - 1; i++) {
    const current = points[i].y, before = points[i - 1].y, after = points[i + 1].y;
    const isExtreme = kind === 'maximum' ? current >= before && current > after : current <= before && current < after;
    const prominence = kind === 'maximum' ? current - low : high - current;
    if (isExtreme && prominence >= cutoff) candidates.push({ ...points[i], index: i, kind });
  }
  const selected: Peak[] = [];
  for (const peak of candidates) {
    const last = selected[selected.length - 1];
    if (!last || peak.index - last.index >= 3) selected.push(peak);
    else {
      const stronger = kind === 'maximum' ? peak.y > last.y : peak.y < last.y;
      if (stronger) selected[selected.length - 1] = peak;
    }
  }
  return selected;
}

type FTIRBand = { label: string; min: number; max: number; note: string };
const ftirBands: FTIRBand[] = [
  { label: 'O–H stretch (alcohol / phenol)', min: 3200, max: 3600, note: 'Usually broad; hydrogen bonding affects shape and position.' },
  { label: 'O–H stretch (carboxylic acid)', min: 2500, max: 3300, note: 'Very broad; overlaps C–H stretches.' },
  { label: 'N–H stretch', min: 3300, max: 3500, note: 'Primary amines may show two bands; secondary amines one.' },
  { label: '≡C–H stretch', min: 3260, max: 3300, note: 'Sharp band characteristic of terminal alkynes.' },
  { label: '=C–H stretch (alkene / aromatic)', min: 3000, max: 3100, note: 'Typically just above 3000 cm⁻¹.' },
  { label: 'C–H stretch (alkane)', min: 2850, max: 3000, note: 'Common aliphatic C–H stretching region.' },
  { label: 'C≡N stretch (nitrile)', min: 2210, max: 2260, note: 'Often a distinct, relatively sharp absorption.' },
  { label: 'C≡C stretch (alkyne)', min: 2100, max: 2260, note: 'Can be weak or absent for symmetrical alkynes.' },
  { label: 'C=O stretch (carbonyl)', min: 1650, max: 1800, note: 'Position varies with functional group and conjugation.' },
  { label: 'C=C stretch (alkene)', min: 1600, max: 1680, note: 'May be weak; interpret with other evidence.' },
  { label: 'Aromatic ring vibrations', min: 1450, max: 1600, note: 'Often multiple bands; confirm with fingerprint features.' },
  { label: 'NO₂ asymmetric stretch', min: 1500, max: 1570, note: 'Pair with the symmetric nitro stretch.' },
  { label: 'NO₂ symmetric stretch', min: 1300, max: 1370, note: 'Pair with the asymmetric nitro stretch.' },
  { label: 'C–O stretch', min: 1000, max: 1300, note: 'Common in alcohols, ethers, esters and related groups.' },
  { label: 'C–Cl stretch', min: 600, max: 800, note: 'Fingerprint region; use supporting evidence.' },
];
function findFtirAssignments(features: Peak[]): { band: FTIRBand; feature: Peak }[] {
  return features.flatMap(feature => ftirBands.filter(band => feature.x >= band.min && feature.x <= band.max).map(band => ({ band, feature })));
}

type NMRShift = { label: string; min: number; max: number; note: string };
const protonShifts: NMRShift[] = [
  { label: 'Alkyl (sp³ C–H)', min: 0.5, max: 2.0, note: 'Typical saturated alkyl protons; substitution and anisotropy shift signals.' },
  { label: 'Allylic / benzylic / α-carbonyl', min: 1.8, max: 3.2, note: 'Deshielded by adjacent π systems or electron-withdrawing groups.' },
  { label: 'C–H attached to O, N or halogen', min: 3.0, max: 4.5, note: 'Heteroatom-adjacent protons; solvent and structure matter.' },
  { label: 'Alkenyl (C=C–H)', min: 4.5, max: 6.5, note: 'Vinylic proton region.' },
  { label: 'Aromatic', min: 6.0, max: 8.5, note: 'Aromatic proton region; substitution affects shifts.' },
  { label: 'Aldehyde', min: 9.0, max: 10.5, note: 'Often a distinctive downfield signal.' },
  { label: 'Carboxylic acid O–H', min: 10.0, max: 13.0, note: 'Often broad and strongly solvent/concentration dependent.' },
];
const carbonShifts: NMRShift[] = [
  { label: 'Alkyl sp³ carbon', min: 0, max: 50, note: 'Saturated aliphatic carbon region.' },
  { label: 'C–O / C–N / C–halogen', min: 40, max: 90, note: 'Heteroatom-substituted saturated carbons.' },
  { label: 'Alkyne carbon', min: 65, max: 95, note: 'sp-hybridized carbon region.' },
  { label: 'Alkene / aromatic carbon', min: 100, max: 160, note: 'sp² carbon region; substitution shifts signals.' },
  { label: 'Ester / amide / acid carbonyl', min: 160, max: 185, note: 'Carboxylic acid derivative carbonyl region.' },
  { label: 'Aldehyde / ketone carbonyl', min: 190, max: 220, note: 'Aldehyde and ketone carbonyl region.' },
];
function findNMRAssignments(features: Peak[], carbon: boolean): { band: NMRShift; feature: Peak }[] {
  const ranges = carbon ? carbonShifts : protonShifts;
  return features.flatMap(feature => ranges.filter(range => feature.x >= range.min && feature.x <= range.max).map(band => ({ band, feature })));
}
export function integrateNMRRegion(points: Point[], start: number, end: number): number | null {
  const low = Math.min(start, end), high = Math.max(start, end);
  const region = points.filter(point => point.x >= low && point.x <= high);
  if (region.length < 2) return null;
  const baseline = Math.min(...region.map(point => point.y));
  let area = 0;
  for (let i = 1; i < region.length; i++) {
    const dx = region[i].x - region[i - 1].x;
    area += dx * ((Math.max(0, region[i - 1].y - baseline) + Math.max(0, region[i].y - baseline)) / 2);
  }
  return Math.abs(area);
}

const techniques: Technique[] = ['FTIR', 'UV-Vis', '¹H NMR', '¹³C NMR', 'Mass spectrometry'];
function parseReferencePositions(value: string): number[] {
  return value.split(/[,;\s]+/).map(item => item.trim()).filter(Boolean).map(Number).filter(value => Number.isFinite(value)).slice(0, 80);
}
export function parseSpectrum(text: string): Point[] {
  return text.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).flatMap(line => {
    const cells = line.split(/[;,\t ]+/);
    if (cells.length < 2) return [];
    const x = Number(cells[0]); const y = Number(cells[1]);
    return Number.isFinite(x) && Number.isFinite(y) ? [{ x, y }] : [];
  }).sort((a, b) => a.x - b.x);
}
export function processSpectrum(points: Point[], baseline: 'none' | 'linear', smoothing: number, normalization: 'none' | 'max' | 'minmax'): Point[] {
  if (!points.length) return [];
  let result = points.map(point => ({ ...point }));
  if (baseline === 'linear' && result.length > 1) {
    const first = result[0], last = result[result.length - 1];
    const span = last.x - first.x;
    result = result.map(point => {
      const fraction = span === 0 ? 0 : (point.x - first.x) / span;
      return { ...point, y: point.y - (first.y + fraction * (last.y - first.y)) };
    });
  }
  if (smoothing > 1) {
    const radius = Math.floor(smoothing / 2);
    const source = result;
    result = source.map((point, index) => {
      let total = 0, count = 0;
      for (let offset = -radius; offset <= radius; offset++) {
        const sample = source[Math.max(0, Math.min(source.length - 1, index + offset))];
        total += sample.y; count++;
      }
      return { ...point, y: total / count };
    });
  }
  const values = result.map(point => point.y);
  const low = Math.min(...values), high = Math.max(...values);
  if (normalization === 'max') {
    const scale = Math.max(...values.map(value => Math.abs(value)));
    if (scale > 0) result = result.map(point => ({ ...point, y: point.y / scale }));
  } else if (normalization === 'minmax' && high > low) {
    result = result.map(point => ({ ...point, y: (point.y - low) / (high - low) }));
  }
  return result;
}
function SpectrumPlot({ points, xUnit, peaks }: { points: Point[]; xUnit: string; peaks: Peak[] }) {
  const [windowSize, setWindowSize] = useState(points.length);
  const [start, setStart] = useState(0);
  const [hover, setHover] = useState<{ index: number; px: number; py: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const visible = useMemo(() => {
    const count = Math.max(2, Math.min(points.length, windowSize));
    const offset = Math.max(0, Math.min(points.length - count, start));
    const slice = points.slice(offset, offset + count);
    const stride = Math.max(1, Math.ceil(slice.length / 1800));
    return slice.filter((_, i) => i % stride === 0 || i === slice.length - 1);
  }, [points, windowSize, start]);
  const width = 900, height = 330, left = 64, right = 22, top = 22, bottom = 48;
  const ys = visible.map(p => p.y);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const ySpan = maxY - minY || 1;
  const x0 = visible[0]?.x ?? 0, x1 = visible[visible.length - 1]?.x ?? 1;
  const xSpan = x1 - x0 || 1;
  const px = (x: number) => left + ((x - x0) / xSpan) * (width - left - right);
  const py = (y: number) => top + (1 - (y - minY) / ySpan) * (height - top - bottom);
  const path = visible.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(2)},${py(p.y).toFixed(2)}`).join(' ');
  function inspect(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const localX = ((event.clientX - rect.left) / rect.width) * width;
    const targetX = x0 + ((localX - left) / (width - left - right)) * xSpan;
    let best = 0;
    for (let i = 1; i < visible.length; i++) if (Math.abs(visible[i].x - targetX) < Math.abs(visible[best].x - targetX)) best = i;
    setHover({ index: best, px: px(visible[best].x), py: py(visible[best].y) });
  }
  const active = hover ? visible[hover.index] : null;
  function downloadPng() {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(width * 2));
    clone.setAttribute('height', String(height * 2));
    const originals = Array.from(svg.querySelectorAll('*'));
    const copies = Array.from(clone.querySelectorAll('*'));
    originals.forEach((element, index) => {
      const computed = getComputedStyle(element);
      const copy = copies[index] as SVGElement | undefined;
      if (!copy) return;
      ['fill', 'stroke', 'stroke-width', 'font-family', 'font-size', 'font-weight', 'stroke-dasharray', 'opacity'].forEach(property => {
        const value = computed.getPropertyValue(property);
        if (value) copy.style.setProperty(property, value);
      });
    });
    const computedSvg = getComputedStyle(svg);
    clone.style.background = computedSvg.backgroundColor === 'rgba(0, 0, 0, 0)' ? '#ffffff' : computedSvg.backgroundColor;
    const source = new XMLSerializer().serializeToString(clone);
    const image = new Image();
    const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' }));
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * 2; canvas.height = height * 2;
      const context = canvas.getContext('2d');
      if (context) {
        context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => { if (blob) downloadBlob(blob, 'hashee-spectrum.png'); URL.revokeObjectURL(url); }, 'image/png');
      } else URL.revokeObjectURL(url);
    };
    image.onerror = () => URL.revokeObjectURL(url);
    image.src = url;
  }
  function downloadPdf() {
    const pageWidth = 842, pageHeight = 595, plotLeft = 72, plotRight = 800, plotTop = 105, plotBottom = 500;
    const yValues = visible.map(point => point.y);
    const low = Math.min(...yValues), high = Math.max(...yValues), span = high - low || 1;
    const xMin = visible[0]?.x ?? 0, xMax = visible[visible.length - 1]?.x ?? 1, xRange = xMax - xMin || 1;
    const xPos = (x: number) => plotLeft + (x - xMin) / xRange * (plotRight - plotLeft);
    const yPos = (y: number) => plotTop + (y - low) / span * (plotBottom - plotTop);
    const commands = ['0.15 0.18 0.22 rg', 'BT /F1 18 Tf 72 550 Td (Hashee Lab - Spectrum) Tj ET',
      `BT /F1 10 Tf 72 530 Td (${pdfText(xUnit)} | ${points.length} data points) Tj ET`,
      '0.82 0.85 0.88 RG 0.7 w'];
    for (let i = 0; i <= 4; i++) {
      const y = plotBottom - i * (plotBottom - plotTop) / 4;
      commands.push(`${plotLeft} ${y.toFixed(2)} m ${plotRight} ${y.toFixed(2)} l S`);
      const value = high - i * span / 4;
      commands.push(`BT /F1 8 Tf 35 ${(y - 3).toFixed(2)} Td (${pdfText(Number(value.toPrecision(4)).toString())}) Tj ET`);
    }
    commands.push('0.25 0.29 0.34 RG 1.8 w');
    visible.forEach((point, index) => commands.push(`${xPos(point.x).toFixed(2)} ${yPos(point.y).toFixed(2)} ${index ? 'l' : 'm'}`));
    commands.push('S', '0.20 0.48 0.30 RG 1 w');
    peaks.filter(peak => peak.x >= Math.min(xMin, xMax) && peak.x <= Math.max(xMin, xMax)).forEach(peak => {
      const x = xPos(peak.x), y = yPos(peak.y), r = 3, k = 1.656854 * r;
      commands.push(`${(x+r).toFixed(2)} ${y.toFixed(2)} m ${(x+r).toFixed(2)} ${(y+k).toFixed(2)} ${(x+k).toFixed(2)} ${(y+r).toFixed(2)} ${x.toFixed(2)} ${(y+r).toFixed(2)} c ${(x-k).toFixed(2)} ${(y+r).toFixed(2)} ${(x-r).toFixed(2)} ${(y+k).toFixed(2)} ${(x-r).toFixed(2)} ${y.toFixed(2)} c ${(x-r).toFixed(2)} ${(y-k).toFixed(2)} ${(x-k).toFixed(2)} ${(y-r).toFixed(2)} ${x.toFixed(2)} ${(y-r).toFixed(2)} c ${(x+k).toFixed(2)} ${(y-r).toFixed(2)} ${(x+r).toFixed(2)} ${(y-k).toFixed(2)} ${(x+r).toFixed(2)} ${y.toFixed(2)} c S`);
    });
    commands.push(`BT /F1 9 Tf 360 55 Td (${pdfText(xUnit)}) Tj ET`);
    commands.push(`BT /F1 8 Tf 72 80 Td (${pdfText(xMin.toPrecision(5))}) Tj ET`);
    commands.push(`BT /F1 8 Tf 750 80 Td (${pdfText(xMax.toPrecision(5))}) Tj ET`);
    commands.push('BT /F1 8 Tf 72 35 Td (Hashee Lab - Spectroscopy Studio) Tj ET');
    const stream = commands.join('\n');
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
    ];
    let pdf = '%PDF-1.4\n', offsets = [0];
    objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
    const xref = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach(offset => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    downloadBlob(new Blob([pdf], { type: 'application/pdf' }), 'hashee-spectrum.pdf');
  }
  const canZoom = windowSize > 12;
  return <div className="spectroscopy-plot">
    <div className="spectroscopy-plot-toolbar">
      <span><i/> SPECTRUM · {points.length.toLocaleString()} POINTS</span>
      <div>
        <button title="Zoom out" aria-label="Zoom out" disabled={!canZoom} onClick={() => { const next = Math.min(points.length, Math.ceil(windowSize * 1.5)); setWindowSize(next); setStart(Math.min(start, points.length - next)); }}><ZoomOut size={15}/></button>
        <button title="Zoom in" aria-label="Zoom in" disabled={windowSize <= 12} onClick={() => { const next = Math.max(12, Math.floor(windowSize / 1.5)); setWindowSize(next); }}><ZoomIn size={15}/></button>
        <button title="Pan left" aria-label="Pan left" disabled={start <= 0} onClick={() => setStart(Math.max(0, start - Math.max(1, Math.floor(windowSize * .2))))}><ChevronLeft size={15}/></button>
        <button title="Pan right" aria-label="Pan right" disabled={start + windowSize >= points.length} onClick={() => setStart(Math.min(points.length - windowSize, start + Math.max(1, Math.floor(windowSize * .2))))}><ChevronRight size={15}/></button>
        <button title="Reset view" aria-label="Reset view" onClick={() => { setWindowSize(points.length); setStart(0); setHover(null); }}><RotateCcw size={14}/></button>
        <button title="Download PNG" aria-label="Download spectrum as PNG" onClick={downloadPng}><Download size={14}/></button>
        <button title="Download PDF" aria-label="Download spectrum as PDF" onClick={downloadPdf}><FileUp size={14}/></button>
      </div>
    </div>
    <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Interactive spectrum plot with X axis in ${xUnit} and Y axis intensity`} onPointerMove={inspect} onPointerLeave={() => setHover(null)}>
      {[0, .25, .5, .75, 1].map(t => { const y = top + t * (height - top - bottom); const value = maxY - t * ySpan; return <g key={t}><line x1={left} x2={width-right} y1={y} y2={y} className="spectroscopy-gridline"/><text x={left-10} y={y+4} textAnchor="end" className="spectroscopy-axis-text">{Number(value.toPrecision(4))}</text></g>; })}
      <line x1={left} x2={width-right} y1={height-bottom} y2={height-bottom} className="spectroscopy-axis"/>
      <path d={path} className="spectroscopy-spectrum-line"/>
      {peaks.filter(p => p.x >= Math.min(x0,x1) && p.x <= Math.max(x0,x1)).map((peak, i) => <g key={peak.index}><circle cx={px(peak.x)} cy={py(peak.y)} r="4" className="spectroscopy-peak-marker"/><text x={px(peak.x)} y={Math.max(top+11,py(peak.y)-8)} textAnchor="middle" className="spectroscopy-peak-label">{i+1}</text></g>)}
      {active && hover && <g><line x1={hover.px} x2={hover.px} y1={top} y2={height-bottom} className="spectroscopy-crosshair"/><circle cx={hover.px} cy={hover.py} r="4.5" className="spectroscopy-point"/><rect x={Math.min(width-154,Math.max(left,hover.px-70))} y={Math.max(top,hover.py-48)} width="144" height="37" rx="5" className="spectroscopy-tooltip-bg"/><text x={Math.min(width-144,Math.max(left+10,hover.px-60))} y={Math.max(top+15,hover.py-32)} className="spectroscopy-tooltip-text">X: {active.x.toPrecision(6)} {xUnit}</text><text x={Math.min(width-144,Math.max(left+10,hover.px-60))} y={Math.max(top+29,hover.py-17)} className="spectroscopy-tooltip-text">Y: {active.y.toPrecision(6)}</text></g>}
      <text x={left} y={height-17} className="spectroscopy-axis-text">{x0.toPrecision(5)}</text><text x={width-right} y={height-17} textAnchor="end" className="spectroscopy-axis-text">{x1.toPrecision(5)}</text>
      <text x={(left+width-right)/2} y={height-3} textAnchor="middle" className="spectroscopy-axis-label">{xUnit}</text>
      <text x="15" y={height/2} textAnchor="middle" transform={`rotate(-90 15 ${height/2})`} className="spectroscopy-axis-label">Intensity</text>
    </svg>
    <p className="spectroscopy-plot-hint">Hover over the trace to inspect coordinates. Use the controls to zoom and pan.</p>
  </div>;
}

type SavedAnalysis = {
  id: string; name: string; savedAt: string; technique: Technique; raw: string; fileName: string;
  peakKind: 'maximum' | 'minimum'; threshold: number; assignments: Record<number, string>;
  baseline: 'none' | 'linear'; smoothing: number; normalization: 'none' | 'max' | 'minmax';
  uvMode: 'concentration' | 'absorbance'; uvAbsorbance: string; uvEpsilon: string; uvPath: string; uvConcentration: string;
  nmrRegionStart: string; nmrRegionEnd: string; referenceLabel: string; referencePeaksText: string; referenceTolerance: string;
  aiAdvice?: SpectroscopyAdvice;
};
const SPECTROSCOPY_STORAGE_KEY = 'hashee-lab:spectroscopy-saved:v1';
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click();
  URL.revokeObjectURL(url);
}
function downloadTextFile(filename: string, content: string, type: string) {
  downloadBlob(new Blob([content], { type }), filename);
}
function pdfText(value: string): string {
  return value.replace(/[^\x20-\x7E]/g, '?').replace(/[\\()]/g, char => `\\${char}`);
}
function escapeReportHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
}

export function SpectroscopyStudio() {
  const [technique, setTechnique] = useState<Technique>('FTIR');
  const [raw, setRaw] = useState(''); const [fileName, setFileName] = useState('');
  const [error, setError] = useState(''); const [dragging, setDragging] = useState(false);
  const [peakKind, setPeakKind] = useState<'maximum' | 'minimum'>('maximum');
  const [threshold, setThreshold] = useState(8);
  const [assignments, setAssignments] = useState<Record<number, string>>({});
  const [baseline, setBaseline] = useState<'none' | 'linear'>('none');
  const [smoothing, setSmoothing] = useState(1);
  const [normalization, setNormalization] = useState<'none' | 'max' | 'minmax'>('none');
  const [uvMode, setUvMode] = useState<'concentration' | 'absorbance'>('concentration');
  const [uvAbsorbance, setUvAbsorbance] = useState('0.650');
  const [uvEpsilon, setUvEpsilon] = useState('15000');
  const [uvPath, setUvPath] = useState('1');
  const [uvConcentration, setUvConcentration] = useState('0.0000433');
  const [nmrRegionStart, setNmrRegionStart] = useState('0.5');
  const [nmrRegionEnd, setNmrRegionEnd] = useState('2.0');
  const [referenceLabel, setReferenceLabel] = useState('');
  const [referencePeaksText, setReferencePeaksText] = useState('');
  const [referenceTolerance, setReferenceTolerance] = useState('10');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiAdvice, setAiAdvice] = useState<{ advice: SpectroscopyAdvice; evidenceKey: string } | null>(null);
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>(() => {
    try {
      const stored = localStorage.getItem(SPECTROSCOPY_STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) ? parsed.filter(item => item && typeof item.id === 'string' && typeof item.raw === 'string') : [];
    } catch { return []; }
  });
  const [saveName, setSaveName] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const points = useMemo(() => parseSpectrum(raw), [raw]);
  const processedPoints = useMemo(() => processSpectrum(points, baseline, smoothing, normalization), [points, baseline, smoothing, normalization]);
  const processingActive = baseline !== 'none' || smoothing > 1 || normalization !== 'none';
  const peaks = useMemo(() => detectPeaks(processedPoints, peakKind, threshold), [processedPoints, peakKind, threshold]);
  const ftirAssignments = useMemo(() => findFtirAssignments(peaks), [peaks]);
  const isNMR = technique === '¹H NMR' || technique === '¹³C NMR';
  const isCarbonNMR = technique === '¹³C NMR';
  const nmrAssignments = useMemo(() => findNMRAssignments(peaks, isCarbonNMR), [peaks, isCarbonNMR]);
  const referencePositions = useMemo(() => parseReferencePositions(referencePeaksText), [referencePeaksText]);
  const referenceMatches = useMemo(() => {
    const used = new Set<number>();
    const tolerance = Number(referenceTolerance);
    if (!Number.isFinite(tolerance) || tolerance <= 0) return [];
    return referencePositions.map(referenceX => {
      let best: Peak | undefined;
      for (const peak of peaks.slice(0, 80)) if (!used.has(peak.index) && (!best || Math.abs(peak.x - referenceX) < Math.abs(best.x - referenceX))) best = peak;
      if (!best || Math.abs(best.x - referenceX) > tolerance) return { referenceX, observedX: null, delta: null };
      used.add(best.index);
      return { referenceX, observedX: best.x, delta: best.x - referenceX };
    });
  }, [referencePositions, peaks, referenceTolerance]);
  const nmrIntegral = useMemo(() => {
    const start = Number(nmrRegionStart), end = Number(nmrRegionEnd);
    return nmrRegionStart.trim() && nmrRegionEnd.trim() && Number.isFinite(start) && Number.isFinite(end) && end !== start ? integrateNMRRegion(processedPoints, start, end) : null;
  }, [processedPoints, nmrRegionStart, nmrRegionEnd]);
  const uvResult = useMemo(() => {
    const epsilon = Number(uvEpsilon), path = Number(uvPath);
    if (!Number.isFinite(epsilon) || epsilon <= 0 || !Number.isFinite(path) || path <= 0) return null;
    if (uvMode === 'concentration') {
      const absorbance = Number(uvAbsorbance);
      return uvAbsorbance.trim() !== '' && Number.isFinite(absorbance) && absorbance >= 0 ? { value: absorbance / (epsilon * path), unit: 'mol/L', equation: 'c = A / (ε × l)' } : null;
    }
    const concentration = Number(uvConcentration);
    return uvConcentration.trim() !== '' && Number.isFinite(concentration) && concentration >= 0 ? { value: epsilon * path * concentration, unit: 'absorbance units', equation: 'A = ε × l × c' } : null;
  }, [uvMode, uvAbsorbance, uvEpsilon, uvPath, uvConcentration]);
  const xUnit = technique === 'FTIR' ? 'cm⁻¹' : technique.includes('NMR') ? 'ppm' : technique === 'UV-Vis' ? 'nm' : 'm/z';
  const aiEvidenceKey = JSON.stringify({ technique, peaks: peaks.slice(0, 80).map(peak => ({ x: peak.x, y: peak.y, kind: peak.kind, assignment: assignments[peak.index] ?? '' })), referenceLabel, referencePositions, referenceTolerance, baseline, smoothing, normalization, uvResult });
  const currentAiAdvice = aiAdvice?.evidenceKey === aiEvidenceKey ? aiAdvice.advice : null;
  useEffect(() => {
    try { localStorage.setItem(SPECTROSCOPY_STORAGE_KEY, JSON.stringify(savedAnalyses)); }
    catch { setSaveMessage('Browser storage is full or unavailable. Export a JSON backup before leaving this page.'); }
  }, [savedAnalyses]);
  const duplicateXCount = useMemo(() => {
    let duplicates = 0;
    for (let i = 1; i < points.length; i++) if (points[i].x === points[i - 1].x) duplicates++;
    return duplicates;
  }, [points]);
  const spacingStats = useMemo(() => {
    if (points.length < 3) return null;
    const gaps = points.slice(1).map((point, index) => Math.abs(point.x - points[index].x)).filter(gap => gap > 0);
    if (gaps.length < 2) return null;
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    const variance = gaps.reduce((sum, gap) => sum + (gap - mean) ** 2, 0) / gaps.length;
    return { mean, cv: mean ? Math.sqrt(variance) / mean : 0 };
  }, [points]);
  const qualityWarnings = [
    duplicateXCount ? `${duplicateXCount} repeated X coordinate(s) detected.` : '',
    spacingStats && spacingStats.cv > 0.05 ? 'X-axis spacing is non-uniform; algorithms that assume uniform sampling may need resampling.' : '',
    points.length > 0 && points.length < 10 ? 'Very few data points are available; peak analysis may be unreliable.' : '',
    points.length > 0 && new Set(points.map(point => point.y)).size === 1 ? 'The Y signal is constant; no meaningful peaks can be detected.' : ''
  ].filter(Boolean);

  function saveCurrentAnalysis() {
    if (points.length < 3) { setSaveMessage('Load at least three valid X/Y pairs before saving.'); return; }
    const name = saveName.trim() || fileName || `${technique} analysis`;
    const snapshot: SavedAnalysis = {
      id: `spectrum-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name, savedAt: new Date().toISOString(),
      technique, raw, fileName, peakKind, threshold, assignments, baseline, smoothing, normalization,
      uvMode, uvAbsorbance, uvEpsilon, uvPath, uvConcentration, nmrRegionStart, nmrRegionEnd,
      referenceLabel, referencePeaksText, referenceTolerance, ...(currentAiAdvice ? { aiAdvice: currentAiAdvice } : {})
    };
    setSavedAnalyses(current => [snapshot, ...current.filter(item => item.name !== name)].slice(0, 30));
    setSaveMessage(`Saved “${name}” in this browser.`);
  }
  function loadSavedAnalysis(item: SavedAnalysis) {
    setTechnique(item.technique); setRaw(item.raw); setFileName(item.fileName); setPeakKind(item.peakKind);
    setThreshold(item.threshold); setAssignments(item.assignments ?? {}); setBaseline(item.baseline);
    setSmoothing(item.smoothing); setNormalization(item.normalization); setUvMode(item.uvMode);
    setUvAbsorbance(item.uvAbsorbance); setUvEpsilon(item.uvEpsilon); setUvPath(item.uvPath);
    setUvConcentration(item.uvConcentration); setNmrRegionStart(item.nmrRegionStart); setNmrRegionEnd(item.nmrRegionEnd);
    setReferenceLabel(item.referenceLabel); setReferencePeaksText(item.referencePeaksText); setReferenceTolerance(item.referenceTolerance);
    setAiAdvice(null); setAiError(''); setError(''); setSaveMessage(`Loaded “${item.name}”. Rerun AI analysis to refresh its interpretation.`);
  }
  function exportAnalysisJson() {
    if (points.length < 3) return;
    const report = { schemaVersion: 1, exportedAt: new Date().toISOString(), technique, fileName, xUnit, rawPoints: points, processedPoints, processing: { baseline, smoothing, normalization }, peakSettings: { peakKind, threshold }, peaks, assignments, reference: { label: referenceLabel, tolerance: Number(referenceTolerance), positions: referencePositions, matches: referenceMatches }, qualityWarnings, uvResult, nmrIntegration: isNMR && !isCarbonNMR ? { start: nmrRegionStart, end: nmrRegionEnd, area: nmrIntegral } : undefined, aiInterpretation: currentAiAdvice ?? undefined };
    downloadTextFile(`hashee-spectrum-${Date.now()}.json`, JSON.stringify(report, null, 2), 'application/json');
  }
  function exportSpectrumCsv() {
    if (points.length < 3) return;
    const rows = [['X (' + xUnit + ')', 'Raw Y', 'Processed Y', 'Peak type', 'Assignment']];
    const byIndex = new Map(peaks.map(peak => [peak.index, peak]));
    points.forEach((point, index) => {
      const peak = byIndex.get(index);
      rows.push([String(point.x), String(point.y), String(processedPoints[index]?.y ?? ''), peak?.kind ?? '', assignments[index] ?? '']);
    });
    const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadTextFile(`hashee-spectrum-${Date.now()}.csv`, csv, 'text/csv;charset=utf-8');
  }
  function exportReportHtml() {
    if (points.length < 3) return;
    const peakRows = peaks.map((peak, index) => `<tr><td>${index + 1}</td><td>${peak.x}</td><td>${peak.y}</td><td>${escapeReportHtml(peak.kind)}</td><td>${escapeReportHtml(assignments[peak.index] ?? '')}</td></tr>`).join('');
    const warningRows = qualityWarnings.length ? qualityWarnings.map(item => `<li>${escapeReportHtml(item)}</li>`).join('') : '<li>No automated data-quality warnings.</li>';
    const aiBlock = currentAiAdvice ? `<h2>AI interpretation · ${escapeReportHtml(currentAiAdvice.provider)}</h2><p>${escapeReportHtml(currentAiAdvice.summary)}</p><ul>${currentAiAdvice.observations.map(item => `<li><strong>${escapeReportHtml(item.claim)}</strong> (${item.confidence}): ${escapeReportHtml(item.evidence)}</li>`).join('')}</ul><p><em>AI output is a hypothesis, not a confirmed identification.</em></p>` : '';
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Hashee Lab · Spectrum report</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:900px;margin:40px auto;padding:0 24px;color:#18212b}h1,h2{margin-bottom:8px}table{border-collapse:collapse;width:100%;margin:16px 0}th,td{border:1px solid #ccd3da;padding:7px;text-align:left}th{background:#f1f4f7}.muted{color:#586574}@media print{body{margin:12mm;max-width:none}}</style></head><body><h1>Hashee Lab · Spectroscopy report</h1><p class="muted">Generated ${new Date().toLocaleString()} · ${escapeReportHtml(technique)} · ${escapeReportHtml(fileName || 'Pasted spectrum')}</p><h2>Dataset</h2><p>${points.length} valid points; X range ${points[0].x}–${points[points.length-1].x} ${escapeReportHtml(xUnit)}. Detected features: ${peaks.length}.</p><p>Processing: ${baseline === 'linear' ? 'linear endpoint baseline' : 'no baseline correction'}; ${smoothing > 1 ? `moving average (${smoothing})` : 'no smoothing'}; ${normalization} normalization.</p><h2>Data quality checks</h2><ul>${warningRows}</ul><h2>Detected features and annotations</h2><table><thead><tr><th>#</th><th>X</th><th>Y</th><th>Type</th><th>Assignment</th></tr></thead><tbody>${peakRows || '<tr><td colspan="5">No features detected.</td></tr>'}</tbody></table><h2>Reference matching</h2><p>${referenceMatches.filter(match => match.observedX !== null).length} of ${referenceMatches.length} supplied reference positions matched within tolerance ${escapeReportHtml(referenceTolerance)} ${escapeReportHtml(xUnit)}.</p>${uvResult ? `<h2>Beer–Lambert calculation</h2><p>${escapeReportHtml(uvResult.equation)} = ${uvResult.value.toExponential(5)} ${escapeReportHtml(uvResult.unit)}</p>` : ''}${isNMR && !isCarbonNMR ? `<h2>¹H integration</h2><p>Window ${escapeReportHtml(nmrRegionStart)}–${escapeReportHtml(nmrRegionEnd)} ppm; area ${nmrIntegral === null ? 'unavailable' : nmrIntegral.toPrecision(6)} intensity·ppm.</p>` : ''}${aiBlock}<p class="muted">This report contains automated candidate features and approximate reference-region suggestions. Verify results against instrument metadata, validated references and chemical context. It is not a certified analytical result.</p></body></html>`;
    downloadTextFile(`hashee-spectrum-report-${Date.now()}.html`, html, 'text/html;charset=utf-8');
  }

  async function requestAiInterpretation() {
    if (!peaks.length) return;
    if (referencePositions.length && (!Number.isFinite(Number(referenceTolerance)) || Number(referenceTolerance) <= 0)) { setAiError('Reference tolerance must be a positive number.'); return; }
    setAiLoading(true); setAiError('');
    try {
      const ruleBasedHints = technique === 'FTIR'
        ? ftirAssignments.map(({band,feature}) => `${band.label}: observed ${feature.x.toFixed(2)} ${xUnit}; ${band.note}`)
        : isNMR ? nmrAssignments.map(({band,feature}) => `${band.label}: observed ${feature.x.toFixed(3)} ppm; ${band.note}`)
        : technique === 'UV-Vis' && uvResult ? [`Beer–Lambert calculation: ${uvResult.equation}; result ${uvResult.value} ${uvResult.unit}`] : [];
      const advice = await analyzeSpectrum({
        technique, xUnit,
        peaks: peaks.slice(0, 80).map(peak => ({ x: peak.x, y: peak.y, kind: peak.kind, assignment: assignments[peak.index] ?? '' })),
        ...(referencePositions.length ? { reference: { label: referenceLabel.trim() || 'User-supplied reference', tolerance: Number(referenceTolerance), positions: referencePositions } } : {}),
        ruleBasedHints: ruleBasedHints.slice(0, 40),
        processing: [baseline === 'linear' ? 'Linear endpoint baseline subtraction' : 'No baseline correction', smoothing > 1 ? `Moving-average smoothing (${smoothing} points)` : 'No smoothing', normalization === 'none' ? 'No normalization' : normalization === 'max' ? 'Maximum-absolute normalization' : 'Min–max normalization']
      });
      setAiAdvice({ advice, evidenceKey: aiEvidenceKey });
    } catch (cause) { setAiError(cause instanceof Error ? cause.message : 'AI interpretation failed.'); }
    finally { setAiLoading(false); }
  }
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
    <PageHeader eyebrow="ANALYTICAL WORKSPACE" title="Spectroscopy Studio" description="Import experimental spectra, inspect numerical data and prepare it for analysis."  />
    <div className="spectroscopy-techniques" role="tablist" aria-label="Spectroscopy technique">{techniques.map(t => <button key={t} role="tab" aria-selected={technique === t} className={technique === t ? 'active' : ''} onClick={() => { setTechnique(t); setReferenceTolerance(t === 'FTIR' ? '10' : t.includes('NMR') ? '0.1' : t === 'UV-Vis' ? '5' : '0.2'); }}>{t}</button>)}</div>
    <div className="spectroscopy-intro card"><Activity size={20}/><div><strong>{technique} workspace</strong><p>{technique === 'FTIR' ? 'Infrared wavenumber and signal intensity.' : technique === 'UV-Vis' ? 'Absorbance or transmittance against wavelength.' : technique.includes('NMR') ? 'Chemical-shift data for NMR analysis.' : 'Mass-to-charge ratio against ion intensity.'}</p></div></div>
    <div className="spectroscopy-grid">
      <section className="card spectroscopy-panel">
        <div className="spectroscopy-heading"><div><h2>Upload spectrum data</h2></div><FileUp size={18}/></div>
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
      <section className="card spectroscopy-panel spectroscopy-visual-panel">
        <div className="spectroscopy-heading"><div><h2>Interactive spectrum</h2></div><BarChart3 size={18}/></div>
        {points.length >= 3 ? <><div className="spectroscopy-metrics"><div><span>DATA POINTS</span><strong>{processedPoints.length.toLocaleString()}</strong></div><div><span>X RANGE ({xUnit})</span><strong>{processedPoints[0].x} – {processedPoints[processedPoints.length-1].x}</strong></div><div><span>PROCESSED Y RANGE</span><strong>{Math.min(...processedPoints.map(p=>p.y)).toPrecision(4)} – {Math.max(...processedPoints.map(p=>p.y)).toPrecision(4)}</strong></div></div><SpectrumPlot points={processedPoints} xUnit={xUnit} peaks={peaks}/><div className="spectroscopy-table-wrap spectroscopy-data-table"><table><thead><tr><th>#</th><th>X ({xUnit})</th><th>Raw Y</th><th>Processed Y</th></tr></thead><tbody>{points.slice(0, 8).map((p, i) => <tr key={i}><td>{i + 1}</td><td>{p.x}</td><td>{p.y}</td><td>{processedPoints[i]?.y.toPrecision(6)}</td></tr>)}</tbody></table></div><p className="spectroscopy-success"><FlaskConical size={15}/> {processingActive ? 'Processed trace plotted. Imported values remain unchanged.' : 'Original trace plotted. No processing transforms are active.'}</p></> : <div className="spectroscopy-empty"><BarChart3 size={28}/><strong>No spectrum loaded</strong><span>Upload a file or paste at least three X/Y pairs to render the spectrum.</span></div>}
      </section>
    </div>
    {points.length >= 3 && <section className="card spectroscopy-panel spectroscopy-processing-panel">
      <div className="spectroscopy-heading"><div><h2>Signal processing</h2></div><Activity size={18}/></div>
      <div className="spectroscopy-processing-controls">
        <label>Baseline correction<select value={baseline} onChange={e => setBaseline(e.target.value as 'none' | 'linear')}><option value="none">Off</option><option value="linear">Linear endpoint baseline</option></select></label>
        <label>Smoothing window<select value={smoothing} onChange={e => setSmoothing(Number(e.target.value))}><option value={1}>Off</option>{[3,5,7,9,11,15,21].map(size => <option key={size} value={size}>{size} points · moving average</option>)}</select></label>
        <label>Normalization<select value={normalization} onChange={e => setNormalization(e.target.value as 'none' | 'max' | 'minmax')}><option value="none">Off</option><option value="max">Maximum absolute intensity (−1 to 1)</option><option value="minmax">Min–max scaling (0 to 1)</option></select></label>
        <button className="secondary-button" onClick={() => { setBaseline('none'); setSmoothing(1); setNormalization('none'); }}>Reset processing</button>
      </div>
      <p className="spectroscopy-note">Transforms are applied in order: linear endpoint baseline subtraction, moving-average smoothing, then normalization. Processing is non-destructive: imported X/Y values remain intact. Linear baseline correction is a simple endpoint model and may not suit curved or sloping backgrounds.</p>
      <div className="spectroscopy-processing-status"><span>{processingActive ? 'Processed' : 'Original'}</span><strong>{[baseline === 'linear' ? 'Baseline corrected' : '', smoothing > 1 ? `Smoothed · ${smoothing} points` : '', normalization === 'max' ? 'Max normalized' : normalization === 'minmax' ? 'Min–max normalized' : ''].filter(Boolean).join(' · ') || 'No processing applied'}</strong></div>
    </section>}
    {points.length >= 3 && <section className="card spectroscopy-panel spectroscopy-peak-panel">
      <div className="spectroscopy-heading"><div><h2>Peak detection and assignments</h2></div><Activity size={18}/></div>
      <div className="spectroscopy-peak-controls">
        <label>Feature type<select value={peakKind} onChange={e => setPeakKind(e.target.value as 'maximum' | 'minimum')}><option value="maximum">Local maxima (peaks)</option><option value="minimum">Local minima (valleys)</option></select></label>
        <label>Relative threshold <strong>{threshold}%</strong><input type="range" min="1" max="40" value={threshold} onChange={e => setThreshold(Number(e.target.value))}/></label>
        <span className="spectroscopy-peak-count">{peaks.length} detected</span>
      </div>
      <p className="spectroscopy-note">Detection uses local-neighbour comparisons and a relative intensity threshold. Adjust the feature type for inverted spectra (for example, FTIR transmittance bands may appear as minima). These are candidate features, not compound identifications.</p>
      {peaks.length ? <div className="spectroscopy-peak-list">{peaks.slice(0,50).map((peak,i) => <div className="spectroscopy-peak-row" key={peak.index}><span className="spectroscopy-peak-number">{i+1}</span><span className="spectroscopy-peak-coordinate">{peak.x.toPrecision(6)} {xUnit}<small>Y {peak.y.toPrecision(5)}</small></span><input aria-label={`Assignment for feature ${i+1}`} value={assignments[peak.index] ?? ''} onChange={e => setAssignments(current => ({...current,[peak.index]:e.target.value}))} placeholder="Add assignment / note"/></div>)}</div> : <div className="spectroscopy-empty spectroscopy-peak-empty"><strong>No features detected at this threshold</strong><span>Try lowering the threshold or switching between maxima and minima.</span></div>}
      {peaks.length > 50 && <p className="spectroscopy-plot-hint">Showing the first 50 of {peaks.length} detected features.</p>}
    </section>}

    {technique === 'FTIR' && points.length >= 3 && <section className="card spectroscopy-panel spectroscopy-interpretation-panel">
      <div className="spectroscopy-heading"><div><h2>FTIR band suggestions</h2></div><FlaskConical size={18}/></div>
      <p className="spectroscopy-note">Candidate functional-group regions are matched against detected features in the processed spectrum. For transmittance data, select local minima in Peak Analysis; for absorbance data, select maxima. Confirm assignments using band shape, companion bands and sample context.</p>
      {ftirAssignments.length ? <div className="spectroscopy-band-list">{ftirAssignments.map(({band,feature}) => <div className="spectroscopy-band-row" key={band.label + feature.index}><div><strong>{band.label}</strong><span>{band.min}–{band.max} cm⁻¹ · observed {feature.x.toFixed(1)} cm⁻¹</span><small>{band.note}</small></div></div>)}</div> : <div className="spectroscopy-empty spectroscopy-peak-empty"><strong>No reference-region matches</strong><span>Try the opposite feature type or adjust the detection threshold. No functional-group conclusion can be drawn from an unmatched spectrum.</span></div>}
      <p className="spectroscopy-note">Reference ranges are approximate and may shift with molecular environment, phase, solvent and instrument conditions. Overlapping ranges are possible; these suggestions are not a compound identification.</p>
    </section>}
    {isNMR && points.length >= 3 && <section className="card spectroscopy-panel spectroscopy-interpretation-panel spectroscopy-nmr-panel">
      <div className="spectroscopy-heading"><div><h2>{isCarbonNMR ? '¹³C' : '¹H'} chemical-shift assignments</h2></div><Activity size={18}/></div>
      <p className="spectroscopy-note">Detected local maxima are compared with approximate chemical-shift regions. These ranges are qualitative guides; solvent, reference standard, pH, temperature, concentration and molecular environment affect shifts. Confirm assignments using multiplicity, coupling, integration and molecular context.</p>
      {nmrAssignments.length ? <div className="spectroscopy-band-list">{nmrAssignments.map(({band,feature}) => <div className="spectroscopy-band-row" key={band.label + feature.index}><div><strong>{band.label}</strong><span>{band.min}–{band.max} ppm · observed {feature.x.toFixed(3)} ppm</span><small>{band.note}</small></div></div>)}</div> : <div className="spectroscopy-empty spectroscopy-peak-empty"><strong>No shift-region matches</strong><span>Adjust the peak threshold or review the imported X/Y scale and reference.</span></div>}
      {isCarbonNMR ? <p className="spectroscopy-note">¹³C integrations are generally not quantitative in routine broadband-decoupled spectra because relaxation and nuclear Overhauser enhancement affect signal areas. Integration is therefore provided for ¹H NMR only.</p> : <div className="spectroscopy-nmr-integration"><div><span className="section-eyebrow">BASIC ¹H INTEGRATION</span><strong>Approximate area within a selected ppm window</strong></div><div className="spectroscopy-nmr-window"><label>Start (ppm)<input type="number" step="any" value={nmrRegionStart} onChange={e => setNmrRegionStart(e.target.value)}/></label><label>End (ppm)<input type="number" step="any" value={nmrRegionEnd} onChange={e => setNmrRegionEnd(e.target.value)}/></label></div><div className="spectroscopy-uv-result"><span>Baseline-offset trapezoidal area · processed trace</span><strong>{nmrIntegral === null ? 'Insufficient points in selected window' : nmrIntegral.toPrecision(6) + ' intensity·ppm'}</strong></div><p className="spectroscopy-note">This is a numerical area, not an automatically calibrated proton count. Quantitative integration requires phase/baseline correction, appropriate acquisition parameters and calibration against a known reference. Adjust the window to include the full resonance.</p></div>}
    </section>}
    {technique === 'UV-Vis' && <section className="card spectroscopy-panel spectroscopy-interpretation-panel">
      <div className="spectroscopy-heading"><div><h2>Beer–Lambert calculator</h2></div><FlaskConical size={18}/></div>
      <p className="spectroscopy-note">Use A = εlc for a single absorbing species under conditions where Beer–Lambert linearity is valid. Enter ε in L·mol⁻¹·cm⁻¹, path length in cm, and concentration in mol/L.</p>
      <div className="spectroscopy-uv-mode"><button className={uvMode === 'concentration' ? 'active' : ''} onClick={() => setUvMode('concentration')}>Calculate concentration</button><button className={uvMode === 'absorbance' ? 'active' : ''} onClick={() => setUvMode('absorbance')}>Calculate absorbance</button></div>
      <div className="spectroscopy-uv-grid">
        {uvMode === 'concentration' ? <label>Measured absorbance (A)<input type="number" min="0" step="any" value={uvAbsorbance} onChange={e => setUvAbsorbance(e.target.value)}/></label> : <label>Concentration (mol/L)<input type="number" min="0" step="any" value={uvConcentration} onChange={e => setUvConcentration(e.target.value)}/></label>}
        <label>Molar absorptivity ε (L·mol⁻¹·cm⁻¹)<input type="number" min="0" step="any" value={uvEpsilon} onChange={e => setUvEpsilon(e.target.value)}/></label>
        <label>Path length l (cm)<input type="number" min="0" step="any" value={uvPath} onChange={e => setUvPath(e.target.value)}/></label>
      </div>
      <div className="spectroscopy-uv-result"><span>{uvResult?.equation ?? 'Check inputs: ε and path length must be positive; other values must be non-negative.'}</span><strong>{uvResult ? uvResult.value.toExponential(5) + ' ' + uvResult.unit : '—'}</strong></div>
      <p className="spectroscopy-note">This is a calculation, not a calibration curve. Quantitative use requires a validated ε or calibration standards, suitable blank correction, linear response, and control of chemical/speciation and instrumental effects.</p>
    </section>}


    {points.length >= 3 && <section className="card spectroscopy-panel spectroscopy-ai-panel">
      <div className="spectroscopy-heading"><div><h2>Reference matching and AI assistant</h2></div><Activity size={18}/></div>
      <p className="spectroscopy-note">Matches use only the reference positions you provide. AI suggestions are evidence-based hypotheses, not confirmed identifications.</p>
      <div className="spectroscopy-reference-grid">
        <label>Reference label<input value={referenceLabel} onChange={e => setReferenceLabel(e.target.value)} placeholder="e.g. candidate A / literature spectrum"/></label>
        <label>Reference peak positions ({xUnit})<textarea rows={3} value={referencePeaksText} onChange={e => setReferencePeaksText(e.target.value)} placeholder="Paste numeric positions separated by commas, spaces or new lines"/></label>
        <label>Matching tolerance ({xUnit})<input type="number" min="0.000001" step="any" value={referenceTolerance} onChange={e => setReferenceTolerance(e.target.value)}/></label>
      </div>
      {referencePositions.length > 0 && <div className="spectroscopy-reference-results">
        <strong>{referenceMatches.filter(match => match.observedX !== null).length} / {referenceMatches.length} reference positions matched</strong>
        {referenceMatches.map((match,index) => <div key={index}><span>{match.referenceX.toPrecision(6)} {xUnit}</span><span>{match.observedX === null ? 'No match within tolerance' : `Observed ${match.observedX.toPrecision(6)} · Δ ${(match.delta as number) > 0 ? '+' : ''}${(match.delta as number).toPrecision(4)}`}</span></div>)}
      </div>}
      <div className="spectroscopy-ai-action"><button className="primary-button" onClick={() => void requestAiInterpretation()} disabled={aiLoading || peaks.length === 0 || (referencePositions.length > 0 && (!Number.isFinite(Number(referenceTolerance)) || Number(referenceTolerance) <= 0))}>{aiLoading ? 'Analyzing evidence…' : 'Analyze with AI'}</button></div>
      {aiError && <p className="spectroscopy-error" role="alert">{aiError}</p>}
      {currentAiAdvice && <div className="spectroscopy-ai-result">
        <div className="spectroscopy-ai-summary"><span className="section-eyebrow">AI SUMMARY · {currentAiAdvice.provider}</span><p>{currentAiAdvice.summary}</p></div>
        <div className="spectroscopy-ai-observations"><strong>Evidence-linked observations</strong>
          {currentAiAdvice.observations.length ? currentAiAdvice.observations.map((item,index) => <article key={index}><div><strong>{item.claim}</strong><span className={`spectroscopy-confidence confidence-${item.confidence}`}>{item.confidence} confidence</span></div><p>{item.evidence}</p></article>) : <p>No supported observations were returned.</p>}
        </div>
        {currentAiAdvice.nextSteps.length > 0 && <div className="spectroscopy-ai-list"><strong>Recommended next steps</strong><ul>{currentAiAdvice.nextSteps.map((item,index) => <li key={index}>{item}</li>)}</ul></div>}
        {currentAiAdvice.limitations.length > 0 && <div className="spectroscopy-ai-list"><strong>Limitations</strong><ul>{currentAiAdvice.limitations.map((item,index) => <li key={index}>{item}</li>)}</ul></div>}
      </div>}
    </section>}

    <section className="card spectroscopy-panel spectroscopy-processing-panel">
      <div className="spectroscopy-heading"><div><h2>Save, export and quality checks</h2></div><FileUp size={18}/></div>
      <p className="spectroscopy-note">Saved analyses stay in this browser. Export JSON to back them up or move them.</p>
      <div className="spectroscopy-reference-grid">
        <label>Analysis name<input value={saveName} onChange={event => setSaveName(event.target.value)} placeholder={fileName || `${technique} analysis`}/></label>
        <div className="spectroscopy-ai-action"><button className="primary-button" onClick={saveCurrentAnalysis} disabled={points.length < 3}>Save analysis</button><span>{savedAnalyses.length} saved</span></div>
      </div>
      <div className="spectroscopy-processing-controls">
        <button className="secondary-button" onClick={exportReportHtml} disabled={points.length < 3}>Export HTML report</button>
        <button className="secondary-button" onClick={exportAnalysisJson} disabled={points.length < 3}>Export JSON data</button>
        <button className="secondary-button" onClick={exportSpectrumCsv} disabled={points.length < 3}>Export CSV</button>
      </div>
      {saveMessage && <p className="spectroscopy-note" role="status">{saveMessage}</p>}
      <div className="spectroscopy-band-list">
        <div className="spectroscopy-band-row"><div><strong>Data integrity</strong><span>{points.length.toLocaleString()} valid points · {duplicateXCount} repeated X coordinates · original imported values preserved</span></div></div>
        <div className="spectroscopy-band-row"><div><strong>Sampling interval</strong><span>{spacingStats ? `Mean ΔX ${spacingStats.mean.toPrecision(5)} · coefficient of variation ${(spacingStats.cv * 100).toFixed(2)}%` : 'Load at least three points to assess sampling.'}</span></div></div>
        {qualityWarnings.length ? qualityWarnings.map((warning, index) => <div className="spectroscopy-band-row" key={index}><div><strong>Review required</strong><span>{warning}</span></div></div>) : points.length >= 3 ? <div className="spectroscopy-band-row"><div><strong>Automated checks</strong><span>No duplicate-coordinate, irregular-spacing or low-point-count warnings detected.</span></div></div> : null}
      </div>
      {savedAnalyses.length > 0 && <div className="spectroscopy-band-list"><strong>Saved analyses</strong>{savedAnalyses.map(item => <div className="spectroscopy-band-row" key={item.id}><div><strong>{item.name}</strong><span>{item.technique} · {new Date(item.savedAt).toLocaleString()} · {parseSpectrum(item.raw).length} points</span></div><div className="spectroscopy-ai-action"><button className="secondary-button" onClick={() => loadSavedAnalysis(item)}>Load</button><button className="secondary-button" onClick={() => setSavedAnalyses(current => current.filter(saved => saved.id !== item.id))}>Delete</button></div></div>)}</div>}
    </section>


  </div>;
}
