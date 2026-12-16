import { requireFinite, requirePositive } from './thermodynamics';

export type EntropyTerm = { coefficient: number; standardEntropyJPerMolK: number };

function sumEntropy(terms: EntropyTerm[], label: string): number {
  if (!terms.length) throw new RangeError(`At least one ${label.toLowerCase()} term is required.`);
  return terms.reduce((sum, term, index) => {
    requirePositive(term.coefficient, `${label} coefficient ${index + 1}`);
    requireFinite(term.standardEntropyJPerMolK, `${label} standard entropy ${index + 1}`);
    if (term.standardEntropyJPerMolK < 0) throw new RangeError('Standard molar entropy cannot be negative.');
    const next = sum + term.coefficient * term.standardEntropyJPerMolK;
    requireFinite(next, `${label} entropy sum`);
    return next;
  }, 0);
}

/** ΔrS° = ΣνS°(products) − ΣνS°(reactants), in J mol−1 K−1. */
export function calculateReactionEntropy(reactants: EntropyTerm[], products: EntropyTerm[]) {
  const reactantSum = sumEntropy(reactants, 'Reactant');
  const productSum = sumEntropy(products, 'Product');
  const reactionEntropyJPerMolK = productSum - reactantSum;
  requireFinite(reactionEntropyJPerMolK, 'Reaction entropy');
  return { reactantSum, productSum, reactionEntropyJPerMolK };
}

/** ΔrG° = ΔrH° − TΔrS°. Inputs: kJ mol−1, J mol−1 K−1, K. */
export function calculateGibbsEnergy(enthalpyKJPerMol: number, entropyJPerMolK: number, temperatureK: number) {
  requireFinite(enthalpyKJPerMol, 'Enthalpy');
  requireFinite(entropyJPerMolK, 'Entropy');
  requirePositive(temperatureK, 'Absolute temperature');
  const entropyTermKJPerMol = temperatureK * entropyJPerMolK / 1000;
  requireFinite(entropyTermKJPerMol, 'TΔS term');
  const gibbsKJPerMol = enthalpyKJPerMol - entropyTermKJPerMol;
  requireFinite(gibbsKJPerMol, 'Gibbs energy');
  return {
    entropyTermKJPerMol,
    gibbsKJPerMol,
    spontaneity: gibbsKJPerMol < 0 ? 'standard-state-forward-favoured' as const : gibbsKJPerMol > 0 ? 'standard-state-reverse-favoured' as const : 'standard-state-zero' as const
  };
}

/** Temperature at which ΔrG° = 0. Returns null when ΔS = 0 (no finite crossover). */
export function calculateCrossoverTemperature(enthalpyKJPerMol: number, entropyJPerMolK: number): number | null {
  requireFinite(enthalpyKJPerMol, 'Enthalpy');
  requireFinite(entropyJPerMolK, 'Entropy');
  if (entropyJPerMolK === 0) return null;
  const temperatureK = enthalpyKJPerMol * 1000 / entropyJPerMolK;
  return temperatureK > 0 && Number.isFinite(temperatureK) ? temperatureK : null;
}

/** Samples ΔrG° across positive absolute temperatures; values remain unrounded. */
export function calculateGibbsTemperatureSeries(enthalpyKJPerMol: number, entropyJPerMolK: number, temperaturesK: number[]) {
  requireFinite(enthalpyKJPerMol, 'Enthalpy');
  requireFinite(entropyJPerMolK, 'Entropy');
  if (!temperaturesK.length) throw new RangeError('Provide at least one temperature.');
  return temperaturesK.map((temperatureK) => ({
    temperatureK,
    ...calculateGibbsEnergy(enthalpyKJPerMol, entropyJPerMolK, temperatureK)
  }));
}
