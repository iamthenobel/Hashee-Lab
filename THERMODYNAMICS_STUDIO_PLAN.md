# Thermochemistry & Chemical Equilibrium Studio

## Product contract

A dedicated physical-chemistry workspace. Deterministic TypeScript calculation modules are the source of numerical results; the AI assistant explains supplied inputs and verified outputs but never substitutes model-generated numbers for calculations. Every result must expose units, equation, assumptions, validity checks, and intermediate values where meaningful.

## Phases

### Phase 1 — Foundation (current)
- Add the `/thermodynamics` route and primary navigation entry.
- Establish a dedicated responsive studio shell and reusable KaTeX equation component.
- Add shared temperature/energy unit primitives, domain validation, and significant-figure formatting.
- Document scientific conventions and add unit tests for the shared primitives.
- No calculations are advertised as implemented until their dedicated phase lands.

### Phase 2 — Thermochemistry
- Calorimetry: q = mcΔT, heat capacity, coffee-cup and bomb calorimetry.
- Reaction enthalpy from standard enthalpies of formation and Hess's law.
- Bond enthalpy estimates with explicit average-bond-energy caveats.
- Unit-aware inputs, stepwise derivations, sign conventions, and energy-profile plots.

### Phase 3 — Thermodynamics
- Entropy changes and standard molar entropy calculations.
- Gibbs energy, ΔG = ΔH − TΔS, spontaneity and equilibrium relationships.
- Temperature-dependent thermodynamic calculations with strict Kelvin handling.
- State clearly when constant-ΔH/ΔS approximations are being used.

### Phase 4 — Chemical equilibrium
- Kc, Kp, Q, Kp/Kc conversion and reaction-quotient direction checks.
- ICE tables for supported stoichiometries and ideal-gas equilibria.
- Numerically stable root solving with residual and convergence reporting.
- Reject unsupported, underdetermined, or physically invalid input sets.

### Phase 5 — Advanced equilibrium
- Le Chatelier perturbation explorer and equilibrium response plots.
- Coupled equilibria and acid/base equilibrium extensions beyond the existing pH calculator.
- Activity/fugacity limitations and ideal-solution / ideal-gas assumptions.
- Sensitivity analysis and numerical conditioning diagnostics.

### Phase 6 — Kinetics
- Arrhenius equation, activation energy and temperature-dependent rate constants.
- Integrated rate laws and reaction-order fitting from experimental data.
- Linearized and nonlinear fit diagnostics; uncertainty and residual plots.

### Phase 7 — AI chemistry assistant
- Server-side provider integration using the existing AI provider configuration pattern.
- Structured, evidence-grounded explanations tied to deterministic calculation records.
- Guided problem setup, dimensional-analysis checks, assumption review and follow-up suggestions.
- Strict separation of verified numerical output from AI interpretation; rate limits and input validation.

### Phase 8 — Reports, persistence and scientific QA
- Save/load workspaces and export PDF/CSV/JSON reports.
- Reference-data provenance, calculation reproducibility and versioned method metadata.
- Regression benchmarks, edge-case/property tests, accessibility, responsive and production checks.

## Scientific and engineering standards
- SI internally; convert only at input/output boundaries.
- Temperature differences and absolute temperatures are distinct quantities.
- Never mix Celsius with equations requiring absolute temperature.
- Use explicit units and dimensional checks; avoid silent unit inference.
- Preserve unrounded internal values; round only for display.
- Validate finite values, domains, stoichiometry and solver residuals.
- Label approximations, standard-state conventions and model limitations.
- AI may explain calculations but may not fabricate or overwrite deterministic results.

## Out of scope / duplication guard
The existing Analytical Calculator already covers pH, dilution, solution preparation, molarity, calibration, statistics/LOD/LOQ, titration and molecular mass. The existing Reaction Laboratory covers equation balancing and reaction hypotheses. New modules must extend physical chemistry rather than clone those tools.
