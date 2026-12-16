import { inflateRawSync, inflateSync } from 'node:zlib';

export type ExtractedDocument = { name: string; text: string };

const MAX_EXTRACTED_CHARS = 20_000;

function decodeEntities(value: string): string {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_match, entity: string) => {
    const key = entity.toLowerCase();
    if (key === 'amp') return '&';
    if (key === 'lt') return '<';
    if (key === 'gt') return '>';
    if (key === 'quot') return '"';
    if (key === 'apos') return "'";
    const code = key.startsWith('#x') ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10);
    return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
  });
}

function cleanText(value: string): string {
  return value.replace(/\u0000/g, '').replace(/[ \t]+/g, ' ').replace(/\r/g, '').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_EXTRACTED_CHARS);
}

function extractDocx(buffer: Buffer): string {
  let eocd = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65_557); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('The DOCX archive is invalid.');
  const entries = buffer.readUInt16LE(eocd + 10);
  let cursor = buffer.readUInt32LE(eocd + 16);
  let documentXml: Buffer | undefined;
  for (let i = 0; i < entries; i++) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    if (name === 'word/document.xml') {
      if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('The DOCX document entry is invalid.');
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = buffer.subarray(start, start + compressedSize);
      documentXml = method === 0 ? Buffer.from(compressed) : method === 8 ? inflateRawSync(compressed, { maxOutputLength: 8 * 1024 * 1024 }) : undefined;
      break;
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  if (!documentXml) throw new Error('Could not read the DOCX document body.');
  const xml = documentXml.toString('utf8');
  const text = xml.replace(/<w:tab\b[^>]*\/>/g, '\t').replace(/<w:br\b[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
  return cleanText(decodeEntities(text));
}

function decodePdfLiteral(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] !== '\\') { out += raw[i]; continue; }
    const next = raw[++i];
    if (next === 'n') out += '\n';
    else if (next === 'r') out += '\r';
    else if (next === 't') out += '\t';
    else if (next === 'b') out += '\b';
    else if (next === 'f') out += '\f';
    else if (next === '\n') continue;
    else if (next === '\r') { if (raw[i + 1] === '\n') i++; }
    else if (/[0-7]/.test(next ?? '')) {
      let octal = next;
      for (let j = 0; j < 2 && /[0-7]/.test(raw[i + 1] ?? ''); j++) octal += raw[++i];
      out += String.fromCharCode(parseInt(octal, 8));
    } else out += next ?? '';
  }
  return out;
}

function pdfString(raw: string, hex = false): string {
  if (!hex) return decodePdfLiteral(raw);
  const bytes = Buffer.from(raw.replace(/\s/g, '').padEnd(Math.ceil(raw.replace(/\s/g, '').length / 2) * 2, '0'), 'hex');
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    let value = '';
    for (let i = 2; i + 1 < bytes.length; i += 2) value += String.fromCharCode(bytes.readUInt16BE(i));
    return value;
  }
  return bytes.toString('latin1');
}

function extractPdf(buffer: Buffer): string {
  const source = buffer.toString('latin1');
  const chunks: string[] = [];
  const streamPattern = /((?:<<[\s\S]*?>>)\s*stream\r?\n)([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamPattern.exec(source)) !== null) {
    let stream = Buffer.from(match[2], 'latin1');
    if (/\/FlateDecode\b/.test(match[1])) {
      try { stream = inflateSync(stream, { maxOutputLength: 8 * 1024 * 1024 }); } catch { continue; }
    }
    const content = stream.toString('latin1');
    const textOps = /\(((?:\\.|[^\\)])*)\)\s*Tj|<([\da-f\s]+)>\s*Tj|\[((?:[\s\S]*?))\]\s*TJ/g;
    let op: RegExpExecArray | null;
    while ((op = textOps.exec(content)) !== null) {
      if (op[1] !== undefined) chunks.push(pdfString(op[1]));
      else if (op[2] !== undefined) chunks.push(pdfString(op[2], true));
      else if (op[3] !== undefined) {
        const parts = /\(((?:\\.|[^\\)])*)\)|<([\da-f\s]+)>/g;
        let part: RegExpExecArray | null;
        while ((part = parts.exec(op[3])) !== null) chunks.push(part[1] !== undefined ? pdfString(part[1]) : pdfString(part[2], true));
      }
    }
  }
  const text = cleanText(chunks.join(' '));
  if (text.length < 20) throw new Error('No selectable text was found. This PDF may be scanned or image-only; OCR is not supported yet.');
  return text;
}

export function extractDocument(name: string, mimeType: string, buffer: Buffer): ExtractedDocument {
  const extension = name.toLowerCase().split('.').pop() ?? '';
  let text: string;
  if (['txt', 'md', 'csv', 'tsv', 'json', 'xml'].includes(extension) || mimeType.startsWith('text/')) {
    text = cleanText(buffer.toString('utf8'));
    if (!text) throw new Error('The document contains no readable text.');
    if (extension === 'json') {
      try { text = JSON.stringify(JSON.parse(text), null, 2).slice(0, MAX_EXTRACTED_CHARS); }
      catch { throw new Error('The JSON document is not valid.'); }
    }
  } else if (extension === 'docx') text = extractDocx(buffer);
  else if (extension === 'pdf' || mimeType === 'application/pdf') text = extractPdf(buffer);
  else throw new Error('Unsupported document type. Upload PDF, DOCX, TXT, MD, CSV, TSV, JSON or XML.');
  if (!text) throw new Error('No readable text was extracted from this document.');
  return { name: name.slice(0, 160), text };
}
