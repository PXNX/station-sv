# Station data sources

Last verified: **2026-12-30 (UTC)**. The project mixes authoritative directory data with
community-maintained traveller observations. Keep the two separate: source imports may refresh
directory fields, but they must not overwrite human-contributed amenity reports.

See also [STATION_IDENTIFIERS.md](STATION_IDENTIFIERS.md) for the identifier audit and the
`station_id_ger` / Railway-Stations.org id reconciliation.

## Current source map (verified)

| Source | Used for | Current entry point / reference | Terms and access | Live check (2026-12-30) |
|---|---|---|---|---|
| **DB StaDa (Station Data)** — DB InfraGo AG Personenbahnhöfe | Station master data: name, DB station number, EVA, coordinates, category/price category, mailing city, RIL100/DS100, Wi-Fi/toilets/access flags, DB information/staff opening hours. Imported by `tools/crawl-db.ts`. | Product page <https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada> (API page <https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada/api/173477>); API base `https://apis.deutschebahn.com/db-api-marketplace/apis/station-data/v2` (`/stations`). | Licence **CC BY 4.0**; data usable without permission; one API key per application/customer; product terms say **max 1 call per day per key** (static data); Free4All plan lists 10 requests/s; contact `StaDa.API@deutschebahn.com`. Category 1–7, priceCategory 1–7. | The API portal was in **maintenance mode (HTTP 503)** during the check (`research render` showed "Maintenance mode"). Current product version 2.11.708/714, API version 2.11.0 confirmed via the **Wayback Machine snapshot of 2026-10-30** (`.../product/stada` and `.../stada/api/173477`) and indexed page content. Endpoint base `.../station-data/v2` confirmed by a current 2026 client (`deutsche-bahn-py` / db-timetables, StaDa 2.11.0); uncredentialed call returns 401. Retry the portal later. |
| **OpenStation** — DB InfraGO | Future structured infrastructure/accessibility data (platforms, access spaces, equipment, lifts, real-time facility status). XML/NeTEx + SIRI. | Docs <https://github.com/dbinfrago/openstation-docs>; product page <https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-station>; API base `https://apis.deutschebahn.com/db-api-marketplace/apis/open-station/v1` (`/netex`, `/siri-lite/fm.xml`). Mobilithek offers: NeTEx <https://mobilithek.info/offers/879076212433727488>, SIRI FM <https://mobilithek.info/offers/930558234532405248>. Stable redirects: <https://bahnhof.de/daten/netex>, <https://bahnhof.de/daten/siri-lite/fm.xml>. | Data + API documentation **CC0**; supporting code Apache 2.0; contact `opendata.infrago@deutschebahn.com`. For production use **Mobilithek** (no credentials, bulk, compression, longer stability); DB API Marketplace is for filtered/exploratory access. Breaking-change lead times: 9 months data model, 6 months (Mobilithek) / 3 months (Marketplace) API. Formats are XML (NeTEx); SIRI is XML (JSON SIRI Lite); JSON NeTEx draft planned late 2026/early 2027. | Docs repo 200 open; Mobilithek offers 200 open; `bahnhof.de/daten/netex` and `/siri-lite/fm.xml` both 200 and redirect to the Mobilithek no-auth files. Product page 503 maintenance during check (verified via docs repo). |
| **Railway-Stations.org / RSAPI** | Community station photos and photo metadata (photographer, path, created date, per-photo licence). Also station `id` and `shortCode` (RIL100/DS100 for German stations). | API root <https://api.railway-stations.org/>; OpenAPI <https://api.railway-stations.org/openapi.yaml> (version `20260825.0800`); source <https://codeberg.org/RailwayStations/RSAPI> (MIT code licence). Endpoints used: `/photoStationsByCountry/de`, `/photoStationById/{country}/{id}`. | Per-photo licences are returned in the API (`licenses`: e.g. `CC0_10`, `CC_BY_SA_40`, `CC_BY_NC_SA_30_DE`); attribution belongs to each photo's `photographer`. Station `id` is a **string** (can be alphanumeric, e.g. `Z943`, `DE12775`); `shortCode` is provider-specific (RIL100/DS100 for German stations). Use the station id only to address the station page/photo lookup, never as a photo object id. | API root 200; `openapi.yaml` 200; `photoStationsByCountry/de` 200 with **8,593 stations** (2,012 non-numeric ids). Website `www.railway-stations.org` redirects to a JS map shell; use the API. |
| **Bahn-Vorhersage** | Operational identifiers and transport modes: `station_operations` (`ds100`, `is_active_ris`, `is_active_iris`, `meta_evas`, `available_transports`). | Public JSON endpoint used by our tools: <https://bahnvorhersage.de/api/stations.json> (17,432 stations on check, includes non-German stops). Documented open-data distribution: <https://bahnvorhersage.de/open-data> and <https://bahnvorhersage.de/open-data/stops>; Mobilithek dataset <https://mobilithek.info/offers/940263406913355776> (`stations.parquet`, `stops.parquet`). | **ODbL**; attribution to Bahn-Vorhersage, Deutsche Bahn, Trainline and DELFI; "best effort", no completeness/correctness guarantee. | JSON 200; open-data and stops pages 200; Mobilithek offer 200. JSON fields observed: `eva`, `ds100`, `lat`, `lon`, `name`, `is_active_ris`, `is_active_iris`, `meta_evas`, `available_transports`, `number_of_events`. Name formatting differs slightly from StaDa (e.g. spacing around parentheses), so StaDa is the preferred display name for stations present in both. |
| **DB station WLAN info** (interpretation aid for `hasWiFi`) | Verifies station Wi-Fi brand and conditions behind StaDa's `hasWiFi` flag. | <https://www.bahn.de/service/zug/wlan-bahnhof> and <https://www.bahnhof.de/service/wlan> (redirects to `https://db.info/service/wlan`). | Public pages. Free **WIFI@DB** at ~600 stations plus partner offers (e.g. mycloud); expansion to +820 stations by 2028. `WIFIonICE` is the **on-train** service, not station Wi-Fi. | Both pages 200. StaDa only says "public Wi-Fi is available y/n", so the imported note stays source-faithful: `Public Wi-Fi available`. |
| **DB station plans** (identifier usage) | The app builds `https://www.bahnhof.de/downloads/station-plans/{station_id_ger}.pdf`. | Observed working for DB station numbers (e.g. Berlin Hbf 1071, Aachen Hbf 1 → 200 application/pdf); small stations 404 (no plan). | Public downloads. | Shows `station_id_ger` was also used as the DB station number for this link; see [STATION_IDENTIFIERS.md](STATION_IDENTIFIERS.md) for the overloading caveat. |

