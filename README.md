# Hashee Lab

Hashee Lab is an evidence-first computational chemistry workbench built with React, TypeScript, Vite, and Express. It includes an interactive 118-element periodic table, a PubChem-backed compound explorer, a local chemical formula parser, an interactive structure stage, and an exact-arithmetic reaction balancer.

## Run locally

Use Node 22.9+ and pnpm (or npm). From the project root:

```bash
pnpm install
pnpm dev
```

The development server listens on `http://localhost:3000` by default. Set `PORT` to choose another port. The scripts load `.env` automatically. If the port is occupied, stop its server or choose another port. For production:

```bash
pnpm build
pnpm start
```

Copy `.env.example` to `.env` to set `PORT`, PubChem, and optional AI provider settings. Keep real API keys only in the ignored `.env` file or deployment secrets; never put credentials in `.env.example` or frontend code. `TRUST_PROXY` defaults to `false`; enable it only when a single trusted reverse proxy sits directly in front of this server. The backend uses a bounded five-minute cache, request-size limits, timeouts, security headers, and an in-memory rate limit on AI reaction analysis.

## API surface

`GET /api/health` reports server, PubChem, and cache status. Other routes expose elements, formula parsing, equation balancing, and reaction analysis. Compound lookup accepts names, formulas, CIDs, SMILES, and InChI.

## Architecture

Frontend routes live in `src/pages` and share the layout in `src/components/layout`. Deterministic chemistry is kept in `src/chemistry`, with exact formula counts and rational Gaussian elimination for reaction coefficients. The Express server in `server/src/index.ts` owns external requests and caching. The API contract leaves room for a later RDKit.js/3Dmol.js adapter, reaction datasets, Prisma persistence, and authenticated workspaces.

## Scientific boundaries

Element data is a compact local reference. Compound properties come from PubChem. PubChem 3D conformers use 3Dmol.js; RDKit.js renders 2D structures when available, with PubChem imagery as fallback. If no renderer or structure is available, the app shows a formula composition summary, not a molecular structure. No view is a molecular dynamics simulation. Balancing verifies conservation for the entered species; it does not predict products or yield.

The Reaction Laboratory's product/mechanism mode first applies narrow, deterministic templates for methane chlorination, strong acid–base neutralization, silver chloride precipitation, methane combustion, Fischer esterification, and bromine addition to an alkene. Unmatched contexts can use a server-side fallback chain: the managed Manus LLM runtime, then configured OpenAI, Gemini, Groq, and OpenRouter providers. Provider credentials are read only from server environment variables; the raw credentials supplied during development are never stored in this repository or sent to the client. AI outputs are labelled hypotheses, include confidence and assumptions, and cannot silently become products when the model lacks enough context.

## Tests and checks

```bash
pnpm typecheck
pnpm test
pnpm build
```

Tests cover the 118-element index, water and hydrate parsing, nested groups, ionic charges, molar mass, and representative equation balances including `CH4 + Cl2 → CH3Cl + HCl`.

## Data sources and licensing

PubChem PUG REST and PubChem compound records are external NCBI resources. Review the current PubChem terms, API usage guidance, and data licensing before redistributing or operating at scale. Local code is intentionally dependency-light and uses open-source packages listed in `package.json`.

## Security and accessibility

Production responses include a restrictive content security policy and browser security headers. Cross-origin API access is disabled because the SPA and API are served from the same origin. Keep the runtime and lockfile current, and run `pnpm audit` before release. The app includes keyboard-visible focus styles, a skip link, reduced-motion support, labelled navigation, and focus restoration for the element details dialog.

## Deployment

Production serves the SPA and proxies `/api/*` through Cloudflare Workers to the Render Express service. Render builds the Docker image and runs the backend; Neon provides Auth and the Data API. The Docker image includes a liveness health check and runs as the unprivileged Node user. See:

- [Production deployment runbook](./PRODUCTION_DEPLOYMENT.md)
- [Infrastructure architecture](./INFRASTRUCTURE_ARCHITECTURE.md)
- [Disaster recovery plan](./DISASTER_RECOVERY.md)

The API exposes `/api/health/live` for liveness and `/api/health/ready` for readiness/Neon Data API edge reachability. Readiness does not execute SQL. Configure the Render health-check path as documented; repository changes do not automatically modify Render or Cloudflare dashboard settings.


