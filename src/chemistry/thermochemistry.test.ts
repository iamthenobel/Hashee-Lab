import { describe, expect, it } from 'vitest';
import { calculateCalorimeterHeat, calculateFormationEnthalpy, calculateHeat, calculateHessEnthalpy, reactionEnthalpyFromCalorimetry } from './thermochemistry';

describe('thermochemistry calculations', () => {
  it('calculates sensible heat with q = mcΔT', () => {
    const result = calculateHeat(100, 4.184, 20, 25);\n    expect(result.deltaTemperatureK).toBe(5);\n    expect(result.heatJ).toBeCloseTo(2092, 8);\n    expect(result.heatKJ).toBeCloseTo(2.092, 8);
  });
  it('supports cooling and validates physical inputs', () => {
    expect(calculateHeat(10, 2, 30, 20).heatJ).toBe(-200);
    expect(() => calculateHeat(0, 2, 20, 30)).toThrow(/mass/i);
    expect(() => calculateHeat(1, -2, 20, 30)).toThrow(/specific heat/i);
  });
  it('calculates calorimeter heat capacity', () => {
    expect(calculateCalorimeterHeat(500, 20, 22).heatJ).toBe(1000);
  });
  it('uses the reaction-surroundings sign convention and converts to molar enthalpy', () => {
    const result = reactionEnthalpyFromCalorimetry(4184, 0.1);\n    expect(result.reactionHeatJ).toBe(-4184);\n    expect(result.reactionEnthalpyKJPerMol).toBeCloseTo(-41.84, 10);
  });
  it('calculates reaction enthalpy from standard formation enthalpies', () => {
    const result = calculateFormationEnthalpy([{ coefficient: 1, enthalpyKJPerMol: -393.5 }], [{ coefficient: 1, enthalpyKJPerMol: -241.8 }, { coefficient: 1, enthalpyKJPerMol: -285.8 }]);
    expect(result.reactionEnthalpyKJPerMol).toBeCloseTo(-134.1, 8);
  });
  it('sums Hess-law steps, including reversed and scaled equations', () => {
    expect(calculateHessEnthalpy([{ multiplier: 1, enthalpyKJPerMol: 50 }, { multiplier: -1, enthalpyKJPerMol: 20 }, { multiplier: 2, enthalpyKJPerMol: -10 }]).reactionEnthalpyKJPerMol).toBe(10);
    expect(() => calculateHessEnthalpy([])).toThrow(/at least one/i);
  });
});
