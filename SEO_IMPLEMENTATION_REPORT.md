# Technical SEO Implementation Report

## Scope and architecture

The frontend is a React/Vite single-page application served through Cloudflare Workers. A pure SPA shell is not a reliable source of crawlable page content for every crawler. This implementation therefore generates static HTML landing pages during the production build. These pages contain meaningful HTML before JavaScript runs and link into the existing interactive application.

The canonical site origin is configured as `https://lab.hashee.space`, the intended custom domain for this application. Verify that the hostname resolves to the production Cloudflare Worker before submitting the sitemap to Google Search Console. If the production hostname changes, update `SEO_SITE_URL` in `scripts/seo-pages.mjs`, the homepage metadata in `index.html`, and the sitemap reference in `public/robots.txt`.

## Implemented

### Metadata and indexing

- Added route-aware unique titles and meta descriptions for the application's public routes.
- Added canonical URLs, Open Graph title/description/type/site-name/url, and Twitter summary card metadata.
- Added `noindex,nofollow` for sign-in, sign-up, onboarding, auth callback, profile, settings, and private AI chat routes in both the initial static HTML response and the client-side route metadata.
- Added a semantic homepage fallback in the initial HTML so the root document contains meaningful text and links before React loads.
- Removed the keyword meta tag; page relevance is expressed through useful copy and page structure rather than keyword stuffing.
- Added `robots.txt`. Private routes are not blocked by robots.txt because crawlers must be able to fetch the page to observe its noindex directive. API and runtime configuration endpoints are disallowed.
- Configured Cloudflare Static Assets `auto-trailing-slash` handling: folder-index landing pages use trailing-slash canonical URLs, while private SPA route shells are emitted as `.html` assets so their no-slash application URLs retain matching canonicals. The Express static server also resolves `.html` extensionless paths, preserving the same initial noindex response when the backend origin is requested directly.
- Generates `sitemap.xml` from the canonical homepage, nine SEO landing pages, and twelve public application routes. Private, dynamic-only, and non-canonical routes are excluded.

### Static landing pages

The build generates these stable, pre-rendered URLs for the nine search-focused guides:

| Landing page | Canonical URL | Existing workspace destination |
|---|---|---|
| Chemical Equation Balancer | `/tools/chemical-equation-balancer/` | `/reactions` |
| Molecular Weight Calculator | `/tools/molecular-weight-calculator/` | `/formula` |
| Chemistry Calculator | `/tools/chemistry-calculator/` | `/analytical-calculator` |
| Thermodynamics Calculator | `/tools/thermodynamics-calculator/` | `/thermodynamics` |
| Chemical Equilibrium Calculator | `/tools/chemical-equilibrium-calculator/` | `/reactions` |
| Chemical Kinetics Calculator | `/tools/chemical-kinetics-calculator/` | `/analytical-calculator` |
| FTIR Spectrum Analyzer | `/tools/ftir-spectrum-analyzer/` | `/spectroscopy` |
| NMR Spectrum Analyzer | `/tools/nmr-spectrum-analyzer/` | `/spectroscopy` |
| Molecular Structure Viewer | `/tools/molecular-structure-viewer/` | `/visualizer` |

Each page has original explanatory copy, one H1, hierarchical H2 sections, a practical workflow, FAQs, a clear link into the application, descriptive logo alt text, canonical metadata, Open Graph/Twitter metadata, and JSON-LD WebPage/BreadcrumbList structured data. The copy distinguishes calculation conventions from scientific proof and states relevant model limitations. No fabricated ratings, citations, or scientific performance claims are used.

The destination links intentionally point to existing workspace routes. The landing pages do not claim that a new standalone calculator UI was created where the repository only contains a related workspace.

### Public application routes

