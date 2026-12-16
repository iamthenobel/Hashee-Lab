import { describe, expect, it } from 'vitest';
import { extractDocument } from './document-extract';

describe('AI chat document extraction', () => {
  it('extracts plain text and trims control characters', () => {
    expect(extractDocument('notes.txt', 'text/plain', Buffer.from('Acid-base chemistry\n\n  pH and pKa\0')).text).toContain('pH and pKa');
  });

  it('validates and formats JSON documents', () => {
    expect(extractDocument('data.json', 'application/json', Buffer.from('{"pH":7}')).text).toContain('"pH": 7');
    expect(() => extractDocument('bad.json', 'application/json', Buffer.from('{bad'))).toThrow(/valid/i);
  });

  it('extracts selectable text from a basic PDF content stream', () => {
    const pdf = '%PDF-1.4\n1 0 obj\n<< /Length 30 >>\nstream\nBT (Water is a polar molecule.) Tj ET\nendstream\nendobj';
    expect(extractDocument('notes.pdf', 'application/pdf', Buffer.from(pdf, 'latin1')).text).toContain('Water is a polar molecule.');
  });

  it('rejects unsupported formats and image-only PDFs', () => {
    expect(() => extractDocument('scan.pdf', 'application/pdf', Buffer.from('%PDF-1.4'))).toThrow(/scanned|image-only/i);
    expect(() => extractDocument('book.doc', 'application/msword', Buffer.from('text'))).toThrow(/unsupported/i);
  });
});
