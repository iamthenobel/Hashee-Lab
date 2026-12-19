import { describe, expect, it } from 'vitest';
import { parseFormula } from './formula';

describe('formula parser scientific boundary conditions', () => {
  it.each(['H0', 'H-1', 'C1.5', '()', 'H999999999999999999999', '2', 'H2..O', '(H2O', 'H2O)', 'Xx2'])('rejects invalid formula %s', (formula) => {
    expect(() => parseFormula(formula)).toThrow();
  });

  it('rejects excessive input length and atom counts', () => {
    expect(() => parseFormula('H'.repeat(257))).toThrow(/too long/i);
    expect(() => parseFormula('H1000001')).toThrow(/1,000,000/);
  });

  it('preserves standard hydrate composition and mass balance', () => {
    const result = parseFormula('CuSO4·5H2O');
    expect(result.composition).toEqual({ Cu: 1, S: 1, O: 9, H: 10 });
    expect(Object.values(result.massPercentages).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 10);
  });

  it('preserves ionic charge without including it in molar mass', () => {
    const neutral = parseFormula('SO4');
    const ion = parseFormula('SO4^2-');
    expect(ion.charge).toBe(-2);
    expect(ion.molarMass).toBe(neutral.molarMass);
  });
});
