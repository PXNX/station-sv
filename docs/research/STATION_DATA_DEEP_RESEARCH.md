# Station data deep research (as_of 2026-12-30)

Status: **complete** (4 parallel research batches; source-checked against live APIs, official docs, and
checked-in data). Research itself changed no app code; it produced the four finding files under
`docs/research/findings/`, the merged ledger (`docs/research/ledger.jsonl`, 66 unique events) and the
manual queue (`docs/research/manual-todo.md`).

## Scope and method

Deepen confidence in Station Atlas's station data: authoritative fields, identifier edge cases,
amenity ground truth, data-quality gaps and deterministic follow-up work. Each batch used primary
sources and APIs first, recorded negative/blocked evidence, and kept all repository files untouched
except its own finding file. All checks are dated 2026-12-30 UTC.

## Executive summary (top findings)

1. **Critical — fresh migrations cannot seed the checked-in station data.** `drizzle/0000_...sql`
   predates `category`/`price_category` and declares `opening_hours varchar(100)` while
   `schema.ts` says `text`; 172 of 174 `openingHours` values are >100 characters. A PGlite replay
   fails on missing `category`, then on `value too long for type character varying(100)`.
   `src/lib/server/db.mock.ts` hides this with manual `ALTER TABLE`s. Drizzle metadata/journal only
   tracks `0000`; `0001`–`0003` are invisible to `drizzle-kit migrate`, and `0002` has no runner.
2. **Critical — the generated SQL upsert overwrites community-editable fields (including with NULL).**
   `tools/lib/station-sql.ts`'s `ON CONFLICT` updates `has_toilets`, `toilet_notes`, `has_wifi`,
   `wifi_notes`, `is_open_24h`, `opening_hours`, `additional_info`, name/city/category/price/id/coords
   with `EXCLUDED`; only six community-only fields (`has_warm_sleep`, `sleep_notes`, `has_outlets`,
   `outlet_notes`, `toilets_open_at_night`, `wifi_has_limit`) are preserved. A PGlite proof showed
   human values wiped, contradicting `docs/STATION_DATA_SOURCES.md`.
3. **High — `station_id_ger` is still overloaded and string-unsafe.** Live audit confirms
   5,368/5,409 stations have valid Railway-Stations.org numeric ids; **13** match only non-numeric
   `Z…` ids and **28** have no RS match. All 41 current stored ids return HTTP 404 on
   `photoStationById`. The integer column cannot store `Z943`-style ids; the 14 corrected rows now
   use RS ids where the station page builds DB station-plan PDF URLs (`bahnhof.de/.../{number}.pdf`)
   from the same column; the crawler drops the original DB station number.
4. **High — OpenStation is valuable but cannot replace StaDa.** It is official CC0 NeTEx v2.0/SIRI
   data keyed by EVA with authoritative category, price category, name/city, RIL/DS100, rich
   accessibility flags, platforms/tracks, equipment, `SanitaryEquipment` and minutely lift status.
   It has **no** Wi-Fi, outlets, warm sleep, station opening hours/24h access, or toilet night hours;
   `SanitaryEquipment` is newly published (absence ≠ no toilet). Recommended as a read-only
   EVA-keyed audit/import layer, not an overwrite of community amenity fields.
5. **High — StaDa is a directory spine, not an amenity ground truth.**
   Coverage: `hasWifi` 147/5,409, `hasToilets` 641 (derived from generic `hasPublicFacilities`),
   `openingHours` 174, `isOpen24h` 11; no warm sleep, outlets, night toilets or Wi-Fi limits.
   DB's "~600 Wi-Fi stations" includes WIFI@DB **and** partner offers (Telekom/Mobyklick/RMV_WLAN),
   explaining the 147 as a DB-managed subset; StaDa vs `db.info` WLAN cards agreed 63/64 sampled
   pages, but stale StaDa flags exist for lockers/travel centres/toilets/taxi/parking.
   `db.info` pages are the best per-station reference but their terms (§IV) forbid automated
   extraction without written consent; use manual/golden checks, not a bulk scraper.
6. **High — edit/pending flow destroys null (unknown) semantics.** Checkboxes and hidden fields
   coerce to `false`; editing one field turns unknown booleans false and approval copies all columns.
