import { describe, expect, it } from 'vitest';
import { parseFormula } from './formula';
import { balanceReaction, balanceSpeciesEquation, formatBalanced } from './balance';
import { elements } from '../data/elements';

describe('formula parser', () => {
  it('indexes all 118 elements', () => expect(elements).toHaveLength(118));
  it('calculates water', () => {
    const result = parseFormula('H2O');
    expect(result.composition).toEqual({ H: 2, O: 1 });
    expect(result.molarMass).toBeCloseTo(18.015, 3);
  });
  it('handles nested groups', () => expect(parseFormula('Al2(SO4)3').composition).toEqual({ Al: 2, S: 3, O: 12 }));
  it('handles hydrates', () => expect(parseFormula('CuSO4·5H2O').composition).toEqual({ Cu: 1, S: 1, O: 9, H: 10 }));
  it('handles ionic charges without counting charge as an element', () => expect(parseFormula('SO4^2-').charge).toBe(-2));
});

describe('reaction balancer', () => {
  it('balances ionic and radical species supplied as separate formulas', () => {
    expect(balanceSpeciesEquation(['Cl2', 'FeCl3'], ['FeCl4−', 'Cl+'])).toEqual([1, 1, 1, 1]);
    expect(balanceSpeciesEquation(['Br2'], ['Br·'])).toEqual([1, 2]);
    expect(balanceSpeciesEquation(['CH4', 'Br'], ['CH3·', 'HBr'])).toEqual([1, 1, 1, 1]);
  });
  it('balances methane chlorination', () => {
    const result = balanceReaction('CH4 + Cl2 → CH3Cl + HCl');
    expect(result.coefficients).toEqual([1, 1, 1, 1]);
    expect(formatBalanced(result)).toBe('CH4 + Cl2 → CH3Cl + HCl');
    expect(result.atomConserved).toBe(true);
    expect(result.chargeConserved).toBe(true);
  });
  it('balances water formation', () => expect(formatBalanced(balanceReaction('H2 + O2 -> H2O'))).toBe('2H2 + O2 → 2H2O'));
  it('balances iron oxidation', () => expect(formatBalanced(balanceReaction('Fe + O2 -> Fe2O3'))).toBe('4Fe + 3O2 → 2Fe2O3'));
});
