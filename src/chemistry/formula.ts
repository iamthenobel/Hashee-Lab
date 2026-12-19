import { elementBySymbol } from '../data/elements';

export type Composition = Record<string, number>;
export type FormulaResult = {
  input: string;
  formula: string;
  composition: Composition;
  molarMass: number;
  massPercentages: Record<string, number>;
  charge: number;
};

const MAX_FORMULA_LENGTH = 256;
const MAX_ATOM_COUNT = 1_000_000;

const atomicMasses = Object.fromEntries(Object.values(elementBySymbol).map((element) => [element.symbol, Number(element.atomicMass.replace(/\[|\]/g, ''))]));

class FormulaCursor {
  constructor(public text: string, public index = 0) {}
  peek() { return this.text[this.index]; }
  consume() { return this.text[this.index++]; }
  eof() { return this.index >= this.text.length; }
}

function merge(target: Composition, source: Composition, multiplier = 1) {
  if (!Number.isSafeInteger(multiplier) || multiplier < 1 || multiplier > MAX_ATOM_COUNT) {
    throw new RangeError('Formula multipliers must be positive integers no greater than 1,000,000.');
  }
  for (const [symbol, count] of Object.entries(source)) {
    const total = (target[symbol] ?? 0) + count * multiplier;
    if (!Number.isSafeInteger(total) || total < 1 || total > MAX_ATOM_COUNT) {
      throw new RangeError('Atom counts must be positive integers no greater than 1,000,000.');
    }
    target[symbol] = total;
  }
}

function readNumber(cursor: FormulaCursor) {
  const start = cursor.index;
  while (!cursor.eof() && /\d/.test(cursor.peek())) cursor.consume();
  if (start === cursor.index) return 1;
  const value = Number(cursor.text.slice(start, cursor.index));
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_ATOM_COUNT) {
    throw new RangeError('Formula subscripts must be positive integers no greater than 1,000,000.');
  }
  return value;
}

function parseGroup(cursor: FormulaCursor, stopAtClose = false): Composition {
  const result: Composition = {};
  while (!cursor.eof()) {
    const char = cursor.peek();
    if (char === ')') {
      if (!stopAtClose) throw new Error(`Unexpected closing parenthesis at position ${cursor.index + 1}.`);
      cursor.consume();
      return result;
    }
    if (char === '(') {
      cursor.consume();
      const inner = parseGroup(cursor, true);
      if (cursor.eof() && cursor.text[cursor.index - 1] !== ')') throw new Error('Unclosed parenthesis in formula.');
      if (!Object.keys(inner).length) throw new Error('Empty parentheses are not valid in a chemical formula.');
      merge(result, inner, readNumber(cursor));
      continue;
    }
    if (!/[A-Z]/.test(char)) throw new Error(`Expected an element symbol at position ${cursor.index + 1}, found “${char}”.`);
    const first = cursor.consume();
    const second = /[a-z]/.test(cursor.peek() ?? '') ? cursor.consume() : '';
    const symbol = first + second;
    if (!elementBySymbol[symbol]) throw new Error(`Unknown element symbol “${symbol}”.`);
    merge(result, { [symbol]: 1 }, readNumber(cursor));
  }
  if (stopAtClose) throw new Error('Unclosed parenthesis in formula.');
  return result;
}

function parseCharge(text: string) {
  const match = text.match(/(?:\^(\d+)?([+-])|([+-]))$/);
  if (!match) return { body: text, charge: 0 };
  const magnitude = Number(match[1] ?? 1);
  if (!Number.isSafeInteger(magnitude) || magnitude < 1 || magnitude > MAX_ATOM_COUNT) {
    throw new RangeError('Ionic charge magnitude must be a positive integer no greater than 1,000,000.');
  }
  const sign = (match[2] ?? match[3]) === '+' ? 1 : -1;
  return { body: text.slice(0, match.index), charge: sign * magnitude };
}

function formatFormula(composition: Composition) {
  const symbols = Object.keys(composition).sort((a, b) => (a === 'C' ? -1 : b === 'C' ? 1 : a === 'H' ? -1 : b === 'H' ? 1 : a.localeCompare(b)));
  return symbols.map((symbol) => `${symbol}${composition[symbol] === 1 ? '' : composition[symbol]}`).join('');
}

export function parseFormula(input: string): FormulaResult {
  if (typeof input !== 'string') throw new TypeError('Chemical formula must be text.');
  if (input.length > MAX_FORMULA_LENGTH) throw new RangeError('Chemical formula is too long (maximum 256 characters).');
  const normalized = input.replace(/\s+/g, '').replace(/[·]/g, '.');
  if (!normalized) throw new Error('Enter a chemical formula to calculate.');
  const parts = normalized.split('.');
  const composition: Composition = {};
  let charge = 0;
  for (const [index, part] of parts.entries()) {
    if (!part) throw new Error('Hydrate separator must connect two formula segments.');
    const { body, charge: segmentCharge } = index === parts.length - 1 ? parseCharge(part) : { body: part, charge: 0 };
    const leading = body.match(/^(\d+)(.*)$/);
    const multiplier = leading ? Number(leading[1]) : 1;
    if (!Number.isSafeInteger(multiplier) || multiplier < 1 || multiplier > MAX_ATOM_COUNT) {
      throw new RangeError('Hydrate multipliers must be positive integers no greater than 1,000,000.');
    }
    const formulaBody = leading ? leading[2] : body;
    if (!formulaBody) throw new Error('A hydrate multiplier must be followed by a formula.');
    const cursor = new FormulaCursor(formulaBody);
    merge(composition, parseGroup(cursor), multiplier);
    if (!cursor.eof()) throw new Error(`Could not read the formula near position ${cursor.index + 1}.`);
    charge += segmentCharge;
  }
  const molarMass = Object.entries(composition).reduce((sum, [symbol, count]) => sum + (atomicMasses[symbol] ?? 0) * count, 0);
  if (!Number.isFinite(molarMass) || molarMass <= 0) throw new RangeError('Formula must contain a positive, finite amount of at least one known element.');
  if (!Number.isSafeInteger(charge)) throw new RangeError('Total ionic charge is outside the supported integer range.');
  const massPercentages = Object.fromEntries(Object.entries(composition).map(([symbol, count]) => [symbol, ((atomicMasses[symbol] * count) / molarMass) * 100]));
  return { input, formula: formatFormula(composition), composition, molarMass, massPercentages, charge };
}

export function formatCharge(charge: number) {
  if (!charge) return '';
  return `^${Math.abs(charge) === 1 ? '' : Math.abs(charge)}${charge > 0 ? '+' : '−'}`;
}
