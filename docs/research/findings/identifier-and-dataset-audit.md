# Identifier and dataset audit

As of **2026-12-30 (UTC)**. Scope: live re-verification of Railway-Stations.org (RS) and
Bahn-Vorhersage (BV) station datasets against `tools/stations-latest.json`; matcher edge cases;
dataset provenance/terms; `tools/crawl-db.ts` reconciliation, `tools/match-stations-de.ts` and
`tools/import-bahnvorhersage-operations.ts` behavior. No app source or other repository files
were modified; all scratch analysis ran under `/tmp/opencode/station-audit`. The checked-out
data at commit `b1feda5` passes `bun --smol tools/validate-station-data.ts` (5,409 stations,
0 errors, 0 warnings).

## 1. Live checks performed (commands, URLs, dates)

Fetched 2026-12-30 between **02:04:03Z and 02:13:14Z UTC**:

```sh
# Live datasets
curl -sS -D rs.headers -o rs-de.json \
  -H 'Accept: application/json' https://api.railway-stations.org/photoStationsByCountry/de
curl -sS -D bv.headers -o bv-stations.json \
  -H 'Accept: application/json' https://bahnvorhersage.de/api/stations.json

# Reproducible repo audit + validation
bun --smol tools/audit-station-identifiers.ts --json > audit-output.json
bun --smol tools/validate-station-data.ts

# RS OpenAPI + filtered list variants (documented query params)
curl -sS -o openapi.yaml https://api.railway-stations.org/openapi.yaml
curl -sS -H 'Accept: application/json' 'https://api.railway-stations.org/photoStationsByCountry/de?hasPhoto=true'
curl -sS -H 'Accept: application/json' 'https://api.railway-stations.org/photoStationsByCountry/de?isActive=true'
curl -sS -H 'Accept: application/json' 'https://api.railway-stations.org/photoStationsByCountry/de?hasPhoto=true&isActive=true'

# Per-station detail checks (13 Z matches + 3 candidates + all 41 exception current ids)
curl -sS -H 'Accept: application/json' https://api.railway-stations.org/photoStationById/de/Z943
# ... repeated for Z189,Z3086,Z4090,Z697,Z3495,Z3085,Z722,Z2948,Z3220,Z2518,Z900,Z4008,
#     Z1644,Z3449,Z3084,1013 and for every currentId in the 41 exceptions

# Bahn-Vorhersage provenance/terms pages
curl -sS -L --max-time 40 -o open-data https://bahnvorhersage.de/open-data
curl -sS -L --max-time 40 -o stops https://bahnvorhersage.de/open-data/stops
curl -sS -L --max-time 40 -o offer.html https://mobilithek.info/offers/940263406913355776
curl -sS 'https://bahnvorhersage.de/open-data/stops/_payload.json'
~/research-notes/bin/research render 'https://mobilithek.info/offers/940263406913355776' \
  --wait-ms 4000 --timeout 45000
```

Access results:

- RS list, OpenAPI, 3 filtered list variants, 16 detail requests for Z/candidates and 41 detail
  requests for current exception ids all completed (statuses below).
- BV JSON, `/open-data`, `/open-data/stops`, `_payload.json` returned HTTP 200.
- Mobilithek offer returned HTTP 200 but only a **1,102-byte SPA HTML shell**; `research render`
  **timed out after 45 s**. Probes for `/api/offers/...`-style paths returned the same HTML shell.
  The Parquet files were **not downloaded**, so Parquet schema/counts are unverified.
- No live StaDa crawl was run (no `DB_CLIENT_ID`/`DB_API_KEY`); no production database was touched.

## 2. Railway-Stations.org live dataset verification

### 2.1 Counts, ids, duplicates, active/photo state

Live `photoStationsByCountry/de` (HTTP 200, 2,277,124 bytes, 2026-12-30T02:04:03Z):

| Property | Live value |
|---|---:|
| Stations | **8,593** |
| Unique station ids | **8,593** (0 duplicate ids) |
| Non-numeric ids | **2,012** = 2,009 `Z…` + 3 `DE…` (`DE12775` Einbeck Mitte, `DE20763` Wangerooge Westanleger, `DE20764` Wangerooge Westen) |
| Stations with `shortCode` | **6,589** |
| Stations without `shortCode` | **2,004** (of the 2,012 non-numeric ids, only 8 have a shortCode) |
| Duplicate `shortCode` values | **4 codes, 2 stations each**: `ATM`, `BV`, `DZ`, `WKY` |
| ShortCodes with leading/trailing/internal whitespace | **17** (e.g. `'MKO H'`, `'TU  F'`; 4 contain double spaces) |
| `inactive: true` | **1,645** (1,278 with primary photo, 367 without) |
| `inactive: false` | **6,948** (48 without primary photo) |
| Stations with primary photo in list endpoint | **8,178** (415 without) |
| Primary photo licences | `CC0_10` 7,778; `CC_BY_SA_40` 381; `CC_BY_NC_SA_30_DE` 17; `CC_BY_30` 2 |

OpenAPI (`openapi.yaml`, HTTP 200): version `20260825.0800` (same as documented), MIT code
licence; station schema fields remain `country,id,title,lat,lon,shortCode,inactive,photos`.
`photoStationsByCountry` returns only the **primary** photo per station; `photoStationById`
returns all photos (confirmed on `Z943`, `Z3220`, `1013`; detail responses HTTP 200).
Filter behavior verified live: `?hasPhoto=true` → **8,178**; `?isActive=true` → **6,948**;
`?hasPhoto=true&isActive=true` → **6,900**. Our tools use the unfiltered list.

Duplicate shortCode collision detail (the reason "nearest within 1,500 m" is ambiguous for
shortCode matching):

| shortCode | Stations (id / title / inactive) | Distance apart |
|---|---|---:|
| `ATM` | `6230` Tornesch / active; `8005887` Tornesch (NEG) / active | **37 m** |
| `DZ` | `7032` Zittau / active; `8006113` Zittau Schmalspurbahn / active | **98 m** |
| `WKY` | `8012142` Kyritz Am Bürgerpark / active; `8043008` Kyritz / active | **754 m** |
| `BV` | `6411` Vetschau / Wětošow / active; `8013188` Vetschau / active | **569,135 m** |

Other title/normalisation findings: 9 pairs of RS stations share the same normalised exact title
within 1 km; all 9 involve at least one **inactive** (usually `Z…`) entry (e.g. numeric `3918`
Malsfeld + inactive `Z2877` 90 m apart; `4812` Graal-Müritz + inactive `Z3462` 407 m apart;
`Z2515` + `Z4460` Groß Daberkow both inactive). Among **active** RS stations, there are **0**
same-title pairs within 1 km and only 1 pair within 3 km (`3839` and `Z817`
Ludwigshafen-Oggersheim, 1,372 m apart). `Z817` is active and same-named as numeric `3839`.
The live 3,225 RS stations not matched by our valid ids include 1,643 inactive and 1,582 active
(414 without primary photo; 1,221 with a shortCode); nothing in the live list indicates a new
schema/field change relative to the documented 8,593.

