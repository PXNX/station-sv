# Pain points (station data correctness pass, 2026-12-30)

## Scope / context

- Task: "research way deeper to provide the most correct data possible for stations, make use of some existing skills and research-notes repo where it might be useful" (then: document, commit, push).
- Outcome: verified StaDa field mappings against the StaDa v2 OpenAPI spec, confirmed Railway-Stations.org ID mapping with live API checks, fixed a factual Wi-Fi label error and an unsupported toilet-night inference in the generator + data files, documented sources/caveats, committed and pushed only the relevant files.
- Subagents: **none were used**. I did the research and edits directly in the main session. There were therefore no subagent failures to report; the sections below note where subagents would likely have struggled.

## Pain points encountered

### 1. Built-in web search was unavailable (billing/402)

- The native `websearch` tool returned `OpenCode Web Search requires payment (HTTP 402)`.
- Impact: I could not use the preferred built-in research path and had to fall back to the local `websearch` CLI (`~/.local/bin/websearch`, keyless engines).
- Friction: the CLI results were noisy/low-signal for technical API field questions (DuckDuckGo Lite returned 202/blocked in one attempt; SearXNG returned mixed irrelevant results). It was faster to target authoritative URLs directly (`webfetch`/`curl`) than to trust general search snippets.
- What would have helped: a working native websearch provider, or a search mode biased toward official docs/specs.

### 2. Authoritative source pages were missing/moved

- `https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada` returned 503 during the session.
- `https://data.deutschebahn.com/dataset/data-stationsdaten.html` returned 404.
- `https://bahnhof.de/service/wlan-am-bahnhof` redirected to a `db.info` URL that did not fetch cleanly.
- Impact: I could not read the human-facing StaDa product page at the moment of research.
- Workaround: I used the StaDa v2 OpenAPI spec mirror on apis.guru (`https://api.apis.guru/v2/specs/deutschebahn.com/stada/2.2.01/swagger.json`), which contained the field descriptions needed to verify the mapping (`hasWiFi` = "public Wi-Fi is available y/n", `hasPublicFacilities` = "public facilities y/n", `hasMobilityService` is a string status). This was sufficient for the specific correctness questions.
- Residual risk: the mirror describes v2.2.01; a newer StaDa revision could change semantics. I could not confirm the latest product-page wording live.

### 3. No live StaDa API credentials / no production DB access

- `crawl-db.ts` requires `DB_CLIENT_ID`/`DB_API_KEY` (and the app needs `DATABASE_URL`) which were not available in this environment.
- Impact: I could not re-crawl the live StaDa API, could not verify every field against a fresh API response, and could not apply the corrected data to a deployed database.
- Consequence: fixes were applied to the generator and the checked-in source data files (`tools/stations-latest.json`, `tools/stations-latest.sql`) and documented; the live DB still needs a re-import/update to reflect the corrected notes.

### 4. Ambiguous/overloaded field semantics across pipelines

- `station_id_ger` / `stationIdGER` is used for Railway-Stations.org photo/map lookups, but different pipelines populated it differently:
  - `tools/crawl-db.ts` (StaDa) stores StaDa `number` (correct for RS lookups; confirmed by live RS API spot checks).
  - `tools/match-stations-de.ts` (Bahn-Vorhersage + RS) matches by DS100 short code and leaves many stations unmatched (6445/14996 matched) and used a different ID source path.
- Impact: easy to misread the data as wrong without tracing the ID space. It took explicit cross-checks to confirm the StaDa number is the right RS id.
- What would help: a clearer field name/comment in schema and tools (e.g. "Railway-Stations.org station id; for DB StaDa imports this equals StaDa station number").

### 5. "Correct" was underspecified for some fields

- The request asked for "most correct data possible for stations" but did not name the specific defect. I had to infer likely correctness problems from the code/data.
- Some fields are inherently ambiguous:
  - `hasPublicFacilities` (StaDa) is described only as "public facilities y/n" but the app stores it as `has_toilets` with note "Public facilities available". This is approximate, not fully verifiable as "toilets" from the spec alone.
  - `isOpen24h` is derived from DB information/local service staff 24/7 availability windows; "open 24h" is a reasonable UI label but not the same as "every facility is open 24h".
  - `city` comes from StaDa mailing address, which can differ from the locality a traveller expects.
