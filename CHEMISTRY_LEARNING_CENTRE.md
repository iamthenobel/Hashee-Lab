# Chemistry Learning Centre

The Learning Centre at `/learn` now reads published lessons from Neon through the existing Express API. It uses the project's existing React/Vite, Express, Neon Auth, Neon Data API and PubChem infrastructure.

## First deployment

1. Apply `db/migrations/0008_chemistry_learning_centre.sql` to the **staging** Neon branch first. Do not apply it to production until staging verification is complete.
2. Configure the Render staging service with the existing `VITE_NEON_DATA_API_URL` and a server-only `CHEMISTRY_DATA_API_TOKEN`. The token must be a valid Neon Data API JWT for the verified administrator identity already authorized by the SQL policy. Never add it to a `VITE_*` variable or commit it. Neon Auth access JWTs expire; rotate this server secret when the token expires. For unattended production imports, replace this temporary JWT-based server credential with a durable server-side database connection/service identity before scheduling imports.
3. Deploy the staging API and frontend. Sign in as the verified administrator and open `/learn`; use **Run bulk import**.
4. Review `chemistry_import_jobs` and `chemistry_import_logs` in Neon. Confirm that OpenStax records are attributed, LibreTexts pages remain external-only, and Europe PMC full-text reuse is not enabled unless an explicit CC BY/CC0 licence is present.
5. Verify public lesson reads, signed-in bookmarks and reading progress with a non-admin account. Then repeat the migration and configuration steps for production after approval.

The admin UI calls the server endpoint with the current Neon Auth JWT. The API checks `public.is_chemistry_learning_admin()` in PostgreSQL; the email check is repeated inside the database and is not based only on frontend visibility.

## Ingestion and licensing

- OpenStax Chemistry 2e chapter pages are retrieved from the publisher's public pages and attributed under CC BY 4.0. The importer hashes chapter text, skips unchanged source records, and updates changed content by source key.
- Chemistry LibreTexts is currently indexed as a set of external bookshelf resources. Page-level reuse rights are not inferred from the site name; content is not republished by this importer.
- Europe PMC is queried for open-access chemistry/biochemistry records. Metadata and abstracts are indexed; the reuse flag is true only when the API reports CC BY or CC0. The current importer does not download and republish full-text XML.
- PubChem PUG REST properties are cached in `chemistry_compounds` for 30 days. The API falls back gracefully when PubChem is unavailable.
- Imported source HTML is reduced to plain Markdown-like text before it is stored. It is not inserted as executable HTML. Page-specific diagrams, complex tables and MathML require a future source-aware converter; original publisher links remain available.

## Data model

Migration 0008 creates hierarchical categories and topics, lessons and sections, source resources, compound records and lesson relationships, per-user bookmarks and reading progress, plus import jobs/logs. PostgreSQL stores a generated weighted `tsvector` and a GIN index for lesson search. Public readers can only select published lessons. User activity is scoped with `auth.uid()`; content writes and import history require the verified administrator identity.

## API

- `GET /api/learning/categories`
- `GET /api/learning/lessons?q=&category=&limit=&offset=`
- `GET /api/learning/lessons/:slug`
- `GET /api/learning/compounds/:cid`
- `GET/POST/DELETE /api/learning/me/bookmarks`
- `GET/POST /api/learning/me/progress`
- `POST /api/learning/admin/import`
- `GET /api/learning/admin/imports`

## Current scope and limitations

The initial OpenStax catalogue contains a curated set of Chemistry 2e chapters rather than a complete crawl of every publisher collection. The importer is incremental and source-key deduplicated, but a failed run should be retried manually from the admin UI. The admin interface can inspect import history, edit lesson title/summary/Markdown/licensing metadata, and change draft/review/published/archive status. Category and topic restructuring, arbitrary source discovery, richer figure/table conversion, and a durable unattended import scheduler remain follow-on work. Search currently covers lesson title, summary and stored Markdown text. Search history is not persisted. The reader supports headings, lists and display TeX; complex Markdown tables and embedded publisher diagrams are not yet faithfully rendered.

Do not treat this feature as a substitute for editorial review. Imported chemistry content must be checked for scientific accuracy, context, source terms and accessibility before being used as instructional material.
