import type { ElementRecord } from './data/elements';
export type Compound = {
  cid?: number;
  name: string;
  iupacName?: string;
  formula?: string;
  molecularWeight?: string;
  canonicalSmiles?: string;
  isomericSmiles?: string;
  inchi?: string;
  inchikey?: string;
  imageUrl?: string;
  sdf?: string;
  source: 'PubChem' | 'local reference';
  coordinates?: 'PubChem conformer' | 'not available';
};

type ReactionSpecies = { name: string; formula?: string; structureQuery: string };
type MechanismSpecies = ReactionSpecies & { role: 'before' | 'intermediate' | 'after' };
type ReactionStep = { step: number; title: string; kind: string; explanation: string; electronMovement?: string[]; conditions?: string[]; arrow?: 'forward' | 'reversible' | 'equilibrium'; stepEquation?: { reactants: ReactionSpecies[]; products: ReactionSpecies[] }; structures?: MechanismSpecies[] };
export type ReactionPath = {
  label: string;
  rationale?: string;
  reactionName: string;
  classification: string;
  confidence: 'high' | 'medium' | 'low';
  products: Array<{ name: string; formula?: string; structureQuery: string; role: string; confidence: 'high' | 'medium' | 'low' }>;
  mechanism: ReactionStep[];
  conditions: string[];
  assumptions: string[];
  caveats: string[];
};

export type ReactionAnalysis = {
  status: 'known' | 'ai-hypothesis' | 'unsupported';
  reactionName: string;
  classification: string;
  confidence: 'high' | 'medium' | 'low';
  products: Array<{ name: string; formula?: string; structureQuery: string; role: string; confidence: 'high' | 'medium' | 'low' }>;
  mechanism: ReactionStep[];
  conditions: string[];
  assumptions: string[];
  caveats: string[];
  pathways?: ReactionPath[];
  provider?: string;
  verifiedBy?: string;
};

export async function searchCompound(query: string): Promise<Compound> {
  const response = await fetch(`/api/compounds/search?q=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.message ?? 'Compound lookup failed.');
  return response.json();
}

export async function analyzeReaction(reactants: string, conditions: string): Promise<ReactionAnalysis> {
  const response = await fetch('/api/reactions/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reactants, conditions }) });
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.message ?? 'Reaction analysis failed.');
  return response.json();
}

export async function fetchHealth() {
  const response = await fetch('/api/health');
  return response.json() as Promise<{ status: string; pubchem: string; cacheEntries: number }>;
}

export async function fetchElements(): Promise<ElementRecord[]> {
  const response = await fetch('/api/elements');
  if (!response.ok) throw new Error('Element reference data could not be loaded.');
  return response.json() as Promise<ElementRecord[]>;
}
