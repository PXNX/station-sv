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
  retry, streamed station photo.
- Admin telemetry: `/insights` dashboard (12 parallel aggregates), admin-only,
  plus indexes for `pending_edits` and `sessions`.
- Test infra + 40 new tests (50 files / 280 total): handler tests (station page,
  search, pending queue, edit page, logout, OAuth callback, favorites API),
  component flows (Home filters/suggestions, offline search, Favorites, Station
  page, StationMap, CookieBanner), consent state, station-cache persistence,
  service worker.
- Fixed: search input reset on results pages; insights tables scroll on phones;
  secondary text contrast on insights aligned to the rest of the app.
- Full UI pass across all routes (structure, a11y names, overflow, contrast,
  responsive heuristics) - clean. 22 screenshots under `/tmp/opencode/shots/`.
- Everything committed and pushed (Vercel deploys on push); dev servers stopped.

## Open
- The four background audits (public pages, signed-in pages, cross-page
  consistency, bundle weight) never reported back. If their findings arrive,
  fix them and push a follow-up.
