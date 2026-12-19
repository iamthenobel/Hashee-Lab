# QA report

## Scope

Source-level QA of Hashee Lab's scientific modules and existing automated tests. This report records deterministic checks and known limitations; it does not claim full end-to-end or user-interface certification.

## Existing test coverage observed

- Formula parsing, common hydrates and ionic charges.
- Reaction balancing for common neutral equations and separately supplied ionic/radical species.
- Equilibrium quotient, Kp/Kc conversion, reaction direction and ICE solver.
- Arrhenius temperature dependence, integrated rate laws and synthetic reaction-order fitting.
- Thermochemistry, thermodynamic state and spectroscopy-related tests.

## Phase 2 regression additions

Added `src/chemistry/formula-boundaries.test.ts` for zero/negative/fractional/unsafe subscripts, empty groups, malformed parentheses, unknown symbols, excessive input, hydrate mass percentages and charge/molar-mass separation.

## Known QA gaps

- No Playwright/Cypress or other browser E2E framework is configured in the inspected package manifest.
- No automated viewport matrix, screen-reader audit, keyboard-only journey, or real-device mobile test was run.
- No independent benchmark dataset is versioned for all element weights, spectroscopy assignments, thermodynamic tables or compound records.
- No formal property-based testing dependency is configured; current tests use deterministic examples.
- AnalyticalCalculator and large scientific studios contain UI calculation branches that need a systematic input/output matrix and manual review.
- Calibration-curve edge cases (duplicate x values, constant x/y, extrapolation) need dedicated validation.
- The nonlinear kinetic fit should be benchmarked against an independent optimizer and synthetic noisy data before relying on its reported uncertainty estimate.
- AI-generated outputs cannot be scientifically certified by unit tests; they require evidence traceability and human review.

## Execution status

This report is a repository change description. Run the repository's `pnpm test`, `pnpm typecheck` and `pnpm build` in CI before merge. Do not interpret adding tests as evidence they passed until the workflow result is green.
