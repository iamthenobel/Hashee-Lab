import { balanceSpeciesEquation } from './balance';

export type EquationSpecies = { name: string; formula?: string; structureQuery?: string };
export type StepEquationSource = {
  stepEquation?: { reactants: EquationSpecies[]; products: EquationSpecies[] };
  structures?: Array<EquationSpecies & { role: 'before' | 'intermediate' | 'after' }>;
  conditions?: string[];
  arrow?: 'forward' | 'reversible' | 'equilibrium';
};

function equationSides(step: StepEquationSource) {
  const reactants = step.stepEquation?.reactants?.length
    ? step.stepEquation.reactants
    : step.structures?.filter((species) => species.role === 'before') ?? [];
  const products = step.stepEquation?.products?.length
    ? step.stepEquation.products
    : step.structures?.filter((species) => species.role === 'after').length
      ? step.structures.filter((species) => species.role === 'after')
      : step.structures?.filter((species) => species.role === 'intermediate') ?? [];
  return { reactants, products };
}

function mergeRepeatedSpecies(species: EquationSpecies[]) {
  const groups: Array<{ species: EquationSpecies; count: number }> = [];
  for (const item of species) {
    const identity = `${item.formula?.toLowerCase() ?? ''}|${(item.structureQuery ?? item.name).toLowerCase()}`;
    const group = groups.find((candidate) => `${candidate.species.formula?.toLowerCase() ?? ''}|${(candidate.species.structureQuery ?? candidate.species.name).toLowerCase()}` === identity);
    if (group) group.count++;
    else groups.push({ species: item, count: 1 });
  }
  return groups;
}

function cleanChemistryText(value: string) {
  return value.normalize('NFKC').replace(/\p{Zs}/gu, ' ').replace(/−/g, '-').replace(/[^\p{L}0-9()[\].·•^+\-°\s]/gu, '').trim();
}

function renderSpecies(species: EquationSpecies, coefficient: number) {
  let formula = cleanChemistryText(species.formula ?? '');
  if (!formula) throw new Error('A species formula is unavailable.');
  const formulaRadical = /[·•]$/.test(formula);
  if (formulaRadical) formula = formula.slice(0, -1);
  const nameImpliesRadical = /\b(?:radical|atom)\b/i.test(species.name);
  if (formulaRadical || nameImpliesRadical) {
    const charge = formula.match(/(?:\^(?:\d+)?[+-]|[+-])$/)?.[0] ?? '';
    if (charge) formula = formula.slice(0, -charge.length) + `^{\\bullet${charge.replace(/^\^/, '')}}`;
    else formula += '^{\\bullet}';
  }
  return `${coefficient === 1 ? '' : coefficient}${formula}`;
}

export function buildStepEquation(step: StepEquationSource, fallbackConditions: string[] = []) {
  const sides = equationSides(step);
  const reactants = mergeRepeatedSpecies(sides.reactants);
  const products = mergeRepeatedSpecies(sides.products);
  if (!reactants.length || !products.length || [...reactants, ...products].some(({ species }) => !species.formula)) return null;
  let coefficients: number[];
  try {
    coefficients = balanceSpeciesEquation(reactants.map(({ species }) => species.formula!), products.map(({ species }) => species.formula!), [...reactants, ...products].map((group) => group.count));
  } catch {
    return null;
  }
  const formulae = [...reactants, ...products].map(({ species, count }, index) => renderSpecies(species, coefficients[index] * count));
  const split = reactants.length;
  const left = formulae.slice(0, split).join(' + ');
  const right = formulae.slice(split).join(' + ');
  const conditions = (step.conditions?.length ? step.conditions : fallbackConditions).map(cleanChemistryText).filter(Boolean);
  const conditionLabel = conditions.length ? `[\\text{${conditions.join('; ')}}]` : '';
  const arrow = step.arrow === 'equilibrium' || step.arrow === 'reversible' ? '<=>' : '->';
  const latex = `\\ce{${left} ${arrow}${conditionLabel} ${right}}`;
  return { latex, accessibleText: `${left} ${arrow === '<=>' ? 'is in equilibrium with' : 'forms'} ${right}${conditions.length ? `; conditions: ${conditions.join('; ')}` : ''}` };
}
