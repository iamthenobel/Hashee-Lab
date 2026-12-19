import { describe, expect, it } from 'vitest';
import { validateBetaFeedback } from './beta-feedback';
const valid = { category: 'bug', severity: 'high', summary: 'Equation tool returns an error', description: 'The balanced equation result differs from the expected atom count.', steps: 'Open Reactions, enter H2 + O2, then balance.', expected: '2 H2 + O2 -> 2 H2O', actual: 'The tool reports no balance.', route: '/reactions', app_version: 'beta-1' };
describe('validateBetaFeedback', () => {
  it('accepts a valid report', () => { expect(validateBetaFeedback(valid).ok).toBe(true); });
  it('rejects unknown fields', () => { expect(validateBetaFeedback({ ...valid, email: 'person@example.com' })).toMatchObject({ ok: false }); });
  it('rejects invalid category and severity', () => { expect(validateBetaFeedback({ ...valid, category: 'other' })).toMatchObject({ ok: false }); expect(validateBetaFeedback({ ...valid, severity: 'urgent' })).toMatchObject({ ok: false }); });
  it('rejects short and oversized reports', () => { expect(validateBetaFeedback({ ...valid, description: 'Too short' })).toMatchObject({ ok: false }); expect(validateBetaFeedback({ ...valid, summary: 'x'.repeat(141) })).toMatchObject({ ok: false }); });
  it('rejects query strings in page routes', () => { expect(validateBetaFeedback({ ...valid, route: '/ai-chat?prompt=secret' })).toMatchObject({ ok: false }); });
  it('trims accepted fields', () => { const result = validateBetaFeedback({ ...valid, summary: '  Valid title  ' }); expect(result.ok && result.value.summary).toBe('Valid title'); });
});
