import { describe, expect, it } from 'vitest';
import { extractDocument } from './document-extract';

function createPdf(content: string): Buffer {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}

describe('AI chat document extraction', () => {
  it('extracts plain text and trims control characters', async () => {
    expect((await extractDocument('notes.txt', 'text/plain', Buffer.from('Acid-base chemistry\n\n  pH and pKa\0'))).text).toContain('pH and pKa');
  });

  it('validates and formats JSON documents', async () => {
    expect((await extractDocument('data.json', 'application/json', Buffer.from('{"pH":7}'))).text).toContain('"pH": 7');
    await expect(extractDocument('bad.json', 'application/json', Buffer.from('{bad'))).rejects.toThrow(/valid/i);
  });

  it('extracts selectable text from a PDF with page boundaries', async () => {
    const pdf = createPdf('BT /F1 12 Tf 72 720 Td (Water is a polar molecule. Caf\\351) Tj ET');
    const result = await extractDocument('notes.pdf', 'application/pdf', pdf);
    expect(result.text).toContain('PAGE 1');
    expect(result.text).toContain('Water is a polar molecule.');
    expect(result.text).toContain('Café');
  });

  it('rejects path-like filenames and mismatched file signatures', async () => {
    await expect(extractDocument('../notes.txt', 'text/plain', Buffer.from('text'))).rejects.toThrow(/filename/i);
    await expect(extractDocument('..\\\\notes.txt', 'text/plain', Buffer.from('text'))).rejects.toThrow(/filename/i);
    await expect(extractDocument('fake.pdf', 'application/pdf', Buffer.from('not a pdf'))).rejects.toThrow(/signature/i);
    await expect(extractDocument('fake.docx', 'application/zip', Buffer.from('not a zip'))).rejects.toThrow(/signature/i);
  });

  it('rejects unsupported formats and image-only PDFs', async () => {
    await expect(extractDocument('scan.pdf', 'application/pdf', Buffer.from('%PDF-1.4'))).rejects.toThrow(/PDF|invalid|header/i);
    await expect(extractDocument('book.doc', 'application/msword', Buffer.from('text'))).rejects.toThrow(/unsupported/i);
  });
});