- Resolution: I fixed only the clearly wrong claim (WIFIonICE station label) and the unsupported night-toilet inference, and documented the remaining ambiguity instead of inventing data.

### 6. Dirty pre-existing worktree

- The repo already had many unrelated modified tracked files and untracked `.spannercg/` / `spannercg.json` before I started.
- Impact: I had to avoid staging/committing unrelated work, and I could not trust a normal full-worktree build as evidence for my changes alone.
- Concrete friction: the first `bun --smol run build` failed with `Icon \`fluent/data-bar-24-regular\` not found` caused by a pre-existing modified `src/routes/(admin)/insights/+page.svelte` (not my change). To verify my own change cleanly, I temporarily stashed the pre-existing tracked changes, restored only my 4 files, ran the build, then restored the stash. The `.svelte-kit` generated files also conflicted during stash pop and had to be restored.
- Risk: this workflow is easy to get wrong in a dirty tree; a careless `git add -A` or stash/pop mistake could have damaged unrelated work.

### 7. Data-file formatting churn

- `tools/stations-latest.json` was re-serialized by Python (`json.dump`) to apply the 11 `toiletsOpenAtNight` nulls cleanly, which produced a very large diff (formatting/representation churn) even though the semantic data change was small (147 note replacements + 11 nulls).
- The SQL file was patched surgically for those same semantic changes, but it is still a large generated artifact.
- Impact: the commit diff is noisy and harder to review than the actual logical change.
- Better approach (not taken due to size/risk): a minimal in-place JSON patch preserving original formatting, or regenerating both JSON and SQL via the same crawler code path with credentials.

### 8. Evidence limits for "deep research"

- I could confirm spec-level field meanings and ID mapping, but not every station's real-world amenity state.
- The data model mixes imported directory facts and traveller-amenity fields in `stations`; StaDa covers only some of those fields. "Most correct possible" therefore means "most source-faithful and least overclaimed", not "fully complete".
- Community/real-world claims (warm sleep, outlets, toilet night access) would require human reports or station-specific verification; inventing them would be worse than leaving them null.

## Where subagents would likely struggle (no subagents used)

- **Research subagents** would hit the same websearch 402 / noisy-CLI problem and might over-trust low-quality search snippets instead of reading the StaDa spec. They would need explicit instruction to prefer authoritative specs/APIs.
- **Code-edit subagents** would be at risk in this dirty worktree: they might stage unrelated modified files, "fix" the unrelated build failure, or revert generated `.svelte-kit` files incorrectly.
- **Data-fix subagents** would likely over-correct ambiguous fields (e.g. guessing toilet availability, "fixing" mailing cities, or renaming Wi-Fi to a guessed brand) unless tightly constrained to "no invented data; only source-verifiable changes."
- **Verification subagents** would need to distinguish environment/pre-existing failures (the icon build error from unrelated dirty changes) from regressions caused by the actual patch.

## Verification performed

- `bun lint` (pass)
- `bun --smol run check` (pass, 0 errors/warnings)
- `bun --smol run test` (pass, 50 files / 283 tests)
- `bun --smol run build` (pass when run against clean tree + only this change; failed earlier only due unrelated dirty UI change)
- Content sanity checks: no `WIFIonICE` remains in `tools/stations-latest.json`; `toiletsOpenAtNight=true` count is 0.

## Files changed by this pass

- `docs/STATION_DATA_SOURCES.md`
- `tools/crawl-db.ts`
- `tools/stations-latest.json`
- `tools/stations-latest.sql`
- `painpoints.md` (this document)

## Follow-up pass (2026-12-30): resolutions for 2 and 4

Point 2 (authoritative source pages missing/moved) and point 4 (overloaded station id semantics) were
revisited with live checks, Wayback snapshots and the research-notes tooling (`research access`,
`research render`) plus the `evidence-negative-log` / `manual-archive-lookup` / `genealogy-deep-pass`
method patterns (dated checks, negative evidence, no invented data).

