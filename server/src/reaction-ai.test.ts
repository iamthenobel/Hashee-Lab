import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyzeReaction, knownReaction } from './reaction-ai';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('known reaction analysis', () => {
  it('returns a qualified radical mechanism for methane chlorination', () => {
    const result = knownReaction('CH4 + Cl2');
    expect(result?.status).toBe('known');
    expect(result?.reactionName).toContain('chlorination');
    expect(result?.products.map((product) => product.formula)).toEqual(['CH3Cl', 'HCl']);
    expect(result?.mechanism.some((step) => step.kind === 'radical')).toBe(true);
  });
  it('returns electron movement for electrophilic alkene addition', () => {
    const result = knownReaction('CH2=CH2 + Br2');
    expect(result?.classification).toBe('organic');
    expect(result?.mechanism.some((step) => step.kind === 'electrophilic-attack')).toBe(true);
    expect(result?.mechanism.some((step) => step.kind === 'nucleophilic-attack')).toBe(true);
  });
  it('builds the textbook three-step methane bromination chain with equations and explanations', () => {
    const result = knownReaction('CH4 + Br2');
    expect(result?.status).toBe('known');
    expect(result?.reactionName).toBe('Free-radical bromination of methane');
    expect(result?.conditions[0]).toContain('UV light');
    expect(result?.conditions[0]).toContain('hν');
    expect(result?.mechanism.map((step) => step.title)).toEqual([
      'Initiation · Br–Br homolysis',
      'Propagation · hydrogen abstraction',
      'Propagation · bromine atom transfer'
    ]);
    expect(result?.mechanism[0].stepEquation?.products).toHaveLength(2);
    expect(result?.mechanism[1].electronMovement?.length).toBeGreaterThan(0);
    expect(result?.mechanism[1].stepEquation?.reactants.map((species) => species.formula)).toEqual(['CH4', 'Br']);
    expect(result?.mechanism[2].explanation).toContain('continues the chain');
    expect(result?.mechanism[2].title.toLowerCase()).not.toContain('termination');
  });
  it('recognizes molecular subscripts in esterification inputs', () => {
    const result = knownReaction('CH3COOH + C2H5OH');
    expect(result?.reactionName).toBe('Fischer esterification');
    expect(result?.products[0]?.formula).toBe('C4H8O2');
  });
  it('does not fabricate unsupported products', () => {
    const result = knownReaction('mystery reagent + unknown catalyst');
    expect(result).toBeNull();
  });
  it('uses dynamic AI analysis before a matching curated shortcut when a provider is configured', async () => {
    for (const key of ['BUILT_IN_FORGE_API_KEY', 'BUILT_IN_FORGE_API_URL', 'AI_GEMINI_API_KEY', 'AI_GROQ_API_KEY', 'AI_OPENROUTER_API_KEY']) vi.stubEnv(key, '');
    vi.stubEnv('AI_OPENAI_API_KEY', 'test-key');
    vi.stubEnv('AI_OPENAI_BASE_URL', 'https://example.invalid/v1');
    const analysisPayload = {
      reactionName: 'Provider-generated benchmark analysis',
      classification: 'organic',
      confidence: 'medium',
      products: [{ name: 'Bromomethane', formula: 'CH3Br', structureQuery: 'bromomethane', role: 'product', confidence: 'medium' }, { name: 'Hydrogen bromide', formula: 'HBr', structureQuery: 'hydrogen bromide', role: 'co-product', confidence: 'medium' }],
      mechanism: [{ step: 1, title: 'Provider-planned chain step', kind: 'radical', explanation: 'A structured dynamic mechanism step.', electronMovement: ['A bond breaks evenly.'], stepEquation: { reactants: [{ name: 'Methane', formula: 'CH4', structureQuery: 'methane' }, { name: 'Bromine', formula: 'Br2', structureQuery: 'bromine' }], products: [{ name: 'Bromomethane', formula: 'CH3Br', structureQuery: 'bromomethane' }, { name: 'Hydrogen bromide', formula: 'HBr', structureQuery: 'hydrogen bromide' }] } }]
    };
    const mockFetch = vi.fn(async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(analysisPayload) } }] }) } as Response));
    vi.stubGlobal('fetch', mockFetch);
    const result = await analyzeReaction('CH4 + Br2', 'UV light');
    expect(mockFetch).toHaveBeenCalledOnce();
    expect(result.status).toBe('ai-hypothesis');
    expect(result.reactionName).toBe('Provider-generated benchmark analysis');
    expect(result.mechanism[0].explanation).toBe('A structured dynamic mechanism step.');
    expect(result.mechanism[0].electronMovement).toEqual(['A bond breaks evenly.']);
    expect(result.mechanism[0].stepEquation?.products).toHaveLength(2);
    expect(result.mechanism[0]).not.toHaveProperty('validation');
  });

  it('retries a product-only AI response to obtain mechanism steps', async () => {
    for (const key of ['BUILT_IN_FORGE_API_KEY', 'BUILT_IN_FORGE_API_URL', 'AI_GEMINI_API_KEY', 'AI_GROQ_API_KEY', 'AI_OPENROUTER_API_KEY']) vi.stubEnv(key, '');
    vi.stubEnv('AI_OPENAI_API_KEY', 'test-key');
    vi.stubEnv('AI_OPENAI_BASE_URL', 'https://example.invalid/v1');
    const payloads = [
      { products: [{ name: 'Ethanol', formula: 'C2H6O', structureQuery: 'ethanol' }], mechanism: [] },
      { reactionName: 'Hydration of ethene', classification: 'organic', confidence: 'medium', products: [{ name: 'Ethanol', formula: 'C2H6O', structureQuery: 'ethanol', confidence: 'medium' }], mechanism: [{ step: 1, title: 'Protonation', kind: 'electrophilic-attack', explanation: 'Water adds across the alkene under acid catalysis.', stepEquation: { reactants: [{ name: 'Ethene', formula: 'C2H4', structureQuery: 'ethene' }, { name: 'Water', formula: 'H2O', structureQuery: 'water' }], products: [{ name: 'Ethanol', formula: 'C2H6O', structureQuery: 'ethanol' }] } }] }
    ];
    const mockFetch = vi.fn(async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(payloads.shift()) } }] }) } as Response));
    vi.stubGlobal('fetch', mockFetch);
    const result = await analyzeReaction('C2H4 + H2O', 'acid catalyst');
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(result.products[0]?.name).toBe('Ethanol');
    expect(result.mechanism.some((step) => step.kind !== 'qualification')).toBe(true);
  });
});
