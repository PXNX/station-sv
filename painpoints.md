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