## Search indexing and technical SEO

The production build prerenders nine chemistry learning pages under `/tools/`, generates `sitemap.xml`, and validates canonical URLs, metadata, structured data, and noindex route shells. The sitemap is emitted to `dist/sitemap.xml`; `robots.txt` is served from `public/robots.txt`. Canonical URLs currently target `https://lab.hashee.space`. Review [SEO_IMPLEMENTATION_REPORT.md](./SEO_IMPLEMENTATION_REPORT.md) before submitting the sitemap to Search Console.

## Thermochemistry & Chemical Equilibrium Studio

The staged implementation plan and scientific conventions are tracked in [THERMODYNAMICS_STUDIO_PLAN.md](./THERMODYNAMICS_STUDIO_PLAN.md). The `/thermodynamics` workspace includes a shared KaTeX equation renderer, SI physical constants, tested temperature/energy primitives, calorimetry, formation-enthalpy and Hess-law calculations, standard reaction entropy and Gibbs-energy calculations, dimensionless equilibrium quotients, Kc/Kp conversion and a one-reaction ICE solver. Advanced equilibrium adds Le Chatelier perturbations, van ’t Hoff temperature shifts, weak-acid/water speciation, Davies activity coefficients, activity-based reaction quotients and local sensitivity estimates. Chemical kinetics now includes Arrhenius temperature corrections, zero-/first-/second-order integrated rate laws, experimental reaction-order fitting, nonlinear model comparison, uncertainty estimates and residual plots. The Davies and van ’t Hoff models expose their validity assumptions; coupled-reaction and gas-fugacity solvers remain future work. The project-wide AI Chat Room provides a conversational chemistry assistant across Hashee Lab tools. AI explanations are advisory and do not replace deterministic numerical results.

### Project-wide AI Chat Room

The `/ai-chat` workspace provides a natural-language chemistry assistant for concepts, compounds, calculations, reactions, spectroscopy, thermodynamics, equilibrium and kinetics. It uses the configured server-side AI provider chain, keeps credentials off the client, and maintains conversation context during the active chat session. Verify important scientific claims and calculations.


### AI Chat Room document analysis

The `/ai-chat` workspace accepts up to three PDF, DOCX, TXT, Markdown, CSV, TSV, JSON or XML files per message (5 MB each, 8 MB combined). Text is extracted server-side and retained as bounded context for follow-up questions in the active conversation. Scanned/image-only PDFs are not OCR-processed; image attachments are not supported yet. Uploaded files are processed in memory for the AI request and are not persisted as a file library.


## Chemistry Learning Centre

The database-backed Chemistry Learning Centre at `/learn` uses Neon for the hierarchical lesson catalogue, full-text search, source attribution, bookmarks and reading progress. Its protected source importer supports OpenStax chapter extraction, external-only Chemistry LibreTexts indexing, Europe PMC open-access metadata and cached PubChem compound properties. See [CHEMISTRY_LEARNING_CENTRE.md](./CHEMISTRY_LEARNING_CENTRE.md) for migration, server configuration, licensing rules and current limitations.

## Accounts and saved AI conversations

Hashee Lab supports guest chat and registered accounts. Guest conversations stay in memory for the current visit and are not written to browser storage or Neon. Registered users can sign in with email/password or Google and have their text conversation history saved in Neon.

Configure these public frontend endpoints in local `.env` and the deployment build environment:

```bash
VITE_NEON_AUTH_URL=https://<your-neon-auth-host>/<database>/auth
VITE_NEON_DATA_API_URL=https://<your-neon-data-api-host>/<database>/rest/v1
```

The production Render service has these values configured. The Neon project must have Managed Better Auth and the Data API enabled for the same branch. Keep the database connection string and all AI provider credentials server-side; do not expose them through `VITE_*` variables.

The database migration is in `db/migrations/0001_user_profiles_chat_history.sql`. It creates user profiles, conversations and messages, and applies PostgreSQL Row-Level Security so each authenticated user can access only their own records.

Google sign-in is wired to Neon Auth. Neon shared Google OAuth credentials are intended for development and pre-production; configure your own Google OAuth client ID and secret in Neon Auth before relying on Google sign-in in production. Add the deployed app origin to the Google OAuth redirect/origin configuration as shown by Neon Auth.
