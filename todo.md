- [x] Bildquellen und zugeordnete Urheber in Stationsdaten prüfen.
- [x] Urheberzuordnung für Stationsbilder gegen die tatsächliche Bildquelle korrigieren.
- [x] Navigation und zentrale Oberflächenbereiche gestalterisch überarbeiten.
- [x] Datenkorrektur, Tests, Build und GitHub-Übertragung prüfen.
- [x] Offene Datenquellen für deutsche Bahnhöfe und ihre Nutzungsbedingungen prüfen.
- [x] Stationsinformationen in klaren, fachlich getrennten Datenbereichen strukturieren.
- [x] Bestehende DB-Stationen nur mit überprüften offenen Quelldaten vorbefüllen.

# Current work (2026-12-19)

## Done
- Perf work, A/B measured: photo cache (bounded, LRU, miss TTL), favorites API
  shared cache, session memo, trimmed payloads, DB pool sizing, narrowed search
  retry, streamed station photo. 8 local commits, not pushed.
- Admin telemetry: `/insights` dashboard (12 parallel aggregates), admin-only.
- Indexes for `pending_edits` and `sessions` (schema + `drizzle/0002_admin_queue_indexes.sql`).
- Test infra: `test/helpers/{event,http,db}.ts`, `$app/manifest` and
  `$app/service-worker` mocks, `unstubGlobals`, `$app/state`/`$app/env` reset in setup,
  PGlite client exported for rollback helpers.
- 40 new tests, all green (280 total): handler tests for the station page, search,
  pending queue, edit page, logout, OAuth callback and favorites API; component
  flows for Home (filters, suggestions), offline search, Favorites, Station page,
  StationMap, CookieBanner; consent state; station-cache persistence; service worker.
- Fixed a real bug found by the tests: the search input on a results page was reset
  on every keystroke by the URL-sync effect (`src/routes/+page.svelte`).
- 26 screenshots at `/tmp/opencode/shots/` (13 routes x mobile/desktop) for the user.

## In progress
- 4 background audits: public pages visual check, signed-in pages visual check,
  cross-page consistency, client bundle audit. Collect reports, then fix findings.

## Remaining
- Final `bun run check`, `bun run lint`, `bun run test` (check and test already pass).
- Changelog entry for user-visible changes (`src/lib/changelog.ts`).
- Push the batch (Vercel deploys on push).
- Stop the mock dev servers on ports 4312 and 4313.