### 2.2 Audit against `tools/stations-latest.json`

`bun --smol tools/audit-station-identifiers.ts --json` at 2026-12-30T02:04:25.657Z reproduced
the documented result exactly:

| Status | Count |
|---|---:|
| `valid` (id exists in RS and distance ≤1,500 m) | **5,368** |
| `resolvable-numeric` | **0** |
| `resolvable-nonnumeric` | **13** |
| `unresolved` | **28** |
| Total checked | **5,409** |

`stations-latest.json`: 5,409 records, 5,409 unique EVAs, 5,409 unique `stationIdGER`, 0 null
ids. All 5,368 valid matches are within 1,500 m; 5,367 are within 1,000 m. Distance
distribution (rounded meters): ≤100 m **5,228**; 101–250 m **118**; 251–500 m **15**;
501–750 m **2**; 751–1,000 m **4**; 1,001–1,500 m **1**. Median **17 m**, p95 **76 m**,
p99 **154 m**, maximum **1,004 m** (EVA 8011894 Hohenleipisch, id 2849). Only 7 valid id
matches exceed 500 m; the five largest are Hohenleipisch 1,004 m, Harburg (Schwab) 908 m
(2555), Sagehorn 906 m (5470), Friedrichsfeld (Niederrhein) 847 m (1943) and Sinzing
(b Regensburg) 796 m (5872). All 5,368 stored ids exist in RS; all 41 exception stored ids are
absent from the RS list.

Valid id matches are not always title-identical: 5,055/5,368 share the exact normalised title,
313 differ in spelling/qualifiers while sharing the numeric id and location (e.g. Heimersheim /
Lohrsdorf vs RS `Heimersheim` 719 m; Hohenecken vs `Kaiserslautern-Hohenecken` 403 m; Berlin
S-Bahn names vs RS dropped-city names; Hoyerswerda-Neustadt vs bilingual RS name). This is
expected since RS numeric ids commonly equal the DB station number, but name equality cannot be
assumed for id matches.

Two valid id matches point to **inactive** RS entries (both still have 1 primary photo):
EVA 8004903 Puttgarden → id 5063; EVA 8087020 Vechta Stoppelmarkt → id 7901. One valid id
match points to an active RS entry with **no primary photo**: EVA 8001312 Butzbach → id 1013
(`photoStationById/de/1013` returns 200 with `photos: []`).

### 2.3 Threshold assessment (1,500 m id/shortCode, 1,000 m name)

- **1,500 m id guard is justified but generous.** The id match is already an exact numeric
  database-number ↔ RS-id match, so the distance is only a sanity guard against id reuse/bad
  coordinates. Live max is 1,004 m; 5,228/5,368 are ≤100 m and only 1 exceeds 1,000 m. Keeping
  1,500 m preserves the current valid Hohenleipisch match and tolerates coordinate noise;
  however, id matches >500 m (7 stations) deserve a warning/review line in audit output.
- **1,000 m exact-name guard is justified and conservative.** No active-active same-title RS
  pair exists within 1 km; the single active duplicate pair is 1,372 m apart and therefore
  outside the threshold. Keeping 1,000 m prevents matching that duplicate and all 13 Z matches
  (5–71 m) and 3 candidates (8–87 m) are far inside. The guard would allow an inactive `Z…`
  duplicate to win over an active numeric entry if it is closer; `nearestStation` does not
  filter or deprioritise `inactive`.
- **1,500 m shortCode guard is not safe on its own.** With collisions 37 m, 98 m and 754 m
  apart (`ATM`, `DZ`, `WKY`), any coordinate jitter or missing id can choose the wrong station
  of the pair. Collision-free shortCodes are fine, but the matcher should detect multiple
  candidates within threshold and require title corroboration or report ambiguity instead of
  silently picking nearest.
- **Normalisation limits:** `normalizeStationName` strips diacritics via NFKD, so
  `Ronshausen` and `Rönshausen` normalise identically; `normalizeShortCode` trims/uppercases
  but does not collapse internal whitespace (17 RS shortCodes have internal/trailing spaces;
  4 have double spaces; BV has 121 `ds100` values with double spaces). Live pairs checked so far
  preserve matching spacing (e.g. RS `TU  F` and BV `TU  F`), so this is an edge risk rather
  than a current data break.

## 3. Remaining exceptions: 13 Z matches, 28 unresolved, 3 candidates

All 41 current stored ids (DB station numbers) return **HTTP 404** from
`/photoStationById/de/{currentId}` (41/41 verified, 2026-12-30T02:13Z). For the 13 Z matches
and 3 candidates, RS has a valid active station (detail endpoint 200, photo available for 13 of
them) that the app cannot address while `station_id_ger` is an integer.

### 3.1 13 exceptions resolvable to non-numeric RS ids

All 13 have exact normalised title equality with the RS title, are the only RS station with
that title, are active, and have an empty RS `shortCode` (no DS100 corroboration from RS).
That makes exact-title + proximity (5–71 m) the identity evidence; all are ≤1 km inside the name
threshold. Ten have one primary CC0 photo; three (`Z3220`, `Z2518`, `Z4008`) have no photos.
All four fields (identity, coordinates, title, photo metadata) support the match; none can be
stored without a text-id schema migration.

| EVA | Station | Stored id | DS100 | RS id | RS title | Dist (m) | RS active | Primary photos | License |
|---|---|---:|---|---|---|---:|---|---:|---|
| 8003664 | Leutershausen-Wiedersbach | 3686 | NLWI | Z943 | Leutershausen-Wiedersbach | 18 | active | 1 | CC0_10 |
| 8003693 | Lindau-Reutin | 3729 | MLIR | Z189 | Lindau-Reutin | 71 | active | 1 | CC0_10 |
| 8002562 | Ottensen | 4931 | AAS O | Z3086 | Ottensen | 26 | active | 1 | CC0_10 |
| 8005906 | Trier West | 6266 | STRW | Z4090 | Trier West | 43 | active | 1 | CC0_10 |
| 8006207 | Warendorf-Einen-Müssingen | 8249 | EWEM | Z697 | Warendorf-Einen-Müssingen | 5 | active | 1 | CC0_10 |
| 8005904 | Trier Hafenstraße | 8299 | SEGH | Z3495 | Trier Hafenstraße | 44 | active | 1 | CC0_10 |
| 8003962 | Melsungen-Schwarzenberg | 8322 | FMSB | Z3085 | Melsungen-Schwarzenberg | 21 | active | 1 | CC0_10 |
| 8003074 | Ingolstadt Audi | 8325 | MIA | Z722 | Ingolstadt Audi | 49 | active | 1 | CC0_10 |
| 8003983 | Merklingen - Schwäbische Alb | 8350 | TMKL | Z2948 | Merklingen - Schwäbische Alb | 19 | active | 1 | CC0_10 |
| 8002795 | Herten (Westf) | 8363 | EHRM | Z3220 | Herten (Westf) | 6 | active | 0 | — |
| 8012818 | Rövershagen Karls Erlebnisdorf (Purkshof) | 8375 | WRVE | Z2518 | Rövershagen Karls Erlebnisdorf (Purkshof) | 17 | active | 0 | — |
| 8001944 | Eutingen Nord | 8388 | TETN | Z900 | Eutingen Nord | 34 | active | 1 | CC0_10 |
| 8005100 | Rimbach Schulzentrum | 8458 | RRSZ | Z4008 | Rimbach Schulzentrum | 15 | active | 0 | — |

