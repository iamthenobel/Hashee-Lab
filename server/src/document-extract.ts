import { inflateRawSync } from 'node:zlib';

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
  if (eocd + 22 > buffer.length || buffer.readUInt16LE(eocd + 4) !== 0 || buffer.readUInt16LE(eocd + 6) !== 0) throw new Error('The DOCX archive uses an unsupported ZIP layout.');
  const entries = buffer.readUInt16LE(eocd + 10);
  const directorySize = buffer.readUInt32LE(eocd + 12);
  const directoryOffset = buffer.readUInt32LE(eocd + 16);
  if (entries < 1 || entries > 256 || directoryOffset + directorySize > eocd || directoryOffset > buffer.length) throw new Error('The DOCX archive directory is invalid or too large.');
  const directoryEnd = directoryOffset + directorySize;
  let cursor = directoryOffset;
  let documentXml: Buffer | undefined;
  for (let i = 0; i < entries; i++) {
    if (cursor + 46 > directoryEnd || buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error('The DOCX archive directory entry is invalid.');
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const flags = buffer.readUInt16LE(cursor + 8);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    if (cursor + 46 + nameLength + extraLength + commentLength > directoryEnd) throw new Error('The DOCX archive directory entry is truncated.');
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    if (name === 'word/document.xml') {
      if ((flags & 1) !== 0 || ![0, 8].includes(method) || uncompressedSize > 8 * 1024 * 1024 || compressedSize > 8 * 1024 * 1024 || (compressedSize > 0 && uncompressedSize / compressedSize > 100)) throw new Error('The DOCX document entry exceeds safe extraction limits.');
      if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('The DOCX document entry is invalid.');
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + localNameLength + localExtraLength;
      if (start < 0 || start + compressedSize > buffer.length || start + compressedSize > directoryOffset) throw new Error('The DOCX document data is outside the archive bounds.');
      const compressed = buffer.subarray(start, start + compressedSize);
      documentXml = method === 0 ? Buffer.from(compressed) : inflateRawSync(compressed, { maxOutputLength: 8 * 1024 * 1024 });
      if (documentXml.length !== uncompressedSize) throw new Error('The DOCX document size does not match its archive metadata.');
      break;
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  if (!documentXml) throw new Error('Could not read the DOCX document body.');
  const xml = documentXml.toString('utf8');
  const text = xml.replace(/<w:tab\b[^>]*\/>/g, '\t').replace(/<w:br\b[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
  return cleanText(decodeEntities(text));
}

async function extractPdf(buffer: Buffer): Promise<string> {
  // Load PDF.js only when a PDF is actually uploaded. This keeps its optional
  // canvas/polyfill initialization out of normal AI chat and code-generation startup.
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const cMapPath = new URL('../../node_modules/pdfjs-dist/cmaps/', import.meta.url).href;
  const standardFontPath = new URL('../../node_modules/pdfjs-dist/standard_fonts/', import.meta.url).href;
  const cMapUrl = cMapPath.endsWith('/') ? cMapPath : cMapPath + '/';
  const standardFontDataUrl = standardFontPath.endsWith('/') ? standardFontPath : standardFontPath + '/';
  const loadingTask = getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    cMapUrl,
    cMapPacked: true,
    standardFontDataUrl,
    stopAtErrors: false
  });
  try {
    const pdf = await loadingTask.promise;
    if (pdf.numPages > 300) throw new Error('This PDF has too many pages to analyze (maximum 300).');
    const pages: string[] = [];
    let remaining = MAX_EXTRACTED_CHARS;
    for (let pageNumber = 1; pageNumber <= pdf.numPages && remaining > 0; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items
        .map(item => {
          if (!('str' in item) || typeof item.str !== 'string') return '';
          return item.str + (item.hasEOL ? '\n' : ' ');
        })
        .join('')
        .trim();
      if (pageText) {
        const section = `========== PAGE ${pageNumber} ==========\n\n${pageText}`;
        const clipped = section.slice(0, remaining);
        pages.push(clipped);
        remaining -= clipped.length;
      }
      page.cleanup();
    }
    const text = cleanText(pages.join('\n\n'));
    if (text.length < 20) throw new Error('No selectable text was found. This PDF may be scanned or image-only; OCR is not supported yet.');
    return text;
  } finally {
    await loadingTask.destroy();
  }
}

export async function extractDocument(name: string, mimeType: string, buffer: Buffer): Promise<ExtractedDocument> {
  if (typeof name !== 'string' || !name || name.length > 240 || name === '.' || name === '..' || name.includes('/') || [...name].some(character => character.charCodeAt(0) === 92) || [...name].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) throw new Error('The document filename is invalid.');
  const extension = name.toLowerCase().split('.').pop() ?? '';
  const normalizedMime = mimeType.toLowerCase().split(';')[0].trim();
  const textExtensions = ['txt', 'md', 'csv', 'tsv', 'json', 'xml'];
  const validTextMime = ['application/json', 'application/xml', 'text/plain', 'text/csv', 'text/markdown', 'text/tab-separated-values', 'application/octet-stream'].includes(normalizedMime);
  if (textExtensions.includes(extension) && !validTextMime) throw new Error('The document type does not match its filename.');
  if (extension === 'pdf' && !['application/pdf', 'application/octet-stream'].includes(normalizedMime)) throw new Error('The document type does not match its filename.');
  if (extension === 'docx' && !['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream'].includes(normalizedMime)) throw new Error('The document type does not match its filename.');
  let text: string;
  if (textExtensions.includes(extension)) {
    text = cleanText(buffer.toString('utf8'));
    if (!text) throw new Error('The document contains no readable text.');
    if (extension === 'json') {
      try { text = JSON.stringify(JSON.parse(text), null, 2).slice(0, MAX_EXTRACTED_CHARS); }
      catch { throw new Error('The JSON document is not valid.'); }
    }
  } else if (extension === 'docx') {
    if (buffer.length < 22 || buffer.readUInt32LE(0) !== 0x04034b50) throw new Error('The DOCX archive signature is invalid.');
    text = extractDocx(buffer);
  } else if (extension === 'pdf') {
    if (buffer.toString('ascii', 0, 5) !== '%PDF-') throw new Error('The PDF file signature is invalid.');
    text = await extractPdf(buffer);
  }
  else throw new Error('Unsupported document type. Upload PDF, DOCX, TXT, MD, CSV, TSV, JSON or XML.');
  if (!text) throw new Error('No readable text was extracted from this document.');
  return { name: name.slice(0, 160), text };
}
