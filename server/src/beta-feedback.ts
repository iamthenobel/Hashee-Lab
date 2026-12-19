export const betaFeedbackCategories = ['bug', 'feature_request', 'usability', 'scientific_concern', 'suggestion'] as const;
export const betaFeedbackSeverities = ['critical', 'high', 'medium', 'low'] as const;
export type BetaFeedbackCategory = typeof betaFeedbackCategories[number];
export type BetaFeedbackSeverity = typeof betaFeedbackSeverities[number];
export type BetaFeedbackInput = {
  category: BetaFeedbackCategory; severity: BetaFeedbackSeverity; summary: string; description: string;
  steps: string; expected: string; actual: string; route: string; app_version: string;
};
export function validateBetaFeedback(input: unknown):
  | { ok: true; value: BetaFeedbackInput }
  | { ok: false; message: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, message: 'A feedback object is required.' };
  const body = input as Record<string, unknown>;
  const allowed = new Set(['category','severity','summary','description','steps','expected','actual','route','app_version']);
  if (Object.keys(body).some((key) => !allowed.has(key))) return { ok: false, message: 'Unexpected feedback fields were rejected.' };
  if (!betaFeedbackCategories.includes(body.category as BetaFeedbackCategory)) return { ok: false, message: 'Choose a valid feedback category.' };
  if (!betaFeedbackSeverities.includes(body.severity as BetaFeedbackSeverity)) return { ok: false, message: 'Choose a valid severity.' };
  const limits: Record<string, number> = { summary: 140, description: 4000, steps: 3000, expected: 2000, actual: 2000, route: 160, app_version: 40 };
  for (const [field, max] of Object.entries(limits)) {
    if (typeof body[field] !== 'string' || (body[field] as string).length > max) return { ok: false, message: field + ' must be text up to ' + max + ' characters.' };
  }
  const value = Object.fromEntries(Object.keys(limits).map((key) => [key, (body[key] as string).trim()])) as Omit<BetaFeedbackInput, 'category' | 'severity'>;
  if (value.summary.length < 5 || value.description.length < 20) return { ok: false, message: 'Provide a short summary and at least 20 characters of detail.' };
  if (!value.route.startsWith('/') || value.route.includes('?') || value.route.includes('#') || value.route.includes(String.fromCharCode(10)) || value.route.includes(String.fromCharCode(13))) return { ok: false, message: 'The page route is invalid.' };
  if (!value.app_version) return { ok: false, message: 'Application version is required.' };
  return { ok: true, value: { ...value, category: body.category as BetaFeedbackCategory, severity: body.severity as BetaFeedbackSeverity } };
}
