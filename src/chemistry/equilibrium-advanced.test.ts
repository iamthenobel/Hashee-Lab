import { describe, expect, it } from 'vitest';
import { calculateActivityReactionQuotient, calculateDaviesActivities, calculateVanTHoffConstant, solveWeakAcidEquilibrium, analyzeEquilibriumSensitivity, simulateEquilibriumPerturbation } from './equilibrium-advanced';
import type { EquilibriumSpecies } from './equilibrium';

const reaction: EquilibriumSpecies[] = [
  { name: 'A', coefficient: 1, side: 'reactant', initialConcentrationM: 1 },
  { name: 'B', coefficient: 1, side: 'reactant', initialConcentrationM: 1 },
  { name: 'C', coefficient: 1, side: 'product', initialConcentrationM: 0 }
];

describe('advanced equilibrium calculations', () => {
  it('applies the van ’t Hoff relation with the correct temperature trend', () => {
    const exothermic = calculateVanTHoffConstant(10, -50, 298.15, 350);
    const endothermic = calculateVanTHoffConstant(10, 50, 298.15, 350);
    expect(exothermic.k2).toBeLessThan(10);
    expect(endothermic.k2).toBeGreaterThan(10);
    expect(calculateVanTHoffConstant(10, 0, 298.15, 400).k2).toBeCloseTo(10);
    expect(() => calculateVanTHoffConstant(10, 50, 0, 300)).toThrow();
  });

  it('solves weak-acid dissociation with water autoionization and charge balance', () => {
    const result = solveWeakAcidEquilibrium(0.1, 1.8e-5);
    expect(result.pH).toBeGreaterThan(2.8);
    expect(result.pH).toBeLessThan(3.1);
    expect(result.fractionDissociated).toBeGreaterThan(0);
    expect(Math.abs(result.chargeBalanceResidualM)).toBeLessThan(1e-12);
    expect(solveWeakAcidEquilibrium(0, 1e-5).pH).toBeCloseTo(7, 5);
    expect(() => solveWeakAcidEquilibrium(-1, 1e-5)).toThrow();
  });

  it('calculates ionic strength and Davies activity coefficients', () => {
    const result = calculateDaviesActivities([
      { name: 'Na+', concentrationM: 0.01, charge: 1 },
      { name: 'Cl-', concentrationM: 0.01, charge: -1 }
    ]);
    expect(result.ionicStrengthM).toBeCloseTo(0.01);
    expect(result.species[0].activityCoefficient).toBeLessThan(1);
    expect(result.species[0].activityCoefficient).toBeCloseTo(result.species[1].activityCoefficient);
  });

  it('calculates activity-based reaction quotient and flags high ionic strength', () => {
    const result = calculateActivityReactionQuotient([
      { name: 'A+', concentrationM: 0.01, charge: 1, coefficient: 1, side: 'reactant' },
      { name: 'B-', concentrationM: 0.01, charge: -1, coefficient: 1, side: 'reactant' },
      { name: 'AB', concentrationM: 0.001, charge: 0, coefficient: 1, side: 'product' }
    ]);
    expect(result.quotient).toBeGreaterThan(0);
    expect(result.log10Q).toBeGreaterThan(0);
    const concentrated = calculateDaviesActivities([{ name: 'M2+', concentrationM: 1, charge: 2 }]);
    expect(concentrated.warning).toContain('exceeds');
  });

  it('estimates local sensitivity of equilibrium extent to ln K', () => {
    const result = analyzeEquilibriumSensitivity(reaction, 4);
    expect(result.solverConverged).toBe(true);
    expect(result.extentDerivativePerLogK).toBeGreaterThan(0);
    expect(result.baselineExtentM).toBeGreaterThan(0);
  });

  it('simulates concentration, volume and temperature perturbations', () => {
    const concentration = simulateEquilibriumPerturbation(reaction, 4, { type: 'concentration', speciesIndex: 0, deltaM: 0.5 });
    expect(concentration.after.extentM).toBeGreaterThan(concentration.before.extentM);
    const expansion = simulateEquilibriumPerturbation(reaction, 4, { type: 'volume', volumeRatio: 2 });
    expect(expansion.after.states[0].initialConcentrationM).toBeCloseTo(0.5);
    const heating = simulateEquilibriumPerturbation(reaction, 4, { type: 'temperature', referenceTemperatureK: 298.15, targetTemperatureK: 350, reactionEnthalpyKJPerMol: -50 });
    expect(heating.after.equilibriumConstant).toBeLessThan(4);
    expect(() => simulateEquilibriumPerturbation(reaction, 4, { type: 'volume', volumeRatio: 0 })).toThrow();
  });
});