### 2. Source pages — resolved and documented

- Confirmed the DB API portal's HTTP 503 on 2026-12-30 is **maintenance mode** (rendered page), not a
  moved product: `product/stada`, `stada/api/173477` (API 2.11.0) and `product/open-station` all
  exist. Content verified via Wayback snapshots (2026-10-30) and indexed pages.
- Confirmed current StaDa facts: API base `.../station-data/v2`, version 2.11.x, CC BY 4.0, one key
  per app/customer, terms max 1 call/day/key (plan lists 10 req/s), contact email.
- Found the current DB Open Data migration notice (portal moved 2024-03-10 to Mobilithek/GovData/
  Opendata-ÖPNV); recorded the old dataset URL 404 as a dead end.
- Verified OpenStation docs repo, product page, API base, both Mobilithek offers (NeTEx + SIRI FM),
  both stable `bahnhof.de/daten/...` redirects, CC0/Apache-2.0 licence split, Mobilithek-vs-Marketplace
  recommendations and breaking-change lead times.
- Verified Railway-Stations.org OpenAPI/RSAPI details (string ids, shortCode semantics, per-photo
  licences), Bahn-Vorhersage ODbL/attribution + Mobilithek stops offer, DB station WLAN pages
  (WIFI@DB vs WIFIonICE) and DB station-plan PDF id behavior.
- Rewrote `docs/STATION_DATA_SOURCES.md` with a dated source map, field mapping notes and an
  access/negative-evidence log (dead/moved/maintenance URLs) so future passes do not retry blindly.

### 4. Station id semantics — reconciled and documented

- Confirmed the app uses `stations.station_id_ger` as the Railway-Stations.org station id for photo
  lookups and map links, while also using it as the DB station number for `bahnhof.de` station-plan
  PDFs. Added clear comments in `schema.ts`, `types.ts`, `photo-cache.ts`, `station/[eva]/+page.server.ts`
  and the tools, and documented the full identity model in `docs/STATION_IDENTIFIERS.md`.
- Audited all 5,409 StaDa stations against the live RS `de` list (8,593 stations): 5,354 id+location
  matches (max 1,004 m), 55 exceptions. 27 had a unique RS match via DS100/RL100 short code or exact
  name+proximity; 14 numeric ones were corrected in `tools/stations-latest.json` and `.sql`; 13 map to
  non-numeric RS ids (e.g. `Z943`) and 28 have no RS match (documented, not invented). Three additional
  nearby non-numeric name-variant candidates are listed for manual follow-up.
- Added shared matching helpers in `tools/lib/railway-stations.ts`; updated `tools/crawl-db.ts` to
  reconcile future StaDa crawls against the live RS list (id → RIL100 shortCode → exact name +
  proximity, numeric-only storage); updated `tools/match-stations-de.ts` to use the shared matcher and
  to skip alphanumeric ids for the integer column.
- Added `tools/audit-station-identifiers.ts` (reproducible audit; supports `--json`) and documented
  the remaining legacy limitation: `station_id_ger` is `integer`, so non-numeric RS ids need a future
  schema migration (separate DB station number and RS id text column).

## Follow-up pass (2026-12-30): deterministic fixes for the remaining pain points

The remaining pain points were addressed by moving repeatable decisions into checked-in scripts and
tests so future passes do not rely on ad-hoc one-off commands. The earlier pending workspace changes
were committed in `8d18332` (including the missing AppHeader icon import fix) and pushed, so the
worktree no longer carries the pre-existing dirty state from point 6.

### 1. Web search availability — environment note

- The native websearch provider is now configured on this host (`websearch: random`), replacing the
  402 fallback path. Independently, `tools/check-station-sources.ts` checks source URLs directly over
  HTTP, so source verification no longer depends on search snippets.

### 3. No live StaDa credentials / production DB — deterministic DB update path

