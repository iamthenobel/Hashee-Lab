import { requireFinite, requirePositive } from './thermodynamics';

export type FormationTerm = { coefficient: number; enthalpyKJPerMol: number };
export type HessStep = { multiplier: number; enthalpyKJPerMol: number };

export function calculateHeat(massG: number, specificHeatJPerGK: number, initialTemperatureC: number, finalTemperatureC: number) {
  requirePositive(massG, 'Mass');
  requirePositive(specificHeatJPerGK, 'Specific heat capacity');
  requireFinite(initialTemperatureC, 'Initial temperature');
  requireFinite(finalTemperatureC, 'Final temperature');
  const deltaTemperatureK = finalTemperatureC - initialTemperatureC;
  const heatJ = massG * specificHeatJPerGK * deltaTemperatureK;
  return { deltaTemperatureK, heatJ, heatKJ: heatJ / 1000 };
}

export function calculateCalorimeterHeat(calorimeterConstantJPerK: number, initialTemperatureC: number, finalTemperatureC: number) {
  requirePositive(calorimeterConstantJPerK, 'Calorimeter heat capacity');
  requireFinite(initialTemperatureC, 'Initial temperature');
  requireFinite(finalTemperatureC, 'Final temperature');
  const deltaTemperatureK = finalTemperatureC - initialTemperatureC;
  const heatJ = calorimeterConstantJPerK * deltaTemperatureK;
  return { deltaTemperatureK, heatJ, heatKJ: heatJ / 1000 };
}

/** q_rxn = -q_surroundings; returns the molar reaction enthalpy in kJ mol−1. */
export function reactionEnthalpyFromCalorimetry(surroundingsHeatJ: number, reactedMoles: number) {
  requireFinite(surroundingsHeatJ, 'Surroundings heat');
  requirePositive(reactedMoles, 'Reacted amount');
  const reactionHeatJ = -surroundingsHeatJ;
  return { reactionHeatJ, reactionEnthalpyKJPerMol: reactionHeatJ / reactedMoles / 1000 };
}

export function calculateFormationEnthalpy(reactants: FormationTerm[], products: FormationTerm[]) {
  if (!reactants.length || !products.length) throw new RangeError('At least one reactant and one product term are required.');
  const sum = (terms: FormationTerm[], label: string) => terms.reduce((total, term, index) => {
    requirePositive(term.coefficient, `${label} coefficient ${index + 1}`);
    requireFinite(term.enthalpyKJPerMol, `${label} formation enthalpy ${index + 1}`);
    return total + term.coefficient * term.enthalpyKJPerMol;
  }, 0);
  const reactantSum = sum(reactants, 'Reactant');
  const productSum = sum(products, 'Product');
  return { reactantSum, productSum, reactionEnthalpyKJPerMol: productSum - reactantSum };
}

/** Signed multipliers encode reversing (negative) and scaling (magnitude) Hess-law steps. */
export function calculateHessEnthalpy(steps: HessStep[]) {
  if (!steps.length) throw new RangeError('Add at least one Hess-law step.');
  const contributions = steps.map((step, index) => {
    requireFinite(step.multiplier, `Step ${index + 1} multiplier`);
    requireFinite(step.enthalpyKJPerMol, `Step ${index + 1} enthalpy`);
    if (step.multiplier === 0) throw new RangeError(`Step ${index + 1} multiplier cannot be zero.`);
    return step.multiplier * step.enthalpyKJPerMol;
  });
  return { contributions, reactionEnthalpyKJPerMol: contributions.reduce((a, b) => a + b, 0) };
}
