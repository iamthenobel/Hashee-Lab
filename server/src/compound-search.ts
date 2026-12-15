import { parseFormula } from '../../src/chemistry/formula';

export type CompoundQueryKind = 'cid' | 'inchi' | 'fastformula' | 'smiles' | 'name';

export function localCompoundReference(query: string): {
  name: string;
  canonicalSmiles?: string;
  source: 'local reference';
  coordinates: 'not available';
} {
  const kind = classifyCompoundQuery(query);
  return {
    name: query,
    canonicalSmiles: kind === 'smiles' ? query : undefined,
    source: 'local reference',
    coordinates: 'not available'
  };
}

/** Distinguishes common SMILES notation from formulas before choosing a PUG REST namespace. */
export function classifyCompoundQuery(query: string): CompoundQueryKind {
  if (/^\d+$/.test(query)) return 'cid';
  if (/^InChI=/.test(query)) return 'inchi';

  const formulaLike = /^(?:[A-Z][a-z]?\d*)+(?:[()[\]·][A-Za-z0-9]+)*$/.test(query) && (/[0-9()[\]·]/.test(query) || (query.match(/[A-Z]/g)?.length ?? 0) > 1);
  let canonicalFormula = '';
  if (formulaLike) {
    try { canonicalFormula = parseFormula(query).formula; } catch { /* Non-formulas continue to the SMILES/name checks. */ }
  }
  const unbracketed = query.replace(/\[[^\]]*\]/g, '');
  const digitCounts = new Map<string, number>();
  for (const digit of unbracketed.match(/\d/g) ?? []) digitCounts.set(digit, (digitCounts.get(digit) ?? 0) + 1);
  const hasRingClosure = [...digitCounts.values()].some((count) => count === 2);
  const explicitSmiles = /[=#()[\]\\/@]/.test(query) ||
    /[bcnops]\d/.test(unbracketed) ||
    (!/\d/.test(unbracketed) && /([A-Z][a-z]?)(?=\1)/.test(unbracketed)) ||
    (hasRingClosure && canonicalFormula !== query);

  if (explicitSmiles) return 'smiles';
  if (formulaLike) return 'fastformula';
  return 'name';
}
