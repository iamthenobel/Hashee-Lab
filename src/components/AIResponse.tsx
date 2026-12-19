import { Fragment, useState, type ReactNode } from 'react';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

function escapeHtml(value: string) { return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\"/g, '&quot;').replace(/'/g, '&#39;'); }

function mathHtml(source: string, display: boolean) {
  try { return katex.renderToString(source, { displayMode: display, throwOnError: false, trust: false, output: 'htmlAndMathml' }); }
  catch { return escapeHtml(source); }
}

function Inline({ text }: { text: string }) {
  const pattern = /(\$\$[\s\S]+?\$\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]|\$[^$\n]+\$|<sub>[^<]*<\/sub>|<sup>[^<]*<\/sup>|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*\n]+\*|_[^_\n]+_|\[[^\]]+\]\([^)]+\))/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const value = match[0];
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));
    if (value.startsWith('$$')) nodes.push(<span className="ai-math-inline" key={index} dangerouslySetInnerHTML={{ __html: mathHtml(value.slice(2, -2), true) }} />);
    else if (value.startsWith('\\(') && value.endsWith('\\)')) nodes.push(<span className="ai-math-inline" key={index} dangerouslySetInnerHTML={{ __html: mathHtml(value.slice(2, -2), false) }} />);
    else if (value.startsWith('$')) nodes.push(<span className="ai-math-inline" key={index} dangerouslySetInnerHTML={{ __html: mathHtml(value.slice(1, -1), false) }} />);
    else if (value.startsWith('\\[') && value.endsWith('\\]')) nodes.push(<span className="ai-math-inline" key={index} dangerouslySetInnerHTML={{ __html: mathHtml(value.slice(2, -2), true) }} />);
    else if (value.startsWith('<sub>')) nodes.push(<sub key={index}>{value.slice(5, -6)}</sub>);
    else if (value.startsWith('<sup>')) nodes.push(<sup key={index}>{value.slice(5, -6)}</sup>);
    else if (value.startsWith('`')) nodes.push(<code className="ai-inline-code" key={index}>{value.slice(1, -1)}</code>);
    else if (value.startsWith('**') || value.startsWith('__')) nodes.push(<strong key={index}>{value.slice(2, -2)}</strong>);
    else if (value.startsWith('~~')) nodes.push(<del key={index}>{value.slice(2, -2)}</del>);
    else if (value.startsWith('*') || value.startsWith('_')) nodes.push(<em key={index}>{value.slice(1, -1)}</em>);
    else {
      const link = value.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link && /^https?:\/\//i.test(link[2])) nodes.push(<a key={index} href={link[2]} target="_blank" rel="noreferrer">{link[1]}</a>);
      else nodes.push(value);
    }
    last = index + value.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes.map((node, index) => <Fragment key={index}>{node}</Fragment>)}</>;
}

function cells(line: string) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
}
function isTableDivider(line: string) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function isolatedPreview(source: string) {
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none';">`;
  if (/<head(?:\\s[^>]*)?>/i.test(source)) return source.replace(/<head(?:\\s[^>]*)?>/i, head => head + policy);
  return `<!doctype html><html><head>${policy}</head><body>${source}</body></html>`;
}

function CodeBlock({ source, language }: { source: string; language: string }) {
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(false);
  const looksLikeHtml = /<!doctype\s+html|<html(?:\s|>)|<(?:head|body|main|section|article|div|header|footer|nav|h[1-6])(?:\s|>)/i.test(source);
  const canPreview = /^(html?|xhtml|html5|markup)(?:[-+].*)?$/i.test(language) || looksLikeHtml;
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return <section className="ai-code-wrap">
    <header className="ai-code-toolbar">
      <span className="ai-code-label">{language || 'code'}</span>
      <div className="ai-code-tools">
        {canPreview && <button type="button" onClick={() => setPreview(value => !value)} title={preview ? 'Show source code' : 'Preview HTML'} aria-label={preview ? 'Show source code' : 'Preview HTML'}>{preview ? <EyeOff size={14}/> : <Eye size={14}/>}<span>{preview ? 'Show code' : 'Preview'}</span></button>}
        <button type="button" onClick={() => void copyCode()} title="Copy code" aria-label="Copy code">{copied ? <Check size={14}/> : <Copy size={14}/>}<span>{copied ? 'Copied' : 'Copy'}</span></button>
      </div>
    </header>
    {preview && canPreview ? (
      <div className="ai-code-preview">
        <div className="ai-code-preview-title">Live HTML preview</div>
        <iframe key={source} title="Generated HTML preview" sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={isolatedPreview(source)}/>
      </div>
    ) : <pre className="ai-code"><code>{source}</code></pre>}
  </section>;
}

