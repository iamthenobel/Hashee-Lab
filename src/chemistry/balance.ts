import { parseFormula, type Composition } from './formula';

type Fraction = { n: number; d: number };
export type ParsedReaction = { reactants: string[]; products: string[]; formulas: string[]; compositions: Composition[]; charges: number[] };
export type BalancedReaction = ParsedReaction & { coefficients: number[]; atomConserved: boolean; chargeConserved: boolean };

const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : Math.abs(a);
const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b || 1);
const f = (n: number, d = 1): Fraction => { const sign = d < 0 ? -1 : 1; const g = gcd(n, d); return { n: sign * n / g, d: Math.abs(d) / g }; };
const add = (a: Fraction, b: Fraction) => f(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Fraction, b: Fraction) => add(a, f(-b.n, b.d));
const mul = (a: Fraction, b: Fraction) => f(a.n * b.n, a.d * b.d);
const div = (a: Fraction, b: Fraction) => f(a.n * b.d, a.d * b.n);
const zero = () => f(0);

export function parseReaction(input: string): ParsedReaction {
  const arrow = input.includes('→') ? '→' : input.includes('->') ? '->' : input.includes('=') ? '=' : '';
  if (!arrow) throw new Error('Use an arrow such as “→” or “->” between reactants and products.');
  const [left, right] = input.split(arrow).map((side) => side.trim());
  if (!left || !right) throw new Error('Both reactants and products are required.');
  const reactants = left.split('+').map((part) => part.trim()).filter(Boolean).map(stripCoefficient);
  const products = right.split('+').map((part) => part.trim()).filter(Boolean).map(stripCoefficient);
  if (!reactants.length || !products.length) throw new Error('Add at least one reactant and one product.');
  const formulas = [...reactants, ...products];
  const parsed = formulas.map(parseFormula);
  return { reactants, products, formulas, compositions: parsed.map((item) => item.composition), charges: parsed.map((item) => item.charge) };
}

function stripCoefficient(value: string) {
  const stripped = value.replace(/^\d+\s*/, '');
  if (!stripped) throw new Error(`Could not read reaction species “${value}”.`);
  return stripped;
}

function nullspace(matrix: number[][]) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const a: Fraction[][] = matrix.map((row) => row.map((value) => f(value)));
  let pivotRow = 0;
  const pivotCols: number[] = [];
  for (let col = 0; col < cols && pivotRow < rows; col++) {
    let pivot = pivotRow;
    while (pivot < rows && a[pivot][col].n === 0) pivot++;
    if (pivot === rows) continue;
    [a[pivotRow], a[pivot]] = [a[pivot], a[pivotRow]];
    const pivotValue = a[pivotRow][col];
    a[pivotRow] = a[pivotRow].map((value) => div(value, pivotValue));
    for (let row = 0; row < rows; row++) {
      if (row === pivotRow || a[row][col].n === 0) continue;
      const factor = a[row][col];
      a[row] = a[row].map((value, index) => sub(value, mul(factor, a[pivotRow][index])));
    }
    pivotCols.push(col);
    pivotRow++;
  }
  const freeCols = Array.from({ length: cols }, (_, index) => index).filter((index) => !pivotCols.includes(index));
  if (!freeCols.length) throw new Error('This reaction has no non-zero balancing solution. Check the formulas.');
  const vector: Fraction[] = Array.from({ length: cols }, zero);
  vector[freeCols[freeCols.length - 1]] = f(1);
  for (let i = pivotCols.length - 1; i >= 0; i--) {
    const col = pivotCols[i];
    let value = zero();
    for (let j = col + 1; j < cols; j++) value = add(value, mul(a[i][j], vector[j]));
    vector[col] = f(-value.n, value.d);
  }
  const denominatorLcm = vector.reduce((carry, value) => lcm(carry, value.d), 1);
  let integers = vector.map((value) => value.n * (denominatorLcm / value.d));
  const common = integers.reduce((carry, value) => gcd(carry, value), 0) || 1;
  integers = integers.map((value) => value / common);
  if (integers.some((value) => value < 0)) integers = integers.map((value) => -value);
  if (integers.some((value) => value <= 0)) throw new Error('The equation needs more specific species or phases to balance uniquely.');
  return integers;
}

export function balanceReaction(input: string): BalancedReaction {
  const parsed = parseReaction(input);
  const coefficients = balanceSpeciesEquation(parsed.reactants, parsed.products);
  const allSymbols = Array.from(new Set(parsed.compositions.flatMap((composition) => Object.keys(composition))));
  const atomConserved = allSymbols.every((symbol) => parsed.compositions.slice(0, parsed.reactants.length).reduce((sum, composition, index) => sum + (composition[symbol] ?? 0) * coefficients[index], 0) === parsed.compositions.slice(parsed.reactants.length).reduce((sum, composition, index) => sum + (composition[symbol] ?? 0) * coefficients[index + parsed.reactants.length], 0));
  const chargeConserved = parsed.charges.slice(0, parsed.reactants.length).reduce((sum, charge, index) => sum + charge * coefficients[index], 0) === parsed.charges.slice(parsed.reactants.length).reduce((sum, charge, index) => sum + charge * coefficients[index + parsed.reactants.length], 0);
  return { ...parsed, coefficients, atomConserved, chargeConserved };
}

/** Balances known species formulas without splitting charge signs as separators. */
export function balanceSpeciesEquation(reactants: string[], products: string[], multiplicities: number[] = []) {
  if (!reactants.length || !products.length) throw new Error('Both reactants and products are required.');
  const parsed = [...reactants, ...products].map((formula) => parseFormula(formula.replace(/[·•](?=$|[+−-])/g, '').replace(/−/g, '-')));
  const allSymbols = Array.from(new Set(parsed.flatMap((item) => Object.keys(item.composition))));
  const matrix = allSymbols.map((symbol) => parsed.map((item, index) => (item.composition[symbol] ?? 0) * (multiplicities[index] ?? 1) * (index < reactants.length ? 1 : -1)));
  matrix.push(parsed.map((item, index) => item.charge * (multiplicities[index] ?? 1) * (index < reactants.length ? 1 : -1)));
  return nullspace(matrix);
}

export function formatBalanced(reaction: BalancedReaction) {
  const left = reaction.reactants.map((formula, index) => `${reaction.coefficients[index] === 1 ? '' : reaction.coefficients[index]}${formula}`).join(' + ');
  const offset = reaction.reactants.length;
  const right = reaction.products.map((formula, index) => `${reaction.coefficients[offset + index] === 1 ? '' : reaction.coefficients[offset + index]}${formula}`).join(' + ');
  return `${left} → ${right}`;
}