## DB StaDa field mapping (verified against the v2 OpenAPI spec)

Checked against the StaDa v2 OpenAPI spec mirror
(<https://api.apis.guru/v2/specs/deutschebahn.com/stada/2.2.01/swagger.json>, older v2.2.01) and
current (v2.11) product/index details; field meanings are unchanged for these fields:

- `number` (StaDa station number / Bahnhofsnummer) is stored as `station_id_ger`. It equals the
  Railway-Stations.org station id for most German DB stations, but **not all** — the crawler now
  reconciles against the live RS list (see [STATION_IDENTIFIERS.md](STATION_IDENTIFIERS.md)).
- `evaNumbers[].number` (main EVA) is the primary key.
- `name` and `mailingAddress.city` are the official station name and mailing city. Mailing city can
  differ from the locality a traveller expects (for example a district station may carry its parent
  municipality as mailing city).
- `category` / `priceCategory` are the official DB station category (1–7).
- `hasWiFi` maps to `has_wifi` as availability only. The note stays source-faithful:
  `Public Wi-Fi available`.
- `hasPublicFacilities` maps to `has_toilets` as the closest available StaDa signal. The spec
  description is only "public facilities y/n" (DB Open Data describes public toilets among station
  amenities), so the mapping is approximate and the note remains generic.
- `hasSteplessAccess` (yes/no/partial) and `hasMobilityService` (text status) are stored in
  `additional_info` because they are richer than a boolean.
- `ril100Identifiers[].rilIdentifier` is used by the crawler for RS short-code reconciliation; the
  app's DS100 for display/operations comes from Bahn-Vorhersage (`station_operations.ds100`).
- `DBinformation` / `localServiceStaff` availability is used for opening hours. A 24/7 window is
  recorded as `is_open_24h`; it describes the staffed/info availability reported by StaDa, not a
  guarantee that every facility (including toilets) is open all night. `toilets_open_at_night` is
  not inferred from it.

Known gaps: StaDa does not provide outlets, warm sleeping spots, toilet night availability, or
Wi-Fi limits. Those fields stay `null` unless reported by the community.

## OpenStation (future import candidate)

OpenStation is DB InfraGO's published source for passenger-station infrastructure, aligned with
NeTEx/SIRI and the EU TSI-PRM accessibility requirements. It is a good candidate for future
structured imports (platform/accessibility/equipment/realtime facility status), but it must stay
separate from community amenity fields and must keep source timestamps. The current `crawl-db.ts`
does not consume it. See the verified links and access details in the table above.

## Existing complementary sources

- Bahn-Vorhersage: operational identifiers and transport modes (`station_operations`). It covers
  more stops than StaDa; StaDa remains the preferred display name for stations in both.
- Railway-Stations.org: community photos and per-image metadata; cached and time-bounded lookups so
  a slow third party cannot block a page.
- `tools/stations.json` / `tools/stations.sql` are older snapshots from `match-stations-de.ts`;
  `tools/stations-latest.json` / `tools/stations-latest.sql` (StaDa) are the current station source.
  Production needs a re-import/update to pick up corrected rows.

## Access log and dead ends (negative evidence, 2026-12-30 UTC)

Recorded so future passes do not retry dead/moved URLs blindly; results are date-stamped.

| URL / query | Result | Resolution / note |
|---|---|---|
| `https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada` | HTTP 503, rendered "Maintenance mode" | Temporary portal maintenance, not moved. Content verified via Wayback snapshot `20261030211327` (HTTP 200) and search index. Retry later. |
| `https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada/api/173477` | HTTP 503 maintenance | Wayback snapshot `20261030211309` confirms StaDa API 2.11.0. |
| `https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-station` | HTTP 503 maintenance | Product exists (OpenStation v1.0.2280 per index); use GitHub docs + Mobilithek in the meantime. |
| `https://data.deutschebahn.com/dataset/data-stationsdaten.html` | HTTP 404 dead | Old Open Data portal migrated on 2024-03-10 to Mobilithek, GovData and Opendata-ÖPNV; DB APIs remain at the DB API Marketplace. `https://data.deutschebahn.com/opendata` still responds 200 with the migration notice. |
| `https://bahnhof.de/service/wlan-am-bahnhof` | Fetch failed (redirect chain ended in a connection error on that pass) | Current pages: `https://www.bahn.de/service/zug/wlan-bahnhof` and `https://www.bahnhof.de/service/wlan` → `https://db.info/service/wlan` (200). |
| `https://api.apis.guru/v2/specs/deutschebahn.com/stada/2.2.01/swagger.json` | HTTP 200, but older v2.2.01 | Use only as offline field-description evidence; current v2.11.0 confirmed via marketplace-indexed page and current client library. |
| `https://apis.deutschebahn.com/db-api-marketplace/apis/station-data/v2/stations` (no credentials) | HTTP 401 `Invalid client id or secret` | Expected; requires `DB-Client-ID` + `DB-Api-Key` from DB API Marketplace. |
| `https://www.railway-stations.org/` | Redirects to a JS map shell (`map.railway-stations.org`) | Use API root/OpenAPI (`api.railway-stations.org`) for programme access. |
| `https://www.bahnhof.de/downloads/station-plans/430.pdf` (and small-station numbers) | HTTP 404 | Station plans only exist for some stations; 1071 (Berlin Hbf) and 1 (Aachen Hbf) return 200. Not a source for general data. |

No blocked source was bypassed: DB API pages were read via Wayback when the portal was in
maintenance; Mobilithek alternate downloads are official and credential-free.

## Deterministic checks and maintenance scripts

Run from the repository root:

- `bun run validate:stations` (`tools/validate-station-data.ts`) — offline validation of
  `tools/stations-latest.json` and `.sql`: unique EVA and Railway-Stations.org ids, category/price
  ranges 1–7, German coordinate bounds, boolean/null field types, no `WIFIonICE` Wi-Fi note, no
  inferred `toiletsOpenAtNight`, canonical JSON formatting, and exact JSON/SQL sync.
- `bun run sync:stations -- --write` (`tools/sync-station-data.ts`) — deterministically rewrites the
  canonical JSON and generated SQL from the same data; without `--write` it fails on drift.
- `bun run audit:stations` (`tools/audit-station-identifiers.ts`) — live audit of all station ids
  against the Railway-Stations.org `de` list and Bahn-Vorhersage short codes; supports `--json`.
- `bun run check:sources` (`tools/check-station-sources.ts`) — dated HTTP checks for every source URL
  in the source map below; reports maintenance as warnings and exits non-zero on dead/unreachable
  sources; supports `--json` / `--markdown`.
- `bun run apply:station-corrections` (`tools/apply-station-data-corrections.ts`, needs
  `DATABASE_URL`) — applies the idempotent `drizzle/0003_station_data_corrections.sql` to an existing
  database (Wi-Fi note, 11 inferred night-toilet flags, 14 corrected station ids).
- The same invariants and the migration are covered by `test/tools/station-data.test.ts` and
  `test/tools/station-corrections.test.ts` (run by `bun run test`).

## References

1. [DB API Marketplace: StaDa](https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada)
   (current check: maintenance; verified via [Wayback 2026-10-30](http://web.archive.org/web/20261030211327/https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada))
2. [StaDa v2 OpenAPI spec (apis.guru mirror, v2.2.01)](https://api.apis.guru/v2/specs/deutschebahn.com/stada/2.2.01/swagger.json)
3. [OpenStation documentation (GitHub)](https://github.com/dbinfrago/openstation-docs)
4. [DB API Marketplace: OpenStation](https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-station)
5. [OpenStation NeTEx on Mobilithek](https://mobilithek.info/offers/879076212433727488)
6. [OpenStation SIRI FM on Mobilithek](https://mobilithek.info/offers/930558234532405248)
7. [OpenStation NeTEx stable redirect](https://bahnhof.de/daten/netex) / [SIRI FM stable redirect](https://bahnhof.de/daten/siri-lite/fm.xml)
8. [Bahn-Vorhersage stations API](https://bahnvorhersage.de/api/stations.json)
9. [Bahn-Vorhersage open data: stops (ODbL)](https://bahnvorhersage.de/open-data/stops) and [Mobilithek offer](https://mobilithek.info/offers/940263406913355776)
10. [Railway-Stations.org API](https://api.railway-stations.org/) / [OpenAPI](https://api.railway-stations.org/openapi.yaml) / [source (MIT)](https://codeberg.org/RailwayStations/RSAPI)
11. [DB WLAN at stations](https://www.bahn.de/service/zug/wlan-bahnhof) and [bahnhof.de WLAN](https://www.bahnhof.de/service/wlan)
12. [DB Open Data portal migration notice](https://data.deutschebahn.com/opendata)
13. [DB station plan PDF example (Berlin Hbf, station number 1071)](https://www.bahnhof.de/downloads/station-plans/1071.pdf)