function ChartBlock({ source }: { source: string }) {
  try {
    const chart = JSON.parse(source) as { type?: string; title?: string; labels?: string[]; values?: number[]; xLabel?: string; yLabel?: string };
    const labels = chart.labels ?? [];
    const values = chart.values ?? [];
    if (!labels.length || labels.length !== values.length || values.some(value => !Number.isFinite(value))) throw new Error('Invalid chart data');
    const max = Math.max(0, ...values) || 1;
    const min = Math.min(0, ...values);
    const range = max - min || 1;
    const y = (value: number) => 150 - ((value - min) / range) * 120;
    const points = values.map((value, index) => `${42 + index * (500 / Math.max(1, values.length - 1))},${y(value)}`).join(' ');
    return <figure className="ai-chart"><figcaption>{chart.title || 'Data visualization'}</figcaption><svg viewBox="0 0 590 205" role="img" aria-label={chart.title || 'Chart'}><line x1="38" y1="150" x2="555" y2="150" className="ai-chart-axis"/><line x1="38" y1="22" x2="38" y2="150" className="ai-chart-axis"/>{chart.type === 'line' ? <><polyline points={points} className="ai-chart-line" />{values.map((value,index)=><circle key={index} cx={42 + index * (500 / Math.max(1, values.length - 1))} cy={y(value)} r="4" className="ai-chart-point"/>)}</> : values.map((value,index)=>{const width=Math.min(42,400/values.length);const x=42+index*(500/values.length);return <rect key={index} x={x} y={y(value)} width={width} height={Math.max(1,150-y(value))} rx="3" className="ai-chart-bar"/>})}{labels.map((label,index)=><text key={index} x={42 + index * (500 / Math.max(1, labels.length - 1))} y="174" textAnchor="middle" className="ai-chart-label">{label.slice(0,12)}</text>)}<text x="295" y="198" textAnchor="middle" className="ai-chart-label">{chart.xLabel || ''}</text></svg>{chart.yLabel && <small>{chart.yLabel}</small>}</figure>;
  } catch { return <pre className="ai-code"><code>{source}</code></pre>; }
}

export function AIResponse({ content }: { content: string }) {
  const lines = content.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.trim().startsWith('```')) {
      const language = (line.trim().slice(3).trim().split(/\\s+/)[0] || '').toLowerCase();
      i++;
      const code: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i++]);
      if (i < lines.length) i++;
      const source = code.join('\n');
      blocks.push(language === 'chart' || language === 'json-chart' ? <ChartBlock key={blocks.length} source={source}/> : <CodeBlock key={blocks.length} source={source} language={language}/>);
      continue;
    }
    if (line.trim() === '$$' || line.trim() === '\\[') {
      const closing = line.trim() === '$$' ? '$$' : '\\]';
      i++;
      const math: string[] = [];
      while (i < lines.length && lines[i].trim() !== closing) math.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(<div className="ai-math-display" key={blocks.length} dangerouslySetInnerHTML={{ __html: mathHtml(math.join('\n'), true) }}/>);
      continue;
    }
    if (/^\s{0,3}#{1,6}\s/.test(line)) {
      const heading = line.match(/^\s{0,3}(#{1,6})\s+(.*)$/)!;
      const level = heading[1].length;
      const Tag = `h${level}` as keyof JSX.IntrinsicElements;
      blocks.push(<Tag className={`ai-response-h${level}`} key={blocks.length}><Inline text={heading[2].replace(/\s+#+\s*$/, '')}/></Tag>);
      i++; continue;
    }
    if (i + 1 < lines.length && line.includes('|') && isTableDivider(lines[i + 1])) {
      const headers = cells(line); i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(cells(lines[i++]));
      blocks.push(<div className="ai-table-scroll" key={blocks.length}><table className="ai-response-table"><thead><tr>{headers.map((cell,index)=><th key={index}><Inline text={cell}/></th>)}</tr></thead><tbody>{rows.map((row,index)=><tr key={index}>{headers.map((_,column)=><td key={column}><Inline text={row[column] ?? ''}/></td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) { blocks.push(<hr key={blocks.length}/>); i++; continue; }
    if (/^\s*>/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
      blocks.push(<blockquote key={blocks.length}><Inline text={quote.join(' ')}/></blockquote>); continue;
    }
    if (/^\s*([-*+]\s+|\d+[.)]\s+)/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*+]\s+|\d+[.)]\s+)/.test(lines[i])) items.push(lines[i++].replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, ''));
      const List = ordered ? 'ol' : 'ul';
      blocks.push(<List key={blocks.length}>{items.map((item,index)=><li key={index}><Inline text={item}/></li>)}</List>); continue;
    }
    const paragraph = [line.trim()]; i++;
    while (i < lines.length && lines[i].trim() && !/^\s{0,3}#{1,6}\s|^\s*```|^\s*>|^\s*([-*+]\s+|\d+[.)]\s+)/.test(lines[i]) && !(i + 1 < lines.length && lines[i].includes('|') && isTableDivider(lines[i + 1]))) paragraph.push(lines[i++].trim());
    blocks.push(<p className="ai-response-paragraph" key={blocks.length}><Inline text={paragraph.join(' ')}/></p>);
  }
  return <div className="ai-response-content">{blocks}</div>;
}
