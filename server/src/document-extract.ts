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
    if (cursor + 46 + nameLength + extraLength + commentLength > buffer.length) throw new Error('The DOCX archive directory is malformed.');
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    if (name === 'word/document.xml') {
      if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('The DOCX document entry is invalid.');
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + localNameLength + localExtraLength;
      if (start < 0 || compressedSize > buffer.length || start + compressedSize > buffer.length) throw new Error('The DOCX document entry is outside the archive bounds.');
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
  if (typeof name !== 'string' || name.length > 240 || name.includes('/') || name.includes('\\') || /[\u0000-\u001f\u007f]/.test(name) || name === '.' || name === '..') throw new Error('The document filename is invalid.');
  if (typeof mimeType !== 'string' || mimeType.length > 120 || buffer.length === 0 || buffer.length > 5 * 1024 * 1024) throw new Error('The document metadata or size is invalid.');
  const extension = name.toLowerCase().split('.').pop() ?? '';
  let text: string;
  const textExtensions = ['txt', 'md', 'csv', 'tsv', 'json', 'xml'];
  if (textExtensions.includes(extension)) {
    text = cleanText(buffer.toString('utf8'));
    if (!text) throw new Error('The document contains no readable text.');
    if (extension === 'json') {
      try { text = JSON.stringify(JSON.parse(text), null, 2).slice(0, MAX_EXTRACTED_CHARS); }
      catch { throw new Error('The JSON document is not valid.'); }
    }
  } else if (extension === 'docx') {
    if (!['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/octet-stream'].includes(mimeType) || buffer.length < 4 || buffer.readUInt32LE(0) !== 0x04034b50) throw new Error('The DOCX file signature or media type is invalid.');
    text = extractDocx(buffer);
  } else if (extension === 'pdf') {
    if (mimeType !== 'application/pdf' || buffer.toString('ascii', 0, 5) !== '%PDF-') throw new Error('The PDF file signature or media type is invalid.');
    text = await extractPdf(buffer);
  } else throw new Error('Unsupported document type. Upload PDF, DOCX, TXT, MD, CSV, TSV, JSON or XML.');
  if (!text) throw new Error('No readable text was extracted from this document.');
  return { name: name.slice(0, 160), text };
}
