import { PHYSICAL_CONSTANTS, requireFinite, requirePositive } from './thermodynamics';
import { solveEquilibriumExtent, type EquilibriumSpecies } from './equilibrium';

export type ChargedSpecies = {
  name: string;
  concentrationM: number;
  charge: number;
  coefficient: number;
  side: 'reactant' | 'product';
};

/** van ’t Hoff relation, assuming ΔrH° is temperature-independent over the interval. */
export function calculateVanTHoffConstant(k1: number, deltaHkJPerMol: number, t1K: number, t2K: number) {
  requirePositive(k1, 'Reference equilibrium constant');
  requireFinite(deltaHkJPerMol, 'Reaction enthalpy');
  requirePositive(t1K, 'Reference temperature');
  requirePositive(t2K, 'Target temperature');
  const exponent = -(deltaHkJPerMol * 1000 / PHYSICAL_CONSTANTS.gasConstant) * (1 / t2K - 1 / t1K);
  if (!Number.isFinite(exponent) || Math.abs(exponent) > 700) throw new RangeError('van ’t Hoff estimate exceeds the numerically representable range.');
  const k2 = k1 * Math.exp(exponent);
  requirePositive(k2, 'Estimated equilibrium constant');
  return { k2, exponent, deltaInverseTemperature: 1 / t2K - 1 / t1K };
}

/** Solve weak monoprotic acid HA ⇌ H+ + A− together with water autoionization. */
export function solveWeakAcidEquilibrium(totalConcentrationM: number, ka: number, kw = 1e-14) {
  requireFinite(totalConcentrationM, 'Analytical acid concentration');
  if (totalConcentrationM < 0) throw new RangeError('Analytical acid concentration cannot be negative.');
  requirePositive(ka, 'Acid dissociation constant Ka');
  requirePositive(kw, 'Water ion-product constant Kw');
  const chargeBalance = (h: number) => h - kw / h - totalConcentrationM * ka / (ka + h);
  let low = 1e-16, high = 100;
  let fLow = chargeBalance(low), fHigh = chargeBalance(high);
  if (!(fLow <= 0 && fHigh >= 0)) throw new RangeError('Could not bracket the acid–base charge-balance solution.');
  let h = Math.sqrt(kw);
  let iterations = 0;
  for (; iterations < 240; iterations++) {
    h = (low + high) / 2;
    const f = chargeBalance(h);
    if (Math.abs(f) <= Math.max(1e-16, h * 1e-12)) break;
    if (f < 0) low = h; else high = h;
  }
  const hydroxide = kw / h;
  const conjugateBase = totalConcentrationM * ka / (ka + h);
  const acid = totalConcentrationM - conjugateBase;
  const pH = -Math.log10(h);
  return {
    hydrogenM: h,
    hydroxideM: hydroxide,
    acidM: acid,
    conjugateBaseM: conjugateBase,
    pH,
    pOH: -Math.log10(hydroxide),
    fractionDissociated: totalConcentrationM === 0 ? 0 : conjugateBase / totalConcentrationM,
    iterations,
    chargeBalanceResidualM: h - hydroxide - conjugateBase
  };
}

/** Davies approximation at 25 °C; activities are dimensionless with c° = 1 mol L−1. */
export function calculateDaviesActivities<T extends Pick<ChargedSpecies, 'name' | 'concentrationM' | 'charge'>>(species: T[]) {
  const seen = new Set<string>();
  let ionicStrengthM = 0;
  for (const item of species) {
    const name = item.name.trim();
    if (!name || seen.has(name.toLowerCase())) throw new RangeError('Activity species names must be non-empty and unique.');
    seen.add(name.toLowerCase());
    requireFinite(item.concentrationM, name + ' concentration');
    if (item.concentrationM < 0) throw new RangeError(name + ' concentration cannot be negative.');
    requireFinite(item.charge, name + ' charge');
    ionicStrengthM += 0.5 * item.concentrationM * item.charge ** 2;
  }
  requireFinite(ionicStrengthM, 'Ionic strength');
  const rootI = Math.sqrt(ionicStrengthM);
  const A = 0.509;
  const results = species.map(item => {
    const log10Gamma = -A * item.charge ** 2 * (rootI / (1 + rootI) - 0.3 * ionicStrengthM);
    const activityCoefficient = 10 ** log10Gamma;
    const activity = activityCoefficient * (item.concentrationM / 1); // c° = 1 mol L−1
    requireFinite(activityCoefficient, item.name + ' activity coefficient');
    requireFinite(activity, item.name + ' activity');
    return { ...item, log10Gamma, activityCoefficient, activity };
  });
  return {
    ionicStrengthM,
    species: results,
    warning: ionicStrengthM > 0.5
      ? 'Ionic strength exceeds the usual Davies working range (~0.5 mol L−1); use a more appropriate activity model or measured activity data.'
      : 'Davies approximation at 25 °C; solvent-specific and temperature-dependent effects are not included.'
  };
}