`photoStationById/de/{Zid}` returned 200 for all 13; detail key set is the same station object
(confirmed full photo array behavior on `Z943`: photo 11417, Pieter, CC0_10, `/de/Z943.jpg`).
Current stored-id URL 404s mean 10 of these 13 stations have an available RS photo the app
cannot currently retrieve.

### 3.2 3 manual candidates (non-numeric, name variant, very close)

Each is active with one CC0_10 photo; all are within 87 m. The title differs only by a qualifier
or prefix, and no other RS station is comparably close (next nearest is ~1.9–4.0 km). They are
strong candidates for manual approval, **not** deterministic exact-title matches. Photo
metadata comes from the live list/detail response.

| EVA | StaDa name | Stored id | DS100 | StaDa coords | RS id | RS title | RS coords | Dist m | Photo (id, photographer, license, path) |
|---|---|---:|---|---|---|---|---|---:|---|
| 8011201 | Flughafen BER | 8192 | BFBI | 52.3648038, 13.5119498 | Z1644 | Flughafen BER Terminal 1-2 | 52.36460, 13.51074 | 85 | 10476, ingoebel, CC0_10, /de/Z1644.jpg |
| 8002037 | Frankfurt (Main) Ginnheim | 8320 | FFGI | 50.1429986, 8.6431396 | Z3449 | Frankfurt-Ginnheim | 50.14299, 8.64325 | 8 | 24054, @_Hemmschuh, CC0_10, /de/Z3449_1.jpg |
| 8003775 | Lübeck-Moisling | 8378 | ALMO | 53.8368, 10.6295 | Z3084 | Moisling | 53.83648, 10.62829 | 87 | 22991, @liegeradblog, CC0_10, /de/Z3084_1.jpg |

Corroborating identity evidence from BV: `8011201` has active BV name `Flughafen BER` (DS100
`BFBI`) plus an inactive alias `Flughafen BER - Terminal 1-2`; `8002037` BV name is
`Frankfurt-Ginnheim` (exact RS title); `8003775` BV name is `Lübeck-Moisling`. None has an RS
shortCode; evidence is title variant + 8–87 m proximity + photo.

### 3.3 28 unresolved stations (no RS match by id, shortCode, or exact normalised title + ≤1 km)

All 28 have their stored id absent from RS and return 404 on detail lookup. None matches an RS
shortCode or exact normalised title. The nearest RS station is shown to make clear why no
deterministic match exists; several are within 1 km of a **differently named** RS station
(Dornstetten-Aach 879 m from Dornstetten, Stettfeld-Weiher 717 m from Stettfeld(Baden),
Marienau 806 m from Voldagsen, Schopfheim-Schlattholz 992 m from Fahrnau, Straubing Hafen
952 m from Sand) but all have different titles/DS100s, so they are not merged. The three
candidate rows (BER, Frankfurt-Ginnheim, Lübeck-Moisling) are the only near-name variants.

| EVA | Station | Stored id | DS100 | Nearest RS (dist m / id / title / shortCode / active / photos) |
|---|---|---:|---|---|
| 8001940 | Trier-Euren | 1733 | STEU | 1688 m / Z4090 / Trier West / — / active / 1 |
| 8001966 | Feldolling | 5827 | MFOL | 2015 m / 6712 / Westerham / MWM / active / 1 |
| 8006580 | Würzburg-Heidingsfeld Ost | 6947 | NWHO | 3084 m / 6946 / Würzburg Süd / NWS / active / 1 |
| 8003892 | Forchheim Nord | 6996 | NFON | 1763 m / 1830 / Forchheim (Oberfr) / NFO / active / 1 |
| 8006650 | Trier-Zewen | 7012 | STRZ | 1551 m / 3119 / Karthaus / SKU / active / 1 |
| 8001510 | Dornstetten-Aach | 7433 | TDSA | 879 m / 1280 / Dornstetten / TDS / active / 1 |
| 8003297 | Kierspe | 7789 | EKIE | 2720 m / 4032 / Meinerzhagen / EMZH / active / 1 |
| 8002535 | Halver-Oberbrügge | 7790 | EOBG | 1800 m / 915 / Brügge (Westf) / EBRU / active / 1 |
| 8011201 | Flughafen BER | 8192 | BFBI | 85 m / Z1644 / Flughafen BER Terminal 1-2 / — / active / 1 |
| 8006682 | Zweibrücken-Rosengarten | 8211 | SZWR | 1670 m / 7066 / Zweibrücken Hbf / SZW / active / 1 |
| 8011605 | Bernburg-Roschwitz | 8233 | LBGR | 1089 m / 574 / Bernburg-Friedenshall / LBGF / active / 1 |
| 8013045 | Stendal Hochschule | 8238 | LSFH | 1298 m / 6013 / Stendal-Stadtsee / LSS / active / 1 |
| 8005169 | Rosenheim Aicherpark | 8256 | MRAI | 1889 m / 3312 / Kolbermoor / MKMR / active / 1 |
| 8005493 | Schwetzingen-Hirschacker | 8260 | RHKR | 2431 m / 3934 / Mannheim-Rheinau / RMA / active / 1 |
| 8005492 | Schwetzingen-Nordstadt | 8261 | RSZD | 1192 m / 5766 / Schwetzingen / RSZ / active / 1 |
| 8005933 | Stettfeld-Weiher | 8262 | RSFW | 717 m / 8042103 / Stettfeld(Baden) / RSF / active / 1 |
| 8006283 | Weinheim-Sulzbach | 8290 | RWEZ | 1797 m / 2684 / Hemsbach / RHCH / active / 1 |
| 8002564 | Hamm-Westtünnen | 8301 | EHMW | 3567 m / Z360 / Hamm Süd / — / inactive / 1 |
| 8004752 | Trier-Pallien | 8307 | STRP | 1500 m / Z4090 / Trier West / — / active / 1 |
| 8005426 | Schopfheim-Schlattholz | 8311 | RSCS | 992 m / 1749 / Fahrnau / RFN / active / 1 |
| 8002037 | Frankfurt (Main) Ginnheim | 8320 | FFGI | 8 m / Z3449 / Frankfurt-Ginnheim / — / active / 1 |
| 8001776 | Emmerich-Elten | 8326 | EEME | 8336 m / 1585 / Emmerich / EEM / active / 1 |
| 8001333 | Coburg-Beiersdorf | 8337 | NCBD | 1708 m / 1060 / Coburg-Neuses / NCNS / active / 1 |
| 8006744 | Straubing Hafen | 8338 | NSH | 952 m / 5491 / Sand (Niederbay) / NSND / active / 1 |
| 8003105 | Jaderberg | 8353 | HJAH | 6437 m / 6393 / Varel (Oldb) / HVA / active / 1 |
| 8017239 | Schwerin Industriepark | 8372 | WSIP | 2270 m / 6961 / Schwerin-Wüstmark / WWST / active / 1 |
| 8003775 | Lübeck-Moisling | 8378 | ALMO | 87 m / Z3084 / Moisling / — / active / 1 |
| 8006104 | Marienau (Coppenbrügge) | 8494 | HVOLM | 806 m / 6444 / Voldagsen / HVOL / active / 1 |

