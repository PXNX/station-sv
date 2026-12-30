# Station identifiers and the Railway-Stations.org id audit

Checked 2026-12-30 (UTC). Source list checked live against the Railway-Stations.org API and the Bahn-Vorhersage stations dataset.

## Why this audit exists

The column `stations.station_id_ger` has had an overloaded meaning across importers. Its legacy name suggests a DB station identifier, but the running app uses it as the **Railway-Stations.org station id** for photo lookups (`/photoStationById/{country}/{id}`) and map links. `tools/crawl-db.ts` previously copied the StaDa station number (`number`) into it, assuming the two ids are always equal. They are not equal for every station, so photo/map lookups were broken for a subset of stations.

## Identifier spaces

| Identifier | Meaning | Where stored/used |
|---|---|---|
| EVA number | European station number; the app's primary key (`stations.eva`). | `stations.eva`; UI "EVA number"; joins to `station_operations.station_eva`. |
| DB station number (Bahnhofsnummer) | StaDa `number` ("unique identifier representing a specific railway station"). Used by DB sources, e.g. `bahnhof.de/downloads/station-plans/{number}.pdf`. | Copied to `station_id_ger` by the StaDa crawler; matches RS id for most stations. |
| Railway-Stations.org station id | String `id` within a country; mostly numeric and often equal to the DB station number, but can be EVA-based or alphanumeric (e.g. `Z943`, `DE12775`). | Required by `photoStationById/{country}/{id}` and `map.railway-stations.org/...?stationId=`. Stored in `stations.station_id_ger` (legacy integer column). |
| DS100 / RL100 | Operational short code. In Railway-Stations.org it is `shortCode` ("provider specific short code ... e.g. RIL100 or DS100 for german stations"). | `station_operations.ds100` (Bahn-Vorhersage); RS `shortCode`; StaDa `ril100Identifiers[].rilIdentifier`. |
| Meta EVAs | Related EVA numbers for a station (aliases/parts). | `station_operations.meta_evas`. |

## How matching was verified

1. **Id + location check:** match StaDa `number` against the RS API `id` and require the station coordinates to be within 1,500 m. All 5,354 pre-existing id matches passed, with a maximum distance of 1,004 m (Hohenleipisch); no distant/wrong-station collision was found.
2. **DS100/RL100 fallback:** when the id was missing in RS, match `station_operations.ds100` / StaDa RIL100 against RS `shortCode` (normalised upper-case, nearest within 1,500 m).
3. **Exact-name fallback:** normalised station title equality plus coordinates within 1,000 m.
4. **No fuzzy guessing:** fuzzy or approximate name matches were not accepted; unresolved stations stay listed below.

Audit totals for the 5,409 stations in `tools/stations-latest.json`:

- Before the fix: 5,354 valid RS ids, 55 exceptions (27 resolvable, 28 not found in RS).
- After the fix: 5,368 valid RS ids; 41 remaining exceptions: 13 resolvable only to non-numeric RS ids, 28 with no RS match found.
- The RS `de` list on 2026-12-30 contains 8,593 stations, of which 2,012 have non-numeric ids (e.g. `Z943`, `DE12775`).

## What was changed in the data

Fourteen exceptions had a unique numeric RS id via the DS100/RL100 short code and were corrected in both `tools/stations-latest.json` and `tools/stations-latest.sql`:

