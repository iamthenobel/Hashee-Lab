import { describe, expect, it } from 'vitest';
import { classifyCompoundQuery, localCompoundReference } from './compound-search';

describe('PubChem compound query classification', () => {
  it('recognizes aromatic ring SMILES with paired ring indices', () => {
    expect(classifyCompoundQuery('c1ccccc1O')).toBe('smiles');
    expect(classifyCompoundQuery('c1ccccc1Cl')).toBe('smiles');
  });
  it('recognizes linear SMILES while keeping common formulas in the formula namespace', () => {
    expect(classifyCompoundQuery('CCO')).toBe('smiles');
    expect(classifyCompoundQuery('C6H6')).toBe('fastformula');
    expect(classifyCompoundQuery('CH3COOH')).toBe('fastformula');
  });
  it('continues to recognize names and identifiers', () => {
    expect(classifyCompoundQuery('phenol')).toBe('name');
    expect(classifyCompoundQuery('999')).toBe('cid');
  });

  it('preserves SMILES as a local structure reference if PubChem is offline', () => {
    expect(localCompoundReference('c1ccccc1Cl')).toEqual({
      name: 'c1ccccc1Cl',
      canonicalSmiles: 'c1ccccc1Cl',
      source: 'local reference',
      coordinates: 'not available'
    });
  });
});
