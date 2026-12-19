# Scientific validation

## Scope and revision

This assessment covers the repository's deterministic chemistry engines and scientific UI found on `main` at the start of Phase 2. The source-level review is not a certification of every displayed scientific claim. AI-generated reaction and spectroscopy interpretations are explicitly hypotheses, not validated calculations.

## Module inventory

| Area | Implementation | Validation status |
|---|---|---|
| Formula parsing / molecular mass | `src/chemistry/formula.ts`, `src/data/elements.ts` | Parser boundary hardening added; atomic-weight provenance and uncertainty still need a formal dataset audit |
| Equation balancing | `src/chemistry/balance.ts` | Exact rational row reduction; charge/atom conservation tests exist; parser ambiguity for charged species in compact reaction text remains |
| Equilibrium | `equilibrium.ts`, `equilibrium-advanced.ts` | ICE solver, dimensionless concentration quotient, van 't Hoff and Davies approximation; model assumptions must be surfaced |
| Kinetics | `kinetics.ts` | Integrated orders 0–2, Arrhenius and regression fitting; time unit is inherited from input |
| Thermodynamics | `thermodynamics.ts`, `thermodynamics-state.ts`, `thermochemistry.ts` | SI constants and energy/temperature conversions; inspect each UI pathway for unit labels |
| Spectroscopy | `SpectroscopyStudio.tsx`, `spectroscopy-ai.ts` | Peak processing and AI advisory; AI output is not compound identification |
| Reaction analysis | `reaction-ai.ts`, `ReactionLaboratory.tsx` | Curated templates and model hypotheses; not a deterministic reaction predictor |
| Molecular visualization | `MolecularVisualizer.tsx`, `smiles-drawer` | Rendering/structure lookup; visual depiction does not validate stereochemistry or energetics |
| Compound / element data | `compound-search.ts`, `elements.ts`, `src/data/*.json` | Local element table and remote compound search; data provenance/versioning needs strengthening |
| Analytical calculations | `AnalyticalCalculator.tsx` | Multiple solution, pH, calibration and unit tools; broad UI-level validation remains necessary |

## Scientific issues and controls

- Formula subscripts, hydrate multipliers and ionic charge magnitudes are now constrained to positive safe integers no greater than 1,000,000; input length is capped at 256 characters. Zero counts, empty groups, overlong inputs and unsafe integer values are rejected rather than yielding zero/NaN mass percentages.
- Molecular masses use the repository's element atomic-mass values. The current element data does not attach per-element uncertainty or a cited release/version; results should be treated as conventional values, not metrological determinations.
- Equation balancing uses rational arithmetic for the linear system. A reaction equation parser still has ambiguity when plus signs represent both species separators and ionic charge; use explicit, separately supplied species for such cases.
- Equilibrium constants are dimensionless in the implemented concentration-standard-state convention. Davies activity coefficients are an approximation at 25 °C and are flagged outside its usual ionic-strength range.
- van 't Hoff calculations assume constant standard reaction enthalpy over the temperature interval.
- Kinetic fits assume a single integrated rate law, constant conditions, and treat the first measured concentration as the initial concentration. The input time unit determines the returned rate-constant unit.
- Thermochemical outputs use the supplied units and assume the calorimetric surroundings model stated by each function. No uncertainty propagation is performed.
- AI reaction and spectroscopy results are model-generated hypotheses. Confidence labels are qualitative, not calibrated probabilities; users must not treat them as confirmed products or structural identifications.
- Numerical results are generally IEEE-754 floating point except the rational equation-balancing solver. Display rounding must not be confused with measurement uncertainty or significant-figure propagation.

## Reference cases

The regression suite includes water molar mass (~18.015 g mol⁻¹), copper(II) sulfate pentahydrate atom counts, methane chlorination, water formation, iron oxidation, simple ICE tables, Arrhenius trends, integrated rate laws, and synthetic kinetic datasets. These are hand-checkable benchmark cases, not a comprehensive validation against NIST/CODATA/CRC or a curated reaction database.

## Non-claims

No experimental instrument dataset, external reference-database snapshot, full uncertainty budget, quantum-chemical calculation, browser-based accessibility audit, or full end-to-end user journey was executed as part of this source-level change.