/** Dimensionless activity-based Q; omit pure solids and pure liquids from the supplied species list. */
export function calculateActivityReactionQuotient(species: ChargedSpecies[]) {
  if (species.length < 2) throw new RangeError('At least two dissolved species are required.');
  for (const item of species) requirePositive(item.coefficient, item.name + ' stoichiometric coefficient');
  const activityData = calculateDaviesActivities(species);
  let logQ = 0;
  let zeroReactant = false, zeroProduct = false;
  for (const item of activityData.species) {
    if (item.activity === 0) {
      if (item.side === 'reactant') zeroReactant = true;
      else zeroProduct = true;
    } else {
      logQ += (item.side === 'product' ? 1 : -1) * item.coefficient * Math.log(item.activity);
    }
  }
  if (zeroReactant && zeroProduct) throw new RangeError('Activity quotient is indeterminate because both sides contain zero activity.');
  const log10Q = logQ / Math.LN10;
  const quotient = zeroReactant ? Infinity : zeroProduct ? 0 : Math.exp(logQ);
  if (!Number.isFinite(quotient) && quotient !== Infinity) throw new RangeError('Activity quotient is outside the supported numeric range.');
  return { ...activityData, quotient, log10Q };
}

export function analyzeEquilibriumSensitivity(species: EquilibriumSpecies[], equilibriumConstant: number, relativeStep = 0.01) {
  requirePositive(relativeStep, 'Relative sensitivity step');
  if (relativeStep >= 0.5) throw new RangeError('Relative sensitivity step must be below 0.5.');
  const baseline = solveEquilibriumExtent(species, equilibriumConstant);
  const delta = Math.log(1 + relativeStep);
  const plus = solveEquilibriumExtent(species, equilibriumConstant * Math.exp(delta));
  const minus = solveEquilibriumExtent(species, equilibriumConstant * Math.exp(-delta));
  const derivative = (plus.extentM - minus.extentM) / (2 * delta);
  requireFinite(derivative, 'Equilibrium extent sensitivity');
  return {
    baselineExtentM: baseline.extentM,
    extentDerivativePerLogK: derivative,
    plusExtentM: plus.extentM,
    minusExtentM: minus.extentM,
    relativeStep,
    solverConverged: baseline.converged && plus.converged && minus.converged
  };
}

export type EquilibriumPerturbation =
  | { type: 'concentration'; speciesIndex: number; deltaM: number }
  | { type: 'volume'; volumeRatio: number }
  | { type: 'temperature'; referenceTemperatureK: number; targetTemperatureK: number; reactionEnthalpyKJPerMol: number };

export function simulateEquilibriumPerturbation(species: EquilibriumSpecies[], equilibriumConstant: number, perturbation: EquilibriumPerturbation) {
  const baseline = solveEquilibriumExtent(species, equilibriumConstant);
  let perturbedSpecies = species.map(item => ({ ...item }));
  let perturbedK = equilibriumConstant;
  let explanation = '';
  if (perturbation.type === 'concentration') {
    if (!Number.isInteger(perturbation.speciesIndex) || perturbation.speciesIndex < 0 || perturbation.speciesIndex >= species.length) {
      throw new RangeError('Select a valid species for the concentration perturbation.');
    }
    requireFinite(perturbation.deltaM, 'Concentration change');
    const selected = perturbedSpecies[perturbation.speciesIndex];
    selected.initialConcentrationM += perturbation.deltaM;
    if (selected.initialConcentrationM < 0) throw new RangeError('Perturbation cannot produce a negative initial concentration.');
    explanation = 'A concentration change shifts Q relative to K; K is unchanged at constant temperature.';
  } else if (perturbation.type === 'volume') {
    requirePositive(perturbation.volumeRatio, 'Final-to-initial volume ratio');
    perturbedSpecies = perturbedSpecies.map(item => ({ ...item, initialConcentrationM: item.initialConcentrationM / perturbation.volumeRatio }));
    explanation = 'All dissolved concentrations are scaled by V₁/V₂; K is unchanged at constant temperature. Pure solids and liquids are not represented.';
  } else {
    const vanthoff = calculateVanTHoffConstant(equilibriumConstant, perturbation.reactionEnthalpyKJPerMol, perturbation.referenceTemperatureK, perturbation.targetTemperatureK);
    perturbedK = vanthoff.k2;
    explanation = 'Temperature changes K through the van ’t Hoff relation; assumes constant ΔrH° over the interval and fixed volume.';
  }
  const after = solveEquilibriumExtent(perturbedSpecies, perturbedK);
  return {
    before: { equilibriumConstant, extentM: baseline.extentM, states: baseline.states },
    after: { equilibriumConstant: perturbedK, extentM: after.extentM, states: after.states, quotient: after.quotient, converged: after.converged },
    extentShiftM: after.extentM - baseline.extentM,
    explanation
  };
}
