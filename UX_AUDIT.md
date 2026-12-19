# Phase 5 — Product UI/UX Audit

**Repository:** Hashee Lab  
**Scope:** React application shell, dashboard, scientific tool workflows, account screens, shared visual language, responsive styles and accessibility.  
**Audit basis:** Static source review of the route tree, shared shell, dashboard, CSS, and primary scientific screens. This is not a claim of a completed assistive-technology or physical-device audit.

## Executive findings

The product already has a consistent dark scientific-workbench identity, route-level page headers, reusable cards, data provenance labels, and responsive rules. The largest cross-product weaknesses were small control targets and typography, low-contrast muted text in the dark theme, light-theme accent contrast, mobile layout pressure, and a dashboard that exposed shortcuts but did not provide tool discovery.

Phase 5 preserves the existing palette and scientific workflows. It strengthens shared interaction rules and improves the dashboard directory without changing calculation, parsing, fitting, balancing, or scientific interpretation code.

## Screen and workflow review

| Area / routes | Review findings | Phase 5 treatment |
|---|---|---|
| App shell and navigation (all workspace routes) | Dense grouped sidebar; collapsed icons needed clearer accessible names; mobile menu state needed explicit semantics; topbar controls were small. | Added control labels/titles, expanded-state semantics, current-page breadcrumb label, and larger shared hit areas. |
| Dashboard | Useful shortcuts and periodic-table preview, but no in-dashboard way to find tools by method or task. | Added searchable directory covering all ten primary tools, live result count, and a clear empty state. |
| Formula calculator | Direct formula entry and examples are efficient; helper text and controls were visually small. | Shared form typography, input sizing, focus and spacing improvements; scientific parser unchanged. |
| Compound explorer | Search is clear; loading and error states exist; 2D/3D view switch uses tab semantics. | Larger shared controls and responsive card/grid treatment; PubChem query and rendering logic unchanged. |
| Periodic table | Dense grid appropriately scrolls horizontally; element details use a modal with keyboard navigation and focus return. | Larger focus visibility and scroll containment; element data and selection logic unchanged. |
| Reaction laboratory | Balance/analyze modes separate distinct tasks; equation examples and scientific-scope caveat are present. | Improved tab/control target sizing and responsive stacking; balancing and analysis logic unchanged. |
| Analytical calculator | Multi-module, data-entry-heavy workflow; compact fields and wide result tables require responsive handling. | Shared input sizing, readable labels, table overflow containment. Calculation routines unchanged. |
| Thermodynamics studio | Multiple topic/mode controls and unit-bearing inputs; result derivations and conventions are present. | Shared control and typography scale; no changes to units, equations, assumptions or solvers. |
| Spectroscopy studio | Spectrum upload, peak controls, tables and plots are information-dense; narrow layouts need careful scrolling. | Improved control sizing, focus visibility and horizontal-scroll containment; signal processing and assignment logic unchanged. |
| Symmetry and molecular visualizer | Specialist workflows with dense technical readouts and visual stages. | Shared responsive and focus treatment; molecular/symmetry computation unchanged. |
| AI chat and documentation | Long content and code/table blocks need constrained scrolling and readable line lengths. | Preserved dedicated layouts; strengthened shared typography and scroll behavior. |
| Authentication, profile, settings and legal pages | Form and preference screens use native controls and inline feedback; consistent sizing and contrast matter. | Shared form/control and focus refinements; account/authentication logic unchanged. |

## Design system conventions

- **Typography:** Inter/system sans-serif for interface copy; IBM Plex Mono for formulas, identifiers, numerical readouts and code.
- **Colour:** Existing Hashee Lab dark green/charcoal and lime identity retained. Light theme receives darker semantic accent colours for text contrast. Muted and faint text tokens are raised for readability.
- **Spacing:** Shared 4 px spacing scale; page and panel spacing reduces at tablet/mobile breakpoints.
- **Controls:** 40–42 px minimum shared target height; visible keyboard focus; disabled states retain clear cursor semantics.
- **Surfaces:** Existing cards, panels, borders and radius language retained with a consistent panel radius.
- **Data:** Tables and plots remain horizontally scrollable where preserving columns is preferable to destructive compression.

## Accessibility status and remaining verification

The implementation improves keyboard focus visibility, labels for collapsed navigation controls, live feedback for dashboard search, control sizing, semantic status/error presentation, and reduced-motion handling.

**WCAG 2.2 AA is a target, not a certified result.** Remaining manual checks before claiming conformance:
1. Run axe or an equivalent automated audit on every route in both themes.
2. Verify contrast ratios for all component states, including charts, category colours, disabled controls and third-party rendered content.
3. Test keyboard-only navigation, focus order, dialog focus trapping/return, zoom at 200–400%, and screen-reader announcements with NVDA/Firefox and VoiceOver/Safari.
4. Test real devices at 320, 375, 768, 1024 and 1440 px widths, including landscape orientation and virtual keyboards.
5. Exercise file upload, downloads/exports, chart controls, AI request failures, authentication, and long scientific tables with keyboard and touch input.

## Validation performed / not performed

- Source review covered the application route definitions, shared shell, dashboard and representative calculator, compound, periodic-table, reaction, spectroscopy and thermodynamics workflows.
- Scientific computation and interpretation modules were not modified.
- Build, type-check, unit tests and Cloudflare bundle validation must pass in the Phase 5 GitHub Actions run before merge.
- Browser automation, Lighthouse, axe, screen-reader testing and physical-device testing were not available during this repository edit and are not represented as completed.
