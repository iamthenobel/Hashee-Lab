# Hashee Lab implementation plan

## Approach
Hashee Lab will be a Vite + React + TypeScript scientific workspace backed by a single Express entrypoint. The server exposes modular API routes for elements, PubChem compound lookup, formula parsing, and reaction balancing, while the client uses React Router and TanStack Query for navigation and server-state. Local chemistry calculations remain deterministic and explain their data source; remote compound properties are proxied through the backend with timeout handling and an in-memory cache.

The first complete vertical slice includes the dashboard, all-118-element periodic table, compound explorer, formula calculator, molecular visualizer, reaction laboratory, documentation, and settings. The molecular visualizer uses PubChem 2D imagery and 3D SDF data when available, with a clearly labelled generated/remote-data distinction and a lightweight interactive molecule stage that remains useful when external coordinates are unavailable. Reaction balancing is implemented with exact rational Gaussian elimination and never implies that a balanced equation proves a reaction occurs.

## Project structure
- `src/components/layout`: app shell, sidebar, top bar, responsive navigation.
- `src/components/shared`: reusable scientific cards, badges, empty/error states, visual molecule stage.
- `src/pages`: route-level screens for each product module.
- `src/chemistry`: formula parser, molar-mass calculations, exact equation balancer.
- `src/data`: canonical element metadata used by the UI and API fallback.
- `server/src`: Express API, PubChem proxy/cache, request validation, and shared chemistry endpoints.
- `public/manus-routes.json`: route manifest for Webdev Preview.
- `README.md`, `.env.example`, `Dockerfile`: run, deployment, and integration documentation.

## Design
### Options considered
- 0.06 — **Spectral instrument panel**: deep graphite surfaces, acid-green signal color, dense readouts, and a left rail inspired by laboratory control consoles.
- 0.04 — **Paper-and-glass observatory**: white canvas, translucent mineral cards, and a restrained blue/amber data palette.
- 0.08 — **Midnight atlas**: dark navy, cyan gridlines, and map-like navigation focused on exploration.

### Selected movement: Spectral instrument panel
A quiet, high-precision laboratory interface: the dashboard feels like a real instrument console, but generous spacing and plain-language labels keep it welcoming.

- **Core principles:** evidence before decoration; dense information only at decision points; strong hierarchy; every uncertain value is labelled.
- **Color philosophy:** charcoal and warm white create a neutral lab bench. Hashee's signature acid-green marks active computation and verified results, while amber is reserved for caveats and data provenance.
- **Layout paradigm:** a fixed utility rail plus a wide, asymmetrical instrument canvas. Tool pages open with a concise readout strip, then flow into working panels rather than centered marketing sections.
- **Signature elements:** hairline measurement rules, small monospaced metadata labels, and an always-visible provenance badge on computed/retrieved outputs.
- **Interaction philosophy:** inputs feel like lab controls; changes update nearby readouts, not distant hidden states. Errors explain how to correct the expression.
- **Animation:** short 160–220ms transitions for tab changes and result reveal; no perpetual motion except a subtle signal pulse on live API status.
- **Typography system:** Inter for UI and display text, IBM Plex Mono for formulas, symbols, and measurements. Large headings are compact and slightly tracked out; data values use tabular numerals.
- **Brand essence:** an evidence-first chemistry workbench for students, researchers, and builders; precise, curious, transparent.
- **Brand voice:** direct, calm, scientifically qualified. Example lines: “Balance the equation. Then inspect what the math does—and does not—tell you.” “Every value carries its source.”
- **Wordmark & logo:** a compact “HL” mark built from two offset brackets, suggesting a molecule held in a measurement frame.
- **Signature brand color:** `#c7f36b`, a luminous acid-green used only for active states and verified computation.

## Delivery scope
The code is structured for later RDKit.js, 3Dmol.js, reaction-dataset, authentication, and database integration without changing page contracts. The first pass avoids fabricating unsupported chemistry: unavailable remote fields render as unavailable, and reaction predictions are explicitly marked as not implemented unless a narrow known rule is present.
