# Hashee Lab Educational Content Strategy

Phase 7 — Educational content and organic search growth  
Platform: https://lab.hashee.space/learn/

## Purpose

Build a searchable chemistry learning centre for students, educators, laboratory practitioners, and scientifically curious readers. Each lesson must explain a concept, allow a reader to reproduce a calculation, expose assumptions, and help interpret the result. It must remain useful without an account or a Hashee Lab tool.

Prioritize learner outcomes over page count. Avoid keyword stuffing, near-duplicate pages, generic calculator landing pages, unsupported claims, and high-volume AI-generated copy.

## Information architecture

The Learning Centre lives at /learn/. Canonical article URLs use /learn/{article-slug}/. The taxonomy contains nine categories:

| Category | Scope | Initial coverage |
|---|---|---|
| General Chemistry | Stoichiometry, formulae, bonding, reactions, conservation | Balancing chemical equations |
| Physical Chemistry | Molecular behaviour, energy, equilibrium, kinetics | First-order kinetics |
| Organic Chemistry | Functional groups, structure, reaction patterns, mechanisms | Planned |
| Analytical Chemistry | Measurement, concentration, calibration, uncertainty | Molar mass and formula interpretation |
| Computational Chemistry | Molecular models, simulation, methods, computed properties | Planned |
| Thermodynamics | Heat, work, enthalpy, entropy, Gibbs energy | Planned |
| Chemical Kinetics | Rate laws, reaction order, integrated laws, half-life | First-order kinetics |
| Spectroscopy | IR, UV-Vis, NMR, mass spectrometry, signal interpretation | Planned |
| Molecular Chemistry | Formulae, structure, geometry, composition | Molar mass and formula interpretation |

Categories may cross-link to a lesson when the concept genuinely belongs in more than one discipline. Do not duplicate an article to fill multiple categories. Empty categories are explicitly labelled as planned.

## Search-intent clusters

Build each cluster around one canonical, comprehensive lesson. Add supporting articles only when they answer a distinct learner question.

| Cluster | Pillar query | Candidate supporting questions |
|---|---|---|
| Stoichiometry | how to balance chemical equations | balancing ionic equations; coefficients vs subscripts; balancing redox equations |
| Formula and molar mass | how to calculate molar mass from a chemical formula | parentheses; hydrates; formula mass vs molar mass; mass-to-moles |
| Kinetics | first-order reaction rate law and half-life | integrated rate laws; determine reaction order; rate-constant units |
| Thermodynamics | enthalpy, entropy, and Gibbs free energy explained | sign conventions; Hess's law; spontaneity vs rate |
| Analytical chemistry | concentration and dilution calculations | calibration curves; significant figures; uncertainty |
| Spectroscopy | how to interpret an IR spectrum | functional-group regions; peak intensity; confirmatory evidence |
| Molecular structure | molecular geometry and VSEPR | bond polarity; molecular polarity; symmetry |
| Organic chemistry | functional groups and reaction patterns | nucleophiles/electrophiles; substitution vs elimination; mechanism evidence |
| Computational chemistry | interpreting molecular models and calculated properties | conformers vs experimental structures; method limitations |

These are editorial hypotheses, not measured search-volume claims. Validate demand with Search Console, learner questions, SERP inspection, and actual tool usage before expanding a cluster.

## Article specification

Every substantial lesson should include:
1. Clear search intent, audience, prerequisites, and scope.
2. Accurate definitions, governing principles, assumptions, and boundaries.
3. Correct mathematical notation, symbol definitions, units, and sign conventions.
4. A reproducible procedure independent of the application.
5. A worked example with inputs, intermediate arithmetic, result, units, precision, and a check.
6. Interpretation: what the result means and what it does not establish.
7. Common conceptual, dimensional, notation, and model-selection errors.
8. Practical application and relevant limitations.
9. Authoritative references linked to the claims they support.
10. Honest author, scientific reviewer, review status, and update date.
11. Contextual links to relevant tools and genuinely related lessons.

The article must teach the method before any optional tool call-to-action. Never require a calculator to reveal the worked solution.

## Scientific quality and governance

- Prefer primary literature, IUPAC terminology, NIST/CIAAW reference data, national metrology institutes, university textbooks, and established scientific publishers.
- Verify that each cited source supports the exact claim. Avoid citations that merely mention a topic.
- Recompute examples independently and check dimensions, units, constants, and assumptions.
- Distinguish definitions, approximations, empirical models, theoretical models, and experimental observations.
- Do not present AI-generated interpretation as experimental fact. A balanced equation does not predict products, mechanism, or yield.
- Never invent reviewer names, qualifications, affiliations, or peer-review claims.
- The initial lessons disclose: source-checked editorial draft; independent subject-matter review pending. Assign a qualified reviewer before changing this status.
- Correct material errors promptly and retain an update date and internal change note.

Publication gate: an article may be marked independently reviewed only after a qualified reviewer checks chemistry, mathematics, examples, references, and wording. If review is incomplete, show that status explicitly.

## Tool integration

- Equation balancing → /reactions
- Formula parsing and molar mass → /formula
- Analytical quantities → /analytical-calculator
- Kinetics → /thermodynamics (Thermodynamics Studio includes kinetics tools)

Explain the tool's role and limits. Tool output does not replace derivation or references. Do not imply a tool validates experimental methods, predicts products, or confirms an interpretation unless that capability is implemented and validated.

## Technical SEO

- One primary intent per URL; unique title, description, H1, and canonical.
- Human-readable slugs; no duplicate category copies or query-parameter index pages.
- Prerender article content as crawlable HTML while retaining React search and category filtering.
- Use truthful Article structured data and author/date metadata. Do not add unsupported ratings, reviews, or credentials.
- Add published article URLs to the sitemap; exclude drafts, search states, and empty taxonomy pages.
- Use descriptive internal links, breadcrumbs, accessible equation text, semantic headings, keyboard-operable filters, and responsive layouts.
- Create original diagrams where they materially improve understanding. Do not substitute decorative stock imagery for explanation.
- Monitor Search Console indexing, impressions, clicks, query relevance, and Core Web Vitals. Rankings are not guaranteed.

## Initial inventory and measurement

Initial release: three lessons covering equation balancing, molar mass, and first-order kinetics. All nine categories are visible; six categories have no published lesson yet.

Review monthly: eligible vs indexed URLs, impressions, clicks, CTR, query-to-page relevance, consented meaningful tool handoffs, broken references, review completion, and content freshness. Do not optimize for page count, keyword density, time-on-page alone, or raw CTA clicks. Never claim traffic or ranking outcomes without measured data.

Current limitations: three lessons only; independent subject-matter review is pending; search demand has not been quantified; organic growth cannot be guaranteed.