BV supplies DS100 for all 41 exceptions; for example `8006104` has active BV `Marienau`
(DS100 `HVOLM`) and inactive alias `Voldagsen`; `8003664` etc. are active RIS/IRIS. BV also has
all 41 exceptions except none are absent (their EVAs are present in BV); BV does not supply RS
ids, so it cannot resolve the missing RS match.

## 4. Matcher, crawler and `match-stations-de.ts` edge cases

### 4.1 Shared matcher (`tools/lib/railway-stations.ts`)

Verified live behavior by replicating the exact algorithm over the live JSON files:

- On current `stations-latest.json`: method distribution is **id 5,368, name 13, unresolved 28**
  (matches audit). Pre-correction simulation of the 14 old numeric ids documented in
  `STATION_IDENTIFIERS.md` resolves all 14 via `shortCode` to the current corrected ids
  (distances 0–719 m; max Heimersheim EVA 8002711 → 2660 at 719 m; Hohenecken 403 m; all 14
  titles/ids match the documented corrections). Current live data has **no** non-id mismatched
  titles among matches.
- **Duplicate shortCode ambiguity:** `byShortCode` stores arrays, then `nearestStation` silently
  returns the nearest within 1,500 m. Live collisions `ATM` (37 m), `DZ` (98 m), `WKY` (754 m)
  mean two distinct stations can both qualify; there is no ambiguity result or title preference.
  Current data happens to match `Tornesch` (EVA 8005887), `Zittau` (EVA 8010393) and `Vetschau`
  (EVA 8013188) by exact numeric id, not by shortCode; BV also has `Kyritz` EVA 8012142 with
  `WKY`, which is not in our 5,409 rows. If an id lookup ever fails/changes for those, nearest
  choice is a coin flip on coordinates (`Tornesch` pair differs by 37 m).
- **ShortCode ignores title and `inactive`:** a single shortCode match is accepted even when
  the RS title is completely different, and `nearestStation` can return an inactive `Z…`
  duplicate via name fallback. Live match-stations-de simulation found 45 matched BV rows
  pointing at inactive RS entries; all 9 same-title pairs within 1 km involve an inactive entry.