The existing public SPA routes (periodic table, compounds, visualizer, formula calculator, analytical calculator, symmetry, spectroscopy, thermodynamics, reactions, documentation, privacy, and terms) also receive path-specific static HTML shells. Each shell has its own title, description, canonical URL, Open Graph/Twitter metadata, one H1, and meaningful introductory text before React loads. The React application then mounts the interactive route. These public route canonicals are included in the sitemap. Private routes use separate noindex shells and are excluded.

### Structured data

- Homepage: Organization and WebSite JSON-LD.
- Static tool pages: WebPage and BreadcrumbList JSON-LD.
- Existing SPA routes: route-aware WebPage JSON-LD for indexable routes.
- No aggregate ratings, reviews, unsupported prices, or invented author credentials are included.

### Performance and rendering

- Added route-level React lazy loading so the application does not eagerly load every tool page on first navigation.
- Added vendor chunk boundaries for React, query utilities, PDF.js, molecular drawing, and KaTeX.
- Deferred the large 3Dmol.js and RDKit browser libraries until the molecular visualization component actually needs 3D or 2D structure rendering.
- Replaced CSS `@import` font loading with HTML preconnect and stylesheet hints; the Google Fonts URL uses `display=swap`.
- Added a responsive, lightweight stylesheet for the static landing pages with system-font fallbacks, mobile layout rules, and reduced-motion support.
- Static landing pages contain no hero images or other large media, avoiding unnecessary image payload and layout shifts.
- The landing page logo has explicit width/height and descriptive alt text.

## Automated build validation

The production build runs `scripts/generate-seo.mjs` after Vite and then `scripts/validate-seo.mjs`. The validator checks:
- sitemap XML declaration, namespace, duplicate URLs, and approved canonical URL set;
- robots.txt sitemap reference and crawler access to noindex routes;
- presence of all nine prerendered landing pages;
- unique title/description/canonical metadata;
- exactly one H1 and semantic main/article landmarks;
- Open Graph and Twitter metadata;
- valid JSON-LD JSON with WebPage and BreadcrumbList nodes.

These checks are part of `pnpm build` and therefore run in the existing GitHub Actions build job.

## Validation not claimed

This repository change does not claim that Google has indexed the pages or that Lighthouse/Core Web Vitals scores have improved. Lighthouse, Search Console URL Inspection, Rich Results Test, mobile-device testing, and a production crawl require a deployed, publicly reachable canonical hostname and were not run as part of this code change. The generated build artifacts must pass CI before merge.

## Post-deployment checklist

1. Verify `https://lab.hashee.space/`, each `/tools/<slug>/` landing page, public app routes, `/robots.txt`, and `/sitemap.xml` return HTTP 200 from the production Worker.
2. Inspect page source (not only the rendered DOM) and confirm each landing page has its own title, description, canonical URL, H1, and JSON-LD.
3. Validate JSON-LD with Google's Rich Results Test or Schema Markup Validator. BreadcrumbList/WebPage may be valid structured data without qualifying for a rich result.
4. Run Lighthouse on mobile and desktop for the homepage and representative tool pages. Record LCP, INP, CLS, TBT, accessibility, and performance scores; optimize against field data when available.
5. Test at narrow mobile widths, keyboard navigation, reduced-motion preferences, and screen-reader landmarks.
6. Add the canonical property to Google Search Console, submit `/sitemap.xml`, inspect representative URLs, and monitor indexing/canonical selection.
7. Review Search Console coverage, crawl stats, Core Web Vitals, and sitemap processing after deployment.

## Files

- `scripts/seo-pages.mjs`: canonical site origin and landing-page content.
- `scripts/app-routes.mjs`: metadata and crawlable fallback content for public application routes.
- `scripts/generate-seo.mjs`: static HTML and sitemap generation.
- `scripts/validate-seo.mjs`: build-time SEO assertions.
- `src/components/SeoManager.tsx`: route metadata and noindex controls.
- `public/robots.txt`, `public/seo.css`, `index.html`, `src/App.tsx`, `vite.config.ts`, and `package.json`.