7. **High — docs/UI attribution is factually wrong.** README/About say OpenStation is the foundation
   of station information; actual data comes from DB StaDa (and Bahn-Vorhersage operations). StaDa's
   required CC BY 4.0 attribution and Bahn-Vorhersage's ODbL attribution are missing from user-facing
   credits. UI field labels overclaim: `hasPublicFacilities` shown as "Toilets", staff/info 24/7
   shown as "Open 24/7"/access, missing `hasWiFi` coerced to `false`.
8. **Medium — dataset/matcher risks.** RS de has 8,593 stations (2,012 non-numeric, 1,645 inactive,
   8,178 with photo). Short-code collision guard is unsafe: 4 duplicate short codes (`ATM` pair 37 m,
   `DZ` 98 m, `WKY` 754 m apart; `BV` 569 km apart) and matching picks nearest within 1,500 m without
   ambiguity/inactive checks. Bahn-Vorhersage JSON has 17,432 rows / 16,596 unique EVAs (784 duplicate
   groups), covers 5,408/5,409 stations (only Duisburg-Bissingheim 8001599 absent); canonical ODbL
   distribution is Mobilithek Parquet (`stations.parquet`/`stops.parquet`), attribution Bahn-Vorhersage,
   DB, Trainline, DELFI. The importer has no transaction/stale policy and single-row dedup loses unions.
9. **Medium — tooling/validation gaps.** Crawler/matcher write relative output paths to cwd (not
   `tools/`), crawler omits trailing newline and silently keeps DB numbers on RS failure; validator
   does not catch schema constraints, 260 whitespace city values, unknown keys, legacy files, or SQL
   merge semantics; `check:sources` treats 401/403 as pass; audit exits 0 regardless of exceptions;
   `match-stations-de` legacy data mislabels countries and cannot run on the current schema.
10. **OpenStation live full-dataset inspection is still partial** (docs + official example + SIRI FM
    observed; full live NeTEx count/parsing not completed). OpenStation has no station centroid
    coordinates in the example (equipment geometry only). Breaking change effective 2027-04-01
    (`PrivateCode` → `privateCodes`, inline `Name` text removed).

## Findings by topic

### 1. OpenStation capabilities — `findings/openstation-capabilities.md`