- **ID present but distant falls through:** if `dbStationNumber` exists in `byId` but coordinate
  distance >1,500 m, the function continues to shortCode/name fallback and can return a
  different id instead of flagging a coordinate/id anomaly. No live station currently hits this
  (all 5,368 stored ids within 1,004 m; all 41 exceptions' stored ids are absent, not distant).
- **Silent index overwrite:** `buildRailwayStationIndex` sets `byId.set(id, ...)` without
  duplicate detection. Live RS has 0 duplicate ids, but a future duplicate would silently drop a
  station. `byTitle` / `byShortCode` do not detect index collisions.
- **Name normalisation:** NFKD strips umlauts (`Ronshausen`/`Rönshausen` collide after
  diacritic removal), and whitespace is collapsed but punctuation/hyphen forms are not matched
  beyond exact equality. That is conservative (no fuzzy false positives) but causes false
  negatives for legitimate title punctuation variants unless DS100 resolves them.
- **Non-numeric ids:** `numericRailwayStationId` accepts only `/^\d+$/` and ≤2,147,483,647.
  Live RS has 2,012 non-numeric ids; all 13/3 known Z matches are intentionally rejected for
  integer storage. The matcher itself can return them; only storage is constrained.

### 4.2 `tools/crawl-db.ts` reconciliation review

- Flow: fetch StaDa → fetch RS list → index → `matchRailwayStation` with `dbStationNumber`,
  `pickMainRil100` and coordinates → if match numeric, overwrite `stationIdGER`; if non-numeric
  and method isn't `id`, log warning and keep DB number. Simulation of the same matcher with live
  BV DS100 resolves the 14 old ids to the corrected ids (section 4.1), and BV's DS100 values for
  all 14 match the documented table (e.g. BHWN, BNY, NERS, KHEH); the crawler itself passes
  StaDa `ril100Identifiers`, which are not stored in `stations-latest.json` and could not be
  independently fetched without StaDa credentials. Keep that caveat: StaDa RIL100 vs BV DS100
  equivalence for the 14 was not re-verified live here, and keeps all 13 Z / 28 unresolved as
  DB numbers.
- **RS unavailable silently degrades ids:** `fetchRailwayStationIndex()` catches any error and
  returns `null`; `convertToStation` then keeps every DB station number without failing the
  crawl. A non-200, timeout, malformed JSON, empty `stations` array or empty index would all
  write a fresh `stations-latest.json` with the old unreconciled ids (including regressing the
  14 corrected ids), and only one warning is printed. There is no fetch timeout, no minimum
  index size/sanity check, and no post-conversion uniqueness check for `stationIdGER` (duplicate
  mappings would only be caught later by offline validation).
- **Unresolved stations are not logged:** null match has no warning/log; 28 currently unresolved
  stations pass silently. Non-numeric match warning is logged only when `method !== 'id'`
  (reasonable, since id path is numeric).
- **Main RIL only:** `pickMainRil100` takes the main identifier or first fallback; stations with
  multiple `ril100Identifiers` are not tried across all codes. Crawl uses only StaDa RIL100;
  `audit-station-identifiers.ts` uses BV `ds100`, so if the two sources differ or BV has a code
  StaDa lacks, crawl and audit can disagree. (Live BV supplies DS100 for all 5,408 BV-covered
  stations, including all 41 exceptions.)
- **Inactive/photo state unused:** the crawler does not distinguish active/inactive RS entries
  or no-photo entries; 2 current valid id matches point to inactive RS rows.
- **Wrong-photo-id risk:** live data currently has no wrong assignment, but fallback shortCode
  matching against colliding `ATM`/`DZ`/`WKY`/`BV` values (37–754 m apart for three of them) or
  name fallback picking an inactive duplicate could assign another station's photo id on a
  future crawl. A numeric `stationIdGER` collision between two StaDa stations would also break
  the integer/unique invariant if not checked.

### 4.3 `tools/match-stations-de.ts` live algorithm test

Simulated the exact shared matcher and `matchStations`/`generateSQLInserts` logic against live
BV + RS data in `/tmp/opencode/station-audit` (did not run the script in the repo because it
writes `stations.json`/`stations.sql`):

| Metric | Live simulation |
|---|---:|
| BV raw rows | **17,432** |
| BV unique EVAs after first-occurrence dedup | **16,596** |
| Raw rows matched (before dedup) | **6,758** (38.77%) |
| Unique output rows matched | **6,661** (40.14% of 16,596) |
| Unique matched by `shortCode` / `name` | **6,441** / **220** |
| Matched unique with non-numeric RS id (skipped by SQL) | **76** |
| Matched numeric unique / duplicate numeric RS ids | **6,585** / 85 ids with 93 extra rows |
| Approx. final unique SQL rows (numeric, EVA+id unique) | **6,492** |
| Unique output rows with empty `available_transports` | 206 |
| Matched unique with no rail/CITY_TRAIN transport type | **42** (BUS/TRAM/SHUTTLE only, e.g. Teltow Stadt, Kleinblittersdorf, Pommelsbrunn) |
| Matched rows pointing to inactive RS | **45** |
| Matched rows with BV `ds100` ≠ RS `shortCode` | **117** (name fallback caught them; includes DS100 variants like Berlin Südkreuz `BPAF` vs `BSKR`) |
| Matched rows outside DE approximate bbox | **0** (no current cross-border false positive) |
| Non-80-prefix unique output rows labeled `country: 'de'` | **8,999** of 16,596 (foreign + German local/bus/tram stops) |

Checked-in `tools/stations.json` is an older snapshot: **14,996 rows**, all `country: "de"`,
**6,445** with an id, 7,440 non-80-prefix EVAs and 22 matched non-80 EVAs. Live vs old id
differences: 221 newly matched ids, 3 changed ids (`8005887` 8005887→6230 Tornesch; `8010393`
8006113→7032 Zittau; `8013188` 8013188→6411 Vetschau — collision resolution via shared
matcher), 5 dropped ids (e.g. `8007803`, `8012341`, `8007766`), and 221 new matches. The docs'
"6445/14996 matched" figure is the older snapshot; live is 6,661/16,596.

Edge-case bugs in `match-stations-de.ts` (deterministic, not currently visible as wrong ids for
our 5,409 rows but real risks):

1. **Dedup happens after matching and keeps first occurrence by EVA** (not active-first).
   Live BV has 784 duplicate-EVA groups/836 extra rows. 167 unique EVAs have a first record with
   both RIS and IRIS inactive; 6 still matched an RS id. Six duplicate EVAs have a different
   match id for the first row vs an active row: e.g. EVA `421211` first foreign bus
   `BE West Betuwe, Dreeweg` unmatched vs active `Ettlingen West` → 1725; EVA `638363` first
   `Unterhaching` → 6350 vs active `Bahnhof, Unterhaching` unmatched; EVA `202472` Gernsheim
   first → 2097 vs active unmatched; EVA `370830` Ottobrunn, `625796` Starnberg, `561418`
   Asperg similarly. So duplicate-EVA rows can be distinct stops/aliases, not reliable aliases,
   and first-wins can lose a valid match or select an inactive row.
2. **No country/transport filter before matching:** all 17,432 BV stops (including foreign
   stops — EVA 8503402 Eglisau CH, 8800367 Ede NL, 8701470 Laval FR, 8100394 Wien AT — and
   German bus/tram stops) are matched against the German RS list and every output row is
   hard-coded `country: 'de'`. Currently 0 matched rows fall outside the DE bounding box, but
   42 matched non-rail stops were assigned RS station ids and 8,999 non-80-prefix rows are
   labelled `de`; this is a latent false-positive/data-quality bug.
3. **ShortCode collisions/inactive** shared with the matcher (section 4.1); 45 matched rows
   point to inactive RS entries.
4. **No HTTP status check/timeout** in `fetchStations()` (`bahnResponse.json()` / railway
   response parsed without `ok` check); API error pages become JSON parse failures or empty
   data. `extractCityFromName` is heuristic and can mislabel cities for unusual names.
5. **SQL output** filters nonnumeric ids (76 skipped) and dedups by EVA + RS id (93 duplicate
   rows dropped), matching its legacy integer schema; it never includes the 13 Z ids or other
   nonnumeric matches. The checked-in `stations.json` is not regenerated by this audit.

## 5. Bahn-Vorhersage provenance/terms and `station_operations` import

### 5.1 Official open-data provenance (live 2026-12-30T02:08Z)

`https://bahnvorhersage.de/open-data` (HTTP 200, 192,412-byte HTML) and
`https://bahnvorhersage.de/open-data/stops` (HTTP 200, 191,821-byte HTML) state (extracted text):

- "Haltestellen (ODbL)": archive of stop metadata including geocoordinates, name changes and
  decommissioned stops; "best effort; we cannot guarantee completeness or correctness".
- Collection order for stop data: DB RIS::Stations API; HAFAS via `db-vendo-client`;
  Travel-Status-DE-IRIS station lists; Trainline stations database; German DELFI ZHV
  (`https://zhv.wvigmbh.de/`); manual entries. "We expect the dataset to be incomplete and
  contain some erroneous data."
- Data is in **Mobilithek** offer `https://mobilithek.info/offers/940263406913355776`; two
  **Parquet** files: `stations.parquet` (the complete dataset) and `stops.parquet` (GTFS
  `stops.txt`-like file referenced by parsed train delay data).
- Licence: **Open Database License (ODbL)** (`https://opendatacommons.org/licenses/odbl/`);
  credits must be attributed to **Bahn-Vorhersage, Deutsche Bahn, Trainline and DELFI**.
- The public JSON endpoint `https://bahnvorhersage.de/api/stations.json` used by all repo tools
  is **not mentioned** on either open-data page. It is HTTP 200, `application/json`,
  3,821,792 bytes, `cache-control: max-age=604800` (7 days), top-level `stations` array of
  17,432 objects. Its schema is stable enough for current tools but is an undocumented app
  endpoint, not the advertised Parquet/Mobilithek distribution.

The Mobilithek offer URL returns HTTP 200 but is a JavaScript SPA shell (1,102 bytes, no offer
text); `research render` timed out and Parquet download/field verification is blocked. Therefore
we can confirm the official page's licence/attribution/canonical Parquet claims but **not** the
Parquet schema, row counts or file hash.

### 5.2 Live JSON shape/counts vs our 5,409 stations

Top-level keys: `stations` only. Every one of the 17,432 rows has:
`eva` int; `ds100` string or null; `lat`/`lon` finite float (all valid, no invalid values);
`name` string; `is_active_ris` bool; `is_active_iris` bool; `meta_evas` array; `available_transports`
array; `number_of_events` int or null. Observed null/format counts:

| Field | Live count |
|---|---:|
| Raw rows / unique EVAs | **17,432 / 16,596** |
| Duplicate-EVA groups / extra rows | **784 / 836** |
| `ds100` null | 1,750 (15,682 present) |
| `is_active_ris` false / true | 937 / 16,495 |
| `is_active_iris` false / true | 2,286 / 15,146 |
| Both inactive rows | 850 |
| Both inactive unique EVAs after bias-free grouping | 38 (16,558 unique EVAs have an active row) |
| `available_transports` empty rows | 2,264 |
| `number_of_events` null rows | 5,347 (12,085 non-null) |
| Unique EVAs with prefix `80` / non-80 | **7,597 / 8,999** |
| Rows outside approximate DE bbox (47.2–55.1 N, 5.8–15.1 E) | 2,697 (global bbox 41.38–59.33 N, -4.48–37.58 E) |
| Transport types (all rows) | REGIONAL_TRAIN 11,246; BUS 3,394; CITY_TRAIN 3,107; INTERCITY_TRAIN 1,121; SHUTTLE 910; INTER_REGIONAL_TRAIN 787; HIGH_SPEED_TRAIN 604; TRAM 503; FERRY 63; TAXI 42; SUBWAY 40 |

Non-German stops are present and not isolated by a country field: e.g. Eglisau CH
(EVA 8503402, `XSEG`), Ede NL (8800367, `XBED`), Laval FR (8701470, `XFLAL`), Wien AT (8100394,
`PAAAB`), alongside German non-DB bus stops such as Herrenberg Kreiskrankenhaus (556880).
Our 5,409 rows are all prefix `80`. Only **5,408/5,409** of our stations appear in BV:
**Duisburg-Bissingheim EVA 8001599** is absent (not in `meta_evas` either). Conversely BV has
11,188 unique EVAs not in our station table. No field/schema drift from curated docs was
observed; the live count 17,432 and documented fields match.

### 5.3 `tools/import-bahnvorhersage-operations.ts` behavior/coverage

Mirrored the importer exactly: filters integer `eva` (all 17,432 pass), builds operations rows,
deduplicates by EVA with rule "replace if no current row or new row active in RIS/IRIS", imports
only EVAs present in `stations` in 500-row upserts to `station_operations`.

| Metric | Live simulation |
|---|---:|
| `sourceRecords` | **17,432** |
| `uniqueEvaRecords` after dedup | **16,596** |
| `matchedDatabaseStations` / `imported` | **5,408** (only Duisburg-Bissingheim missing) |
| Target rows with `ds100` null | **0** (all 5,408 have a DS100) |
| Target rows with non-empty `meta_evas` | **2,281** |
| Target rows with non-empty `available_transports` | **5,362** (46 empty: Ehrang 8000370, Duisburg-Wedau 8001612, Eiswoog 8001732, Frankfurt-Sossenheim 8002054, Hamburg-Wandsbek 8002560, etc.) |
| Target chosen active flags | all **5,408 = (RIS true, IRIS true)** |
| Target `number_of_events` null | 10 |
| Target transport types | REGIONAL_TRAIN 4,726; CITY_TRAIN 1,679; INTERCITY_TRAIN 246; HIGH_SPEED_TRAIN 235; INTER_REGIONAL_TRAIN 87; BUS 22; TRAM 11; SHUTTLE 3; FERRY 2; TAXI 1 |
| `meta_evas` link to our stations | 1,694 of our EVAs appear in some BV `meta_evas`; importer ignores meta for coverage, no missing station is recoverable via meta |

Dedup/alias concerns:

- **65 of our 5,408 stations have duplicate BV rows** (68 extra rows). Differences across those
  rows: names 65, `is_active_ris`/`is_active_iris` 65, coordinates 13, `meta_evas` 1,
  `available_transports` 5; `ds100` 0. The importer picks a single "last active" row, so it
  loses the union of fields for **4 of our stations**: EVA 8002154 Fürth-Klinikum drops
  `BUS, SUBWAY` from inactive alias `Fürth-Unterfarrnbach`; EVA 8006035 Mülheim-Kärlich drops
  `BUS` from `Urmitz…` aliases; EVA 8006104 Marienau drops `BUS, TAXI` from inactive `Voldagsen`;
  EVA 8010387 Wünschendorf drops `meta_evas: [262085]` from active/inactive alias row.
  Globally 25 duplicate-EVA groups have conflicting `ds100`; last-active-wins is arbitrary in
  those cases and should be surfaced as a conflict, not silently chosen.
- **Alias/duplicate semantics:** 784 duplicate-EVA groups exist (836 extra rows), often
  name changes/aliases (e.g. `Ettlingen West` vs foreign bus stop sharing EVA 421211 in BV
  simulation). "Prefer an active record" is better than first-wins, but neither validates
  conflict; the importer does not store source license/attribution, only
  `source_name: 'Bahn-Vorhersage stations.json'` and `source_url` (no ODbL credit fields).
- **Canonical distribution recommendation:** docs already mention the Mobilithek/ODbL source,
  but the importer and docs should explicitly name the Mobilithek Parquet dataset as the
  **canonical distribution** and record the required attribution (Bahn-Vorhersage, Deutsche
  Bahn, Trainline, DELFI). Either ingest `stations.parquet` from Mobilithek (with schema
  validation and `stops.parquet` documented as GTFS-like companion) or keep `/api/stations.json`
  only as a convenience mirror with its undocumented status, 7-day cache and ODbL attribution
  called out. Filter to intended German rail scope / existing EVA join is currently masking
  non-German rows in the importer, but the source remains broader than `stations`.

## 6. Risks, gaps, and recommended deterministic changes (no edits made)

### 6.1 Risk summary

| Risk | Evidence | Severity |
|---|---|---|
| Current app photo lookups broken for all 41 exceptions | 41/41 stored ids return 404; 10 of 13 Z matches have CC0 photo; 3 candidates have CC0 photo | **High** (currently no photo for 13 station entries that have one) |
| Integer `station_id_ger` blocks non-numeric RS ids | 2,012 nonnumeric RS ids; 13 Z matches + 3 candidates unstoreable; schema migration not applied | **High** (known data gap) |
| ShortCode collision in fallback matching | `ATM` 37 m, `DZ` 98 m, `WKY` 754 m; no title/ambiguity check; inactive ignored | **High if id lookup fails** (wrong photo id possible) |
| Crawler silently uses DB numbers when RS fails | RS fetch catch returns null; no timeout/sanity check; only one warning; writes fresh data | **High operationally** (would regress 14 corrections and hide unresolved) |
| BV JSON endpoint is not canonical/attributed; importer dedup loses alias fields | open-data page names Mobilithek Parquet + ODbL credits; 65 duplicate EVAs among our stations, 4 lose meta/transport union | **Medium** (provenance/license + edge accuracy) |
| RS inactive/duplicate title entries | 1,645 inactive; 2 current id matches inactive; 9 same-title pairs within 1 km involve inactive | **Medium** |
| `match-stations-de` dedup/first-row + country mislabel | 6 duplicate EVAs change active match; 8,999 non-80 rows labeled DE; 42 non-rail matches | **Medium** (legacy script; regenerations risk wrong rows) |

### 6.2 Concrete deterministic next steps/tests

1. **`tools/lib/railway-stations.ts` tests/behavior** (no source edits here; recommended):
   - Add unit tests for duplicate `byId` detection, two candidates sharing a `shortCode` within
     1,500 m (expect ambiguity or exact-title-priority), single shortCode with mismatched title,
     inactive candidate preference/exclusion, ID in `byId` but >1,500 m (expect anomaly rather
     than silent fallback), tie distances, internal-whitespace shortCodes (`TU  F` vs `TU F`),
     diacritic collision (`Ronshausen`/`Rönshausen`), and nonnumeric ids.
   - Recommend matcher return structured ambiguity/conflict instead of a single match; prefer
     exact-title candidate among shortCode candidates; use active candidates first; expose
     configured thresholds once (avoid audit hardcoded 1,500 duplicate).
2. **`tools/crawl-db.ts`**:
   - Fail closed when RS cannot be fetched/parsed or returns fewer than an expected sanity
     count (e.g. >5,000 stations) or duplicate ids; use AbortController timeout.
   - Log every unresolved station and every matched-but-nonnumeric station with counts;
     retain but explicitly mark nonnumeric loss; check output `stationIdGER` uniqueness before
     writing; use all `ril100Identifiers` (not just main) and optionally BV DS100 fallback;
     consider reporting inactive matches.
   - Keep DB station number available separately from RS id in generated output for future schema
     split (`db_station_number` + `railway_stations_id` text); currently only integer id persists.
3. **`tools/audit-station-identifiers.ts`**:
   - Add timeout/HTTP ok/body validation; report inactive matches, no-photo matches, distances
     >500 m, shortCode collision/ambiguity, title mismatches for id matches, and candidates with
     variant titles; emit machine-readable summary for CI snapshot test (counts 5,368/13/28 and
     invariant that 41 stored ids are absent/404).
4. **`tools/match-stations-de.ts`**:
   - Dedupe BV rows **before** matching with deterministic active-first/conflict policy (or
     reject duplicate EVAs), prefer active RIS/IRIS records, filter to German/rail target or
     carry real country/transport metadata instead of hardcoding `country: 'de'`; add
     fetch status/timeout checks; skip/flag non-rail transport-only stops if expected output is
     rail stations.
5. **`tools/import-bahnvorhersage-operations.ts`**:
   - Document/cite Mobilithek `stations.parquet` + ODbL attribution as canonical; if keeping JSON,
     record license/attribution metadata in source fields and validate expected top-level shape;
     dedup with conflict report (ds100/coords/name differences), union `meta_evas` and
     `available_transports` where appropriate, or document single-row semantic explicitly;
     test coverage against all 5,409 stations (expected 5,408 current, Duisburg-Bissingheim
     absent) and duplicate-EVA fixtures.
6. **Schema/data follow-up (outside this audit's file scope)**:
   - Migrate to separate `db_station_number integer` and `railway_stations_id text` columns;
     backfill 13 Z ids and 3 candidates after manual approval; then re-run photo/map lookup
     tests; 41/5,409 rows are currently unaddressable by RS id.

### 6.3 Gaps / negative evidence

- No live StaDa API crawl (credentials absent) and no production DB access; checked-in
  `stations-latest.json` assumed to reflect the documented 2026-12-30 StaDa import. Production
  still needs `drizzle/0003_station_data_corrections.sql` applied.
- Mobilithek offer content/Parquet schema, row count and files are unverified: JS-only page,
  `research render` timed out at 45 s, API probes return the SPA shell; only official page text
  could be read. The JSON endpoint's formal terms are not separately published; ODbL attribution
  from the open-data page is the documented basis.
- `photoStationsByCountry/de` returns only primary photos; full photo arrays are in
  `photoStationById`. The 3 candidates are manual-approval leads, not automatically applied;
  identity relies on title variant + proximity + photo metadata, not visual inspection.
- 28 unresolved stations have no RS match by id/shortCode/exact normalised title within 1 km;
  they may be newer DB stops or unrepresented in community RS. Fuzzy/name-variant guessing was
  deliberately rejected beyond listing the 3 strong candidates.
- RS community data has known quality quirks: inactive entries, duplicate shortCodes,
  whitespace in shortCodes, 313 valid-id title variants, and at least one odd same-title
  location (`8013188` Vetschau vs `6411` Vetschau 569 km apart, both shortCode `BV`; our row
  matches `6411` by id and coordinates).
- No visual/interactive browser check was needed; `research render` failed as noted above.
- `tools/stations.json`/`stations.sql` are stale snapshots; this audit did not regenerate them
  to honor the no-other-file-edits constraint.

## 7. Ledger events (JSONL)

```jsonl
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://api.railway-stations.org/photoStationsByCountry/de","note":"HTTP 200 2,277,124 bytes; 8,593 stations, 8,593 unique ids, 2,012 non-numeric (2,009 Z + 3 DE), 1,645 inactive, 8,178 with primary photo"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://api.railway-stations.org/openapi.yaml","note":"HTTP 200; OpenAPI 20260825.0800; stations fields country,id,title,lat,lon,shortCode,inactive,photos; list returns primary photo only, photoStationById returns all photos"}
{"date":"2026-12-30","project":"station-sv","kind":"dataset_check","status":"ok","url":"https://api.railway-stations.org/photoStationsByCountry/de?hasPhoto=true&isActive=true","note":"Filter checks: hasPhoto=8,178; isActive=6,948; hasPhoto+isActive=6,900"}
{"date":"2026-12-30","project":"station-sv","kind":"negative","status":"verified","url":"https://api.railway-stations.org/photoStationsByCountry/de","note":"4 duplicate shortCodes x2 entries: ATM (6230 Tornesch / 8005887 Tornesch (NEG), 37 m), DZ (7032 / 8006113, 98 m), WKY (8012142 / 8043008, 754 m), BV (6411 / 8013188, 569 km); 17 shortCodes contain whitespace"}
{"date":"2026-12-30","project":"station-sv","kind":"dataset_check","status":"ok","url":"file:///home/nyx/station-sv/tools/stations-latest.json","note":"5,409 records, 5,409 unique EVA/stationIdGER, 0 null ids; live audit: valid 5,368, resolvable-numeric 0, resolvable-nonnumeric 13, unresolved 28; validate:stations 0 errors/0 warnings"}
{"date":"2026-12-30","project":"station-sv","kind":"dataset_check","status":"ok","url":"file:///home/nyx/station-sv/tools/stations-latest.json","note":"Valid id distances max 1,004 m (Hohenleipisch EVA 8011894 id 2849); 5,228 <=100 m; 7 >500 m; 2 valid id matches to inactive RS (Puttgarden 5063, Vechta Stoppelmarkt 7901); 1 active no-photo match (Butzbach 1013)"}
{"date":"2026-12-30","project":"station-sv","kind":"dataset_check","status":"ok","url":"https://api.railway-stations.org/photoStationById/de/Z943","note":"13 Z-id matches active, exact normalised title, 5-71 m from RS, empty RS shortCode; 10 have 1 CC0_10 primary photo, 3 (Z3220/Z2518/Z4008) have no photo; all 13 detail endpoints 200"}
{"date":"2026-12-30","project":"station-sv","kind":"dataset_check","status":"ok","url":"https://api.railway-stations.org/photoStationById/de/Z1644","note":"3 manual candidates with 1 CC0_10 photo each: BER EVA 8011201->Z1644 (85 m; photo 10476 ingoebel), Frankfurt Ginnheim 8002037->Z3449 (8 m; 24054 @_Hemmschuh), Lübeck-Moisling 8003775->Z3084 (87 m; 22991 @liegeradblog)"}
{"date":"2026-12-30","project":"station-sv","kind":"negative","status":"verified","url":"https://api.railway-stations.org/photoStationById/de/3686","note":"All 41 exception stored DB-number ids absent from RS list and return HTTP 404 on photoStationById (41/41 checked); 28 unresolved nearest RS stations are different names/codes, incl. Dornstetten-Aach 879 m, Stettfeld-Weiher 717 m, Marienau/Voldagsen 806 m"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://bahnvorhersage.de/api/stations.json","note":"HTTP 200 3,821,792 bytes cache max-age=604800; 17,432 rows/16,596 unique EVAs; 784 duplicate EVA groups (836 extra); ds100 null 1,750; RIS false 937; IRIS false 2,286; both inactive 850; transports empty 2,264; metadata fully typed"}
{"date":"2026-12-30","project":"station-sv","kind":"dataset_check","status":"ok","url":"https://bahnvorhersage.de/api/stations.json","note":"Live BV covers 5,408/5,409 DB stations; Duisburg-Bissingheim EVA 8001599 absent (not in meta_evas); BV includes 8,999 unique non-80-prefix EVAs, foreign stops (Eglisau CH, Ede NL, Laval FR, Wien AT) and German bus/tram stops; no country field"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://bahnvorhersage.de/open-data/stops","note":"Page text: data collected from DB RIS::Stations, HAFAS db-vendo-client, Travel-Status-DE-IRIS, Trainline, DELFI ZHV, manual; best effort incomplete/erroneous; canonical files stations.parquet (complete) + stops.parquet (GTFS-like); ODbL; credits Bahn-Vorhersage, Deutsche Bahn, Trainline, DELFI; Mobilithek 940263406913355776"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"blocked","url":"https://mobilithek.info/offers/940263406913355776","note":"HTTP 200 but 1,102-byte SPA JS shell; research render timed out after 45 s; API path probes return SPA HTML; Parquet files/schema/counts not verified"}
{"date":"2026-12-30","project":"station-sv","kind":"dataset_check","status":"ok","url":"file:///home/nyx/station-sv/tools/import-bahnvorhersage-operations.ts","note":"Mirror simulation: sourceRecords 17,432, uniqueEvaRecords 16,596, matchedDatabaseStations/imported 5,408; targets all (RIS true, IRIS true), ds100 5,408/5,408, meta_evas 2,281, transports 5,362 non-empty; 65 duplicate EVA among our stations, 4 lose union fields"}
{"date":"2026-12-30","project":"station-sv","kind":"dataset_check","status":"ok","url":"file:///home/nyx/station-sv/tools/match-stations-de.ts","note":"Live matcher simulation: 16,596 unique EVAs; 6,661 matched (6,441 shortCode, 220 name); 76 nonnumeric skipped, 6,585 numeric, 85 duplicate ids -> ~6,492 SQL rows; 45 inactive matches; 42 non-rail-only matches; 8,999 non-80 rows all labeled country de"}
{"date":"2026-12-30","project":"station-sv","kind":"negative","status":"verified","url":"file:///home/nyx/station-sv/tools/match-stations-de.ts","note":"First-occurrence EVA dedup picks inactive/wrong alias in 6 duplicate-EVA cases (e.g. EVA 421211 loses active Ettlingen West 1725; EVA 638363 first Unterhaching->6350 vs active bus stop unmatched); old tools/stations.json 14,996 rows/6,445 ids differs from live (221 added, 3 changed, 5 dropped)"}
{"date":"2026-12-30","project":"station-sv","kind":"negative","status":"verified","url":"file:///home/nyx/station-sv/tools/crawl-db.ts","note":"RS fetch failure returns null and crawl silently keeps DB station numbers (no timeout/sanity/unique-id check); unresolved stations not logged; shortCode collisions ATM/DZ/WKY within 1,500 m plus inactive-ignoring fallback can assign wrong photo id if id lookup fails"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://bahnvorhersage.de/open-data","note":"HTTP 200 overview page; Haltestellen (ODbL) archive with coordinates, name changes, decommissioned stops; best effort completeness caveat; dataset pages link Mobilithek offer"}
{"date":"2026-12-30","project":"station-sv","kind":"finding","status":"open","url":"https://api.railway-stations.org/photoStationsByCountry/de","note":"Threshold verdict: 1500 m id guard OK (max live 1004 m; 7 >500 m worth warnings); 1000 m exact-name guard safe (0 active-active same-title pairs <1 km; 1 active pair at 1372 m; all 13 Z + 3 candidates <=87 m); 1500 m shortCode unsafe on collisions without title/ambiguity check"}
```
