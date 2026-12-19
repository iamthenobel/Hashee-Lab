import { describe, expect, it } from 'vitest';
import { constantTimeStringEqual, hasOnlyKeys, isPlainRecord } from './security';

describe('security input primitives', () => {
  it('accepts plain records and rejects arrays and null', () => {
    expect(isPlainRecord({ role: 'user' })).toBe(true);
    expect(isPlainRecord([])).toBe(false);
    expect(isPlainRecord(null)).toBe(false);
  });
  it('rejects unexpected object properties', () => {
    expect(hasOnlyKeys({ role: 'user' }, ['role'])).toBe(true);
    expect(hasOnlyKeys({ role: 'user', admin: true }, ['role'])).toBe(false);
  });
  it('compares shared secrets safely for unequal and equal lengths', () => {
    expect(constantTimeStringEqual('secret-value', 'secret-value')).toBe(true);
    expect(constantTimeStringEqual('secret-value', 'different')).toBe(false);
    expect(constantTimeStringEqual('secret-value', '')).toBe(false);
  });
});
