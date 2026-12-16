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

### Phase 3 — Thermodynamics (implemented)
- Standard reaction entropy from stoichiometrically weighted standard molar entropies.
- Standard Gibbs energy, ΔrG° = ΔrH° − TΔrS°, with explicit J-to-kJ conversion.
- Standard-state forward/reverse favourability assessment and the positive temperature where ΔrG° = 0, when one exists.
- Positive-Kelvin validation, display-only significant-figure rounding, derivation steps and regression tests.
- Temperature calculations assume constant ΔrH° and ΔrS°; actual mixture direction requires ΔrG = ΔrG° + RT ln Q and is deferred to Phase 4.

### Phase 4 — Chemical equilibrium (implemented)
- Dimensionless concentration reaction quotient Qc and Q-versus-K direction assessment, including ΔrG = RT ln(Q/K).
- Dimensionless Kc/Kp conversion for ideal gases using c° = 1 mol L⁻¹ and p° = 100 kPa.
- General one-reaction ICE solver with arbitrary positive stoichiometric coefficients, reaction extent and non-negative concentration constraints.
- Bisection solver with logarithmic quotient residual, iteration count and explicit convergence status.
- Input/domain validation and regression tests for quotient, conversion, direction and ICE calculations.
- Scope is one independent reaction at constant volume with ideal concentration activities; coupled reactions, non-ideal activities and gas-mixture fugacities remain out of scope.

### Phase 5 — Advanced equilibrium (implemented)
- Le Chatelier perturbation explorer for concentration changes, volume changes and temperature shifts; temperature-dependent K estimated with the van ’t Hoff relation.
- Weak monoprotic-acid speciation coupled to water autoionization, solved from charge balance with a bracketed numerical method.
- Ionic strength, Davies activity coefficients and activity-based reaction quotient for dissolved aqueous species.
- Local equilibrium-extent sensitivity to ln K using central finite differences.
- Explicit validity notes: Davies is an approximate 25 °C model (usual working range up to ~0.5 mol L⁻¹); van ’t Hoff assumes constant ΔrH°; acid-base model assumes one monoprotic weak acid and an ideal dilute solution; equilibrium solver remains one independent reaction. Gas fugacity and general multi-reaction solvers are not implemented.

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