- Docs: <https://github.com/dbinfrago/openstation-docs> (`README.md`, `NeTEx.md`, `CHANGELOG.md`,
  `examples/saarbruecken-hbf.netex.xml`); data/docs CC0 1.0, code Apache 2.0; production delivery via
  Mobilithek no-auth files (<https://bahnhof.de/daten/netex> ~19 MB gzip,
  <https://bahnhof.de/daten/siri-lite/fm.xml>), DB API Marketplace for filtered/exploratory use.
- Station identity: `StopPlace/keyList` `EVA` (join key), `RIL`, `DBINFRAGO_STATION_CATEGORY`,
  `DBINFRAGO_PRICE_CATEGORY`, `NORMALIZED_ID_URI`; `StopPlace/privateCodes/PrivateCode` with stada
  namespace holds the DB station number; `ParentSiteRef` holds the original DHID.
- Available: authoritative name/city/category/price, accessibility assessments (wheelchair, step-free,
  stair-free, lift/ramp/tactile/visual/audible etc. true/false/unknown), platforms/tracks
  (`Quay` railIslandPlatform/railPlatform/railPlatformSector with `PlateCode`), equipment
  (lifts/escalators/ramps/staircases/entrances/info/SanitaryEquipment), `AssistanceService`, SIRI FM
  lift status (`FacilityRef` = `LiftEquipment@id`, lifts only, ~1/min).
- Not available: Wi-Fi/limits, outlets, warm sleep, shops/lockers/parking, station opening hours/24h
  access, toilet night hours, reliable centroid coordinates.
- Recommended deterministic tool plan: `tools/audit-openstation.ts` (stream-parse cached XML, key by
  EVA, compare category/price/name/city/DS100/accessibility/toilet presence against StaDa, report
  mismatches; write only after review into separate source-tagged tables; never overwrite community
  fields).

### 2. Identifier and dataset audit — `findings/identifier-and-dataset-audit.md`

Live 2026-12-30 checks:

- RS `photoStationsByCountry/de`: 8,593 stations, 8,593 unique ids, 2,012 non-numeric (`Z…` 2,009,
  `DE…` 3), 1,645 inactive, 8,178 with primary photo; filtered counts `hasPhoto` 8,178,
  `isActive` 6,948, both 6,900. OpenAPI version `20260825.0800`.
- Repo audit reproduces: 5,368 valid, 0 resolvable-numeric, 13 resolvable-nonnumeric, 28 unresolved.
  All valid ids within 1,500 m (median 17 m, p95 76 m, max 1,004 m Hohenleipisch; only 7 >500 m).
  Two valid matches are RS-inactive (Puttgarden 5063, Vechta Stoppelmarkt 7901); one active match
  has no primary photo (Butzbach 1013).
- 41 remaining stored DB-number ids are all absent from RS and return 404 on `photoStationById`;
  13 Z matches are active, exact-title, 5–71 m, with 10 CC0 photos; 3 candidates (BER→Z1644 85 m,
  Frankfurt/Main Ginnheim→Z3449 8 m, Lübeck-Moisling→Z3084 87 m) each have CC0 photos and strong
  name-variant/proximity evidence.
- Threshold assessment: id 1,500 m is safe but generous; name 1,000 m safe (0 active-active same-title
  pairs <1 km); shortCode 1,500 m unsafe on 4 duplicate codes (`ATM` 37 m, `DZ` 98 m, `WKY` 754 m,
  `BV` 569 km apart) — need ambiguity/inactive/title preference checks.
- Bahn-Vorhersage: 17,432 rows / 16,596 unique EVAs (784 duplicate groups, 836 extra rows); 1,750
  null `ds100`; 937 RIS-inactive, 2,286 IRIS-inactive, 850 both; covers 5,408/5,409 stations (only
  Duisburg-Bissingheim 8001599 missing). Open-data page confirms ODbL + attribution; canonical
  distribution is Mobilithek Parquet (not downloaded; SPA/render timed out). `/api/stations.json` is
  undocumented there.
- Simulated importer: 17,432 → 16,596 unique → 5,408 imported; all chosen targets active/RIS+IRIS,
  ds100 present; 65 repo stations have duplicate BV rows and 4 lose union fields (transports/meta).
- Concrete risks: crawler silent fallback on RS failure/low count, no timeout, only main RIL100;
  `match-stations-de` first-occurrence dedup selects inactive/wrong aliases in 6 cases and labels all
  rows `de`; schema split remains needed for 13 Z ids + 3 candidates (13 entries with photos currently
  unaddressable).

### 3. Amenity sources and gaps — `findings/amenities-sources-and-gaps.md`

- Current coverage (5,409): `hasWifi` 147, `hasToilets` 641, `openingHours` 174, `isOpen24h` 11,
  `additionalInfo` all 5,409; zero values for warm sleep/outlets/night toilets/Wi-Fi limits;
  `priceCategory != category` at 266 stations. Category 1 (23 stations): all have toilets/hours/
  TravelCenter; Augsburg Hbf is the only cat-1 with `hasWifi=false`; Hannover Hbf has
  `00:00-23:59` (not flagged 24h); 3 category-2 hubs lack `openingHours`; 45 Hbf stations lack
  opening hours.
- Wi-Fi discrepancy explained: DB `db.info/service/wlan` says ~600 stations include WIFI@DB **or**
  partner offers (Telekom/Mobyklick/RMV_WLAN, often time-limited); StaDa vs `db.info` WLAN cards
  agreed 63/64 sampled pages (Bensheim conflict). StaDa 147 is a DB-managed subset/lower bound.
- Source assessment:
  - DB StaDa: base directory spine (CC BY 4.0); flags stale in places (examples: lockers at
    Augsburg/Achern/Berlin Alexanderplatz vs `db.info` absent; Hannover lockers present on page;
    travel centres Andernach/Achim/Abensberg/BER; toilets Berlin Alexanderplatz/Abensberg; Wi-Fi
    Bensheim).
  - OpenStation NeTEx (CC0): best deterministic open enrichment for toilets/access equipment; no
    Wi-Fi/lockers/outlets.
  - `db.info`/bahnhof.de station pages: best per-station validation reference (server-rendered,
    includes bf:id/evaNumbers, hours, WLAN/Schliessfaecher/Lounge cards), but `db.info/nutzungsbedingungen`
    §IV restricts use to viewing/using the site and requires prior written consent for other use,
    explicitly including automated extraction → manual/golden-sample only unless permission granted.
  - FaSta (CC BY 4.0): only elevator/escalator status, not toilets/Wi-Fi. Reisezentren API legacy
    404; DELFI ZHV 404; OSM sample had zero toilets/opening_hours/lockers on station elements and
    wrong WLAN at Augsburg (hints only, ODbL); Wikidata/Railway-Stations.org have no amenity fields.
- Deterministic next steps: offline amenity validation; OpenStation import for toilet/accessibility
  with provenance; capped golden `db.info` validation set; ODbL OSM hints never authoritative; keep
  warm sleep/outlets/night toilets community-only; relabel semantics.
- Manual queue: Bensheim WiFi, Augsburg/Hannover lockers, BER/Alexanderplatz/Andernach/etc. stale
  flags, partner WLAN presence, category-1/2 missing opening hours.

### 4. Schema and pipeline audit — `findings/schema-and-pipeline-audit.md`

Full 17-finding table with evidence, locations and acceptance criteria. Highlights beyond the
executive summary:

- Evidence E1/E2: fresh PGlite migrations fail; `openingHours` lengths max 180, 167 rows at 124
  chars; migration 0000 `varchar(100)` vs schema `text`; `db.mock` manually alters category/price.
- Evidence E3: upsert merge proof (human values wiped/replaced).
- Evidence E4: data profile (category distribution 23/84/275/643/980/2502/902; `city==name` 2,027;
  260 city values with leading/trailing whitespace; legacy `tools/stations.json` 14,996 rows with
  `de`, 8,551 null ids, nonnumeric `DE12775`, duplicate id 720702, non-German stops mislabeled).
- F5 tri-state edit/pending bug; F8/F9 attribution & semantic overclaims; F10 legacy matcher broken
  on current schema; F14 `db.mock`/trgm journal gaps; F15 0003 migration could erase real community
  night-toilet reports unless guarded; F16 audit/matcher robustness; F17 analytics whitespace.
- Evidence E5: OpenStation/StaDa attribution mismatch in README/About; `tools/enriched_stations.json`
  and `stations*.json|sql` legacy/unreferenced cleanup candidates.
- Schema field table and prioritized backlog P0–P3 in the finding file.

## Recommended deterministic next steps (prioritized)

| Priority | Change | Why / acceptance |
|---|---|---|
| P0 | Repair migrations + journal/snapshots + unified runner + mock using real migrations; add category/price columns and `opening_hours text`. | Fresh Postgres/PGlite can apply all migrations and seed all 5,409 stations; `drizzle-kit` no drift; mock/test parity. |
| P0 | Fix data ownership/merge policy in `station-sql.ts`/schema (provenance columns or COALESCE preserve community fields) and tri-state edit/pending handling. | Upsert/test preserves community values incl. has_toilets/toilet_notes/has_wifi/wifi_notes/is_open_24h/opening_hours/additional_info per chosen policy; editing one field leaves all others/null untouched. |
| P0 | Split identifiers: `db_station_number integer` + `railway_stations_id text`; backfill both spaces; update crawler JSON/SQL, schema/types, photo-cache (string + URL encoding), station plan links/UI labels. | All 5,409 rows carry both fields (or explicit null policy); 13 Z ids + 3 candidates can be stored; plan PDF uses DB number for DE only; photo/map use RS id string. |
| P1 | Harden `crawl-db.ts` (timeouts, fail-closed/low-count checks, all RIL100s, no silent fallback, canonical paths/newline, validate before replace, retain DB number) and matcher edge cases (inactive/duplicate/punctuation/title preference). | No stray root files; drift/validation tests pass; collision/inactive/ambiguous fixtures resolved safely. |
| P1 | Tighten validator + PGlite integration tests: schema constraints, unknown keys, trimmed city/name, int32, legacy deprecation, SQL execution/idempotency/merge behavior; audit `--check` exits non-zero; check:sources strict codes/redirects. | `bun run ci` catches migration/seed/merge/legacy failures; negative fixtures fail as described. |
| P1 | OpenStation read-only audit script (EVA-keyed) and later source-tagged import; golden `db.info` validation only with permission/terms; add FaSta only if realtime lift feature added. | Audit report matches official example fixture (EVA 8000323, category 2, 13 quays, 4 lifts, 2 sanitary); no overwrite of human fields; terms respected. |
| P2 | Operations import transaction/validation/stale policy/duplicate-EVA unions + ODbL/attribution docs; correct README/About credits (StaDa CC BY 4.0, Bahn-Vorhersage ODbL, RS photos; OpenStation future-only); semantic labels (`Info/staff 24/7`, public facilities vs toilets; preserve null WiFi). | Fixtures prove atomic idempotent import and stale reporting; docs/UI labels match semantics; attribution present. |
| P3 | Legacy cleanup/archival (`stations.json|sql`, `enriched_stations*.json`) or explicitly mark/repair; normalize city/country + CHECK constraints; clean insights topCities; `priceCategory` product decision. | Repo clearly marks legacy files; data trimmed with validator; no unreferenced 2 MB artifacts; schema CHECKs. |

## Open manual checks

See [`manual-todo.md`](manual-todo.md): non-numeric RS ids (13 Z matches + 3 candidates), 28
unresolved stations, db.info terms/zugangsdaten, stale StaDa flag conflicts (Bensheim, Augsburg,
Hannover, BER, Berlin Alexanderplatz, ...), category-1/2 missing opening hours, Mobilithek Parquet
metadata (SPA render blocked), and full live NeTEx dataset inspection.

## Pain points / retrospective

- **Runtime cancellation:** the first subagent run was killed when the agent runtime exited; all four
  batches had to be resumed (3 completed; the OpenStation session returned a provider NUL-character
  error after writing its file — the file is complete but notes full live NeTEx inspection is
  partial).
- **Ledger schema drift:** subagents used nonstandard kinds/statuses (`finding`, `dataset_check`,
  `ok`, `confirmed`, `conflict`, `restricted`, `maintenance`); merged ledger normalized them to the
  deep-research schema (`note`/`source_check`/`negative`/`lead`, allowed statuses) in
  `docs/research/ledger.jsonl` (66 unique events). Raw subagent events remain in each finding file.
- **Blockers:** DB API Marketplace in maintenance (503) and no credentials → live StaDa cannot be
  re-fetched; `db.info` terms forbid automated extraction → no bulk crawl; Mobilithek offer pages
  are JS shells and `research render` timed out; production DB state unknown; OpenStation live NeTEx
  full parse unfinished.
- **What worked well:** live HTTP/spec checks, Wayback/index corroboration, PGlite proof tests for
  migrations/upserts, bounded per-batch files with early writes (OpenStation file survived the
  cancelled session), and canonical ledger/synthesis.
- **Next time:** give subagents the exact ledger kind/status enums (schema file), cap per-batch
  tasks to one live proof (e.g. OpenStation full parse as its own batch), and verify the time-critical
  `research render` step with an alternate route before promising metadata extraction.

## Evidence and access trail

- `docs/research/ledger.jsonl` — 66 normalized events (source checks, negatives, leads, notes).
- Full batch findings, exact commands, tables and raw ledger blocks:
  `findings/openstation-capabilities.md`, `findings/identifier-and-dataset-audit.md`,
  `findings/amenities-sources-and-gaps.md`, `findings/schema-and-pipeline-audit.md`.
- Primary source URLs and checked statuses are embedded per finding; key repeated source checks:
  RS API/OpenAPI/de list open; Bahn-Vorhersage open (ODbL); OpenStation docs/Mobilithek files open;
  DB API Marketplace products 503 maintenance; `db.info/nutzungsbedingungen` restricted; old DB
  Open Data dataset URL dead; `db.info/X-<eva>` dead.
