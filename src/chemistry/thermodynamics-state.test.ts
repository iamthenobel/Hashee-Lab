import { describe, expect, it } from 'vitest';
import {
  calculateCrossoverTemperature,
  calculateGibbsEnergy,
  calculateGibbsTemperatureSeries,
  calculateReactionEntropy
} from './thermodynamics-state';

describe('thermodynamic state functions', () => {
  it('calculates reaction entropy from stoichiometric standard entropies', () => {
    const result = calculateReactionEntropy(
      [{ coefficient: 2, standardEntropyJPerMolK: 130 }],
      [{ coefficient: 1, standardEntropyJPerMolK: 210 }]
    );
    expect(result.reactantSum).toBe(260);
    expect(result.productSum).toBe(210);
    expect(result.reactionEntropyJPerMolK).toBe(-50);
  });

  it('calculates Gibbs energy with J-to-kJ entropy conversion', () => {
    const result = calculateGibbsEnergy(-100, -200, 298.15);
    expect(result.entropyTermKJPerMol).toBeCloseTo(-59.63, 2);
    expect(result.gibbsKJPerMol).toBeCloseTo(-40.37, 2);
    expect(result.spontaneity).toBe('standard-state-forward-favoured');
  });

  it('classifies positive and zero Gibbs energy', () => {
    expect(calculateGibbsEnergy(20, 10, 300).spontaneity).toBe('standard-state-reverse-favoured');
    expect(calculateGibbsEnergy(0, 0, 300).spontaneity).toBe('standard-state-zero');
  });

  it('returns a positive crossover temperature when physically meaningful', () => {
    expect(calculateCrossoverTemperature(50, 100)).toBe(500);
    expect(calculateCrossoverTemperature(-50, 100)).toBeNull();
    expect(calculateCrossoverTemperature(50, 0)).toBeNull();
  });

  it('samples Gibbs energy at requested temperatures', () => {
    const values = calculateGibbsTemperatureSeries(10, 50, [200, 400]);
    expect(values.map((item) => item.gibbsKJPerMol)).toEqual([0, -10]);
  });

  it('rejects invalid temperatures and entropy inputs', () => {
    expect(() => calculateGibbsEnergy(1, 1, 0)).toThrow(/greater than zero/);
    expect(() => calculateReactionEntropy([], [{ coefficient: 1, standardEntropyJPerMolK: 1 }])).toThrow();
    expect(() => calculateReactionEntropy([{ coefficient: -1, standardEntropyJPerMolK: 1 }], [{ coefficient: 1, standardEntropyJPerMolK: 1 }])).toThrow();
    expect(() => calculateGibbsEnergy(1, Number.NaN, 300)).toThrow(/finite/);
    expect(() => calculateGibbsEnergy(1e308, 1e308, 1e308)).toThrow(/finite/);
  });
});
