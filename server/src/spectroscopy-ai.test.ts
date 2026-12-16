import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyzeSpectrum, type SpectroscopyEvidence } from './spectroscopy-ai';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const evidence: SpectroscopyEvidence = {
  technique: 'FTIR',
  xUnit: 'cm⁻¹',
  peaks: [{ x: 1715.2, y: 0.84, kind: 'maximum', assignment: 'candidate carbonyl band' }],
  reference: {
    label: 'Reference A',
    tolerance: 10,
    positions: [1710],
    matches: [{ referenceX: 1710, observedX: 1715.2, delta: 5.2 }]
  },
  ruleBasedHints: ['C=O stretch candidate at 1715.2 cm⁻¹'],
  processing: ['No baseline correction', 'No smoothing']
};

describe('spectroscopy AI analysis', () => {
  it('sends spectral evidence through a configured server-side provider and qualifies the result', async () => {
    for (const key of ['BUILT_IN_FORGE_API_KEY', 'BUILT_IN_FORGE_API_URL', 'AI_GEMINI_API_KEY', 'AI_GROQ_API_KEY', 'AI_OPENROUTER_API_KEY', 'OPENAI_API_KEY']) vi.stubEnv(key, '');
    vi.stubEnv('AI_OPENAI_API_KEY', 'test-secret-key');
    vi.stubEnv('AI_OPENAI_BASE_URL', 'https://example.invalid/v1');
    let request: RequestInit | undefined;
    const mockFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      request = init;
      return {
        ok: true,
        json: async () => ({ choices: [{ message: { content: JSON.stringify({
          summary: 'A carbonyl-region feature is present.',
          observations: [{ claim: 'Possible carbonyl absorption', evidence: 'A maximum is observed at 1715.2 cm⁻¹, near the supplied reference position 1710 cm⁻¹.', confidence: 'medium' }],
          nextSteps: ['Inspect companion bands and the raw spectrum.'],
          limitations: []
        }) } }] })
      } as Response;
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await analyzeSpectrum(evidence);
    const headers = new Headers(request?.headers);
    const body = JSON.parse(String(request?.body));

    expect(mockFetch).toHaveBeenCalledOnce();
    expect(headers.get('authorization')).toBe('Bearer test-secret-key');
    expect(JSON.stringify(body)).toContain('1715.2');
    expect(JSON.stringify(body)).not.toContain('test-secret-key');
    expect(result.provider).toBe('OpenAI');
    expect(result.observations[0]?.confidence).toBe('medium');
    expect(result.limitations.some((item) => item.includes('not calibrated probabilities'))).toBe(true);
  });

  it('fails clearly when no AI provider is configured', async () => {
    for (const key of ['BUILT_IN_FORGE_API_KEY', 'BUILT_IN_FORGE_API_URL', 'AI_OPENAI_API_KEY', 'OPENAI_API_KEY', 'AI_GEMINI_API_KEY', 'AI_GROQ_API_KEY', 'AI_OPENROUTER_API_KEY']) vi.stubEnv(key, '');
    await expect(analyzeSpectrum(evidence)).rejects.toThrow('No spectroscopy AI provider is configured');
  });
});