| EVA | Station | Old `station_id_ger` (DB number) | Corrected RS id | Method | DS100 |
|---|---|---:|---:|---|---|
| 8011922 | Hoyerswerda-Neustadt | 2932 | 8011922 | shortCode (DS100) | BHWN |
| 8013493 | Niesky | 4552 | 8070833 | shortCode (DS100) | BNY |
| 8001846 | Erlangen Paul-Gossen-Straße | 7027 | 8085457 | shortCode (DS100) | NERS |
| 8003934 | Münster-Mecklenbeck | 7813 | 8003934 | shortCode (DS100) | EMEK |
| 8011416 | Dresden Bischofsplatz | 8092 | 8080763 | shortCode (DS100) | DBPL |
| 8001091 | Bonn UN Campus | 8213 | 8001091 | shortCode (DS100) | KBUN |
| 8013241 | Waßmannsdorf | 8214 | 8013241 | shortCode (DS100) | BWAF |
| 8002943 | Hohenecken | 8215 | 8019696 | shortCode (DS100) | SKLH |
| 8012273 | Leipzig Mockauer Straße | 8276 | 8012273 | shortCode (DS100) | LLMS |
| 8012686 | Pulsnitz Süd | 8294 | 8020088 | shortCode (DS100) | DPUS |
| 8017050 | Chemnitz Küchwald | 8298 | 8017050 | shortCode (DS100) | DKW |
| 8012200 | Leipzig Essener Straße | 8312 | 8012200 | shortCode (DS100) | LLES |
| 8001580 | Düsseldorf Flughafen Terminal | 8459 | 8015653 | shortCode (DS100) | KDF |
| 8002711 | Heimersheim / Lohrsdorf | 8498 | 2660 | shortCode (DS100) | KHEH |

## Remaining exceptions (documented, not invented)

### Resolvable to non-numeric RS ids

These match a Railway-Stations.org station by exact normalised title + coordinates (≤1 km), but the RS id is non-numeric, so the legacy integer `station_id_ger` column cannot store it without a schema migration.

| EVA | Station | Stored `station_id_ger` | DS100 | RS id | RS title | Distance (m) |
|---|---|---:|---|---|---|---:|
| 8003664 | Leutershausen-Wiedersbach | 3686 | NLWI | Z943 | Leutershausen-Wiedersbach | 18 |
| 8003693 | Lindau-Reutin | 3729 | MLIR | Z189 | Lindau-Reutin | 71 |
| 8002562 | Ottensen | 4931 | AAS O | Z3086 | Ottensen | 26 |
| 8005906 | Trier West | 6266 | STRW | Z4090 | Trier West | 43 |
| 8006207 | Warendorf-Einen-Müssingen | 8249 | EWEM | Z697 | Warendorf-Einen-Müssingen | 5 |
| 8005904 | Trier Hafenstraße | 8299 | SEGH | Z3495 | Trier Hafenstraße | 44 |
| 8003962 | Melsungen-Schwarzenberg | 8322 | FMSB | Z3085 | Melsungen-Schwarzenberg | 21 |
| 8003074 | Ingolstadt Audi | 8325 | MIA | Z722 | Ingolstadt Audi | 49 |
| 8003983 | Merklingen - Schwäbische Alb | 8350 | TMKL | Z2948 | Merklingen - Schwäbische Alb | 19 |
| 8002795 | Herten (Westf) | 8363 | EHRM | Z3220 | Herten (Westf) | 6 |
| 8012818 | Rövershagen Karls Erlebnisdorf (Purkshof) | 8375 | WRVE | Z2518 | Rövershagen Karls Erlebnisdorf (Purkshof) | 17 |
| 8001944 | Eutingen Nord | 8388 | TETN | Z900 | Eutingen Nord | 34 |
| 8005100 | Rimbach Schulzentrum | 8458 | RRSZ | Z4008 | Rimbach Schulzentrum | 15 |


### No Railway-Stations.org match found

No match by id, DS100/RL100 short code, or exact normalised title + proximity (≤1 km). Nearest-station review found three plausible nearby RS stations with **non-numeric** ids and different titles; they are manual candidates only and were not merged:

- EVA 8011201 Flughafen BER → RS `Z1644` "Flughafen BER Terminal 1-2" (~85 m away)
- EVA 8002037 Frankfurt (Main) Ginnheim → RS `Z3449` "Frankfurt-Ginnheim" (~8 m away)
- EVA 8003775 Lübeck-Moisling → RS `Z3084` "Moisling" (~87 m away)

The other 25 stations have no Railway-Stations.org station within 3 km with a matching name or short code.