- Added idempotent `drizzle/0003_station_data_corrections.sql` for the existing production rows:
  fixes the 147 legacy Wi-Fi notes, clears the 11 inferred `toilets_open_at_night` values, and
  corrects the 14 numeric station ids (guarded by old value + EVA).
- Added `tools/apply-station-data-corrections.ts` (`bun run apply:station-corrections`, requires
  `DATABASE_URL`) following the existing migration-apply pattern.
- A PGlite test (`test/tools/station-corrections.test.ts`) applies the migration twice and verifies
  idempotency and all affected rows. Credentials themselves are still not available in this
  environment; the migration remains for the deployment/DB step.

### 5. "Correct" underspecified fields — explicit invariants

- `tools/validate-station-data.ts` (`bun run validate:stations`) encodes the deterministic rules:
  unique EVA and `stationIdGER`, category/price 1–7, German coordinate bounds, boolean/null field
  types, no `WIFIonICE` note, no machine-inferred `toiletsOpenAtNight`, canonical JSON and exact
  JSON/SQL sync.
- `test/tools/station-data.test.ts` validates the real checked-in data (5,409 stations) and
  negative fixtures, so violations fail `bun run test`/`bun run ci`.

### 6. Dirty worktree — committed and guarded workflow

- All previously pending workspace changes were committed (`8d18332`) and pushed; only local
  `.spannercg/` / `spannercg.json` tool artifacts remain untracked by design.
- The canonical sync + validation scripts make it safe to re-run imports/formatting without
  reintroducing large one-off formatting diffs.

### 7. Data-file formatting churn — canonical sync script

- Extracted the SQL generator into `tools/lib/station-sql.ts`; `tools/crawl-db.ts` now uses it too.
- `tools/sync-station-data.ts` (`bun run sync:stations [-- --write]`) writes canonical JSON
  (`JSON.stringify(..., null, 2) + newline`) and regenerates the SQL from the same data; without
  `--write` it exits non-zero and reports the first differing line. `tools/validate-station-data.ts`
  also fails on any JSON or SQL drift.

### 8. Evidence limits — reproducible evidence instead of prose only

- `tools/check-station-sources.ts` (`bun run check:sources`) re-checks all documented source URLs with
  a dated status/markdown/JSON report; it treats gateway maintenance as a warning and fails only on
  dead/unreachable sources.
- `tools/audit-station-identifiers.ts` (`bun run audit:stations`) reproduces the Railway-Stations.org
  id audit; the migration and validation tests cover the corrected data. Real-world amenity fields
  not present in StaDa/RS remain null by design (no invented data).

## Deep research follow-up (subagents, 2026-12-30)

Four parallel research batches completed (resumed after a runtime exit; OpenStation batch file survived
a provider NUL-character error). Full synthesis: `docs/research/STATION_DATA_DEEP_RESEARCH.md`,
batch findings under `docs/research/findings/`, normalized 66-event ledger in
`docs/research/ledger.jsonl`, manual queue in `docs/research/manual-todo.md`, validator
`python3 docs/research/check_research.py` (passes).

Highest-impact newly proven pain points:
- Fresh Drizzle migrations cannot seed the checked-in data (`category`/`price_category` missing;
  `opening_hours varchar(100)` rejects 172/174 values); journal only tracks 0000.
- Generated station SQL `ON CONFLICT` overwrites community-editable columns (including NULL);
  PGlite proof.
- Identifier split remains necessary: 13 Z ids + 3 candidates cannot fit integer `station_id_ger`;
  14 corrected rows use RS id for DB station-plan PDF; all 41 exception stored ids return RS 404.
- Edit/pending flow coerces unknown null booleans to false.
- README/About credit OpenStation (not consumed) and omit StaDa CC BY 4.0 / Bahn-Vorhersage ODbL
  attribution; UI labels overclaim public facilities as toilets and staff 24/7 as access 24/7.
- OpenStation (CC0) is a strong EVA-keyed audit/enrichment source for category/price/accessibility/
  toilets/platforms/lifts, but has no Wi-Fi/outlets/warm sleep/opening hours; db.info terms restrict
  automated extraction; warm sleep/outlets/night toilets remain community-only.