| EVA | Station | Stored `station_id_ger` | DS100 |
|---|---|---:|---|
| 8001940 | Trier-Euren | 1733 | STEU |
| 8001966 | Feldolling | 5827 | MFOL |
| 8006580 | Würzburg-Heidingsfeld Ost | 6947 | NWHO |
| 8003892 | Forchheim Nord | 6996 | NFON |
| 8006650 | Trier-Zewen | 7012 | STRZ |
| 8001510 | Dornstetten-Aach | 7433 | TDSA |
| 8003297 | Kierspe | 7789 | EKIE |
| 8002535 | Halver-Oberbrügge | 7790 | EOBG |
| 8011201 | Flughafen BER | 8192 | BFBI |
| 8006682 | Zweibrücken-Rosengarten | 8211 | SZWR |
| 8011605 | Bernburg-Roschwitz | 8233 | LBGR |
| 8013045 | Stendal Hochschule | 8238 | LSFH |
| 8005169 | Rosenheim Aicherpark | 8256 | MRAI |
| 8005493 | Schwetzingen-Hirschacker | 8260 | RHKR |
| 8005492 | Schwetzingen-Nordstadt | 8261 | RSZD |
| 8005933 | Stettfeld-Weiher | 8262 | RSFW |
| 8006283 | Weinheim-Sulzbach | 8290 | RWEZ |
| 8002564 | Hamm-Westtünnen | 8301 | EHMW |
| 8004752 | Trier-Pallien | 8307 | STRP |
| 8005426 | Schopfheim-Schlattholz | 8311 | RSCS |
| 8002037 | Frankfurt (Main) Ginnheim | 8320 | FFGI |
| 8001776 | Emmerich-Elten | 8326 | EEME |
| 8001333 | Coburg-Beiersdorf | 8337 | NCBD |
| 8006744 | Straubing Hafen | 8338 | NSH |
| 8003105 | Jaderberg | 8353 | HJAH |
| 8017239 | Schwerin Industriepark | 8372 | WSIP |
| 8003775 | Lübeck-Moisling | 8378 | ALMO |
| 8006104 | Marienau (Coppenbrügge) | 8494 | HVOLM |


## Tooling and schema notes

- `tools/lib/railway-stations.ts` holds the shared name/short-code normalisation, proximity matching and numeric-id check.
- `tools/crawl-db.ts` now reconciles StaDa stations against the live Railway-Stations.org `de` list after fetching StaDa: id + location first, then StaDa RIL100/DS100 against RS `shortCode`, then exact title + location. If the matched RS id is non-numeric (or RS cannot be reached), it keeps the DB station number and logs a warning. This makes future crawls reproduce the 14 corrections without extra manual steps.
- `tools/match-stations-de.ts` uses the same shared matcher (DS100/RL100 first, then exact name + proximity) and normalises short codes. Its legacy SQL output only includes numeric RS ids because `station_id_ger` is an integer; alphanumeric ids are logged and skipped.
- `tools/audit-station-identifiers.ts` reproduces this audit: `bun run audit:stations` (or
  `bun tools/audit-station-identifiers.ts --json`).
- `tools/sync-station-data.ts` (`bun run sync:stations [-- --write]`) keeps `stations-latest.json`
  canonical and `stations-latest.sql` in exact sync; `tools/validate-station-data.ts`
  (`bun run validate:stations`) checks invariants, id uniqueness and sync offline.
- `drizzle/0003_station_data_corrections.sql` is the idempotent database update for the existing
  production rows (Wi-Fi notes, the 11 inferred `toilets_open_at_night` values and the 14 corrected
  ids); apply with `bun run apply:station-corrections` when `DATABASE_URL` is available.
- Schema limitation: `src/lib/server/schema.ts` defines `station_id_ger` as `integer`. The proper long-term fix is a migration separating the DB station number (`db_station_number integer`) from the Railway-Stations.org id (`railway_stations_id varchar/text`), then using the latter for photo/map lookups and the former for DB station-plan URLs/display. That migration was not applied here because production database access/migration execution is outside this environment and would require updating the app's types and UI labels.
- `tools/stations.json` / `tools/stations.sql` are older snapshots from `match-stations-de.ts`; `tools/stations-latest.json` / `tools/stations-latest.sql` (StaDa) are the current source. Production needs a re-import/update to pick up the 14 corrected rows.
