# Amenity ground truth, gaps and alternative sources

Scope: Station Atlas (`/home/nyx/station-sv`), `tools/stations-latest.json` (5,409 StaDa stations) and public sources for station amenities.
As of: **2026-12-30 (UTC)**. Method: offline audit of the current JSON; live, polite HTTP checks against `db.info`/`bahnhof.de`, DB API Marketplace/FaSta/Reisezentren, OpenStation/Mobilithek, Overpass/OSM, Wikidata and Railway-Stations.org. No app source or other files were modified.

## 1. Executive summary

- **StaDa is a good directory spine, not an amenity ground truth.** It has complete category/priceCategory/coordinates and rich boolean facility flags in `additionalInfo`, but only **147/5,409 `hasWifi`**, **174/5,409 `openingHours`**, and **641/5,409 `hasToilets`** (mapped from `hasPublicFacilities`, which is *public facilities*, not strictly toilets).
- **No official/open source exists for "warm sleep", power outlets, or toilet night availability.** These remain community-only fields (`hasWarmSleep`, `hasOutlets`, `toiletsOpenAtNight`, `wifiHasLimit` are all absent from the current JSON).
- **DB station detail pages (`bahnhof.de` → `db.info/<slug>`) are the best per-station validation source** for WiFi, toilets, lockers, travel centres, parking and facility opening hours. They are server-rendered and deterministic to parse, but **not open data**: `db.info/nutzungsbedingungen` §IV restricts use to viewing/checking/using the site and requires prior written consent for other use, expressly including automated extraction. Use for manual spot validation or request permission; do not build a bulk scraper.
- **DB Wi-Fi gap explained conservatively:** StaDa `hasWiFi` and the `db.info` WLAN card agree on **63 of 64 sampled DB station pages**. DB's "circa 600 Bahnhöfe" figure on `db.info/service/wlan` explicitly includes **WIFI@DB *or* partner offers** (Telekom, Mobyklick, RMV_WLAN). StaDa's 147 is therefore a **DB-managed WIFI@DB subset/lower bound**, not proof of no Wi-Fi; partner WLAN must not be inferred from StaDa.
- **StaDa flags are stale in places.** `db.info` contradicted StaDa flags in sampled stations: travel centre (`Andernach`, `Achim`, `Abensberg`, `Berlin Alexanderplatz`, `Flughafen BER`), lockers (`Augsburg Hbf`, `Achern`, `Berlin Alexanderplatz`; reverse gap at `Hannover Hbf`), toilets (`Berlin Alexanderplatz`, `Abensberg`), WLAN (`Bensheim`), parking/bike/taxi at a few stations. Direction is mostly "StaDa true, current page absent", i.e. closed/removed facilities.
- **Best open deterministic enrichment paths:** keep **StaDa** (CC BY 4.0) as base; add **OpenStation NeTEx** (CC0) for toilets (`SanitaryEquipment`) and access equipment, cross-referencing the OpenStation finding; use **FaSta** (CC BY 4.0) only for elevator/escalator operational status (not toilets/WiFi); use **db.info pages only as bounded validation fixtures** unless DB grants permission; treat **OSM** (ODbL) as hints with attribution, not ground truth.

## 2. Current facility data audit (`tools/stations-latest.json`)

### 2.1 Field coverage totals (n = 5,409; unique EVA = 5,409, unique names = 5,409)

| Field | True / present | False / absent | Notes |
|---|---:|---:|---|
| `hasWifi` | 147 | 5,262 | explicit boolean on every row; `wifiNotes` present on exactly the 147 true rows ("Public Wi-Fi available") |
| `hasToilets` | 641 | 4,768 | explicit boolean on every row; `toiletNotes` present on exactly the 641 true rows ("Public facilities available"); no nulls |
| `openingHours` | 174 | 5,235 (missing) | string from StaDa `DBinformation`/`localServiceStaff` availability; no value for cat 5–7 |
| `isOpen24h` | 11 | 5,398 | true only (absent otherwise) |
| `additionalInfo` | 5,409 (all non-empty) | 0 | semicolon-joined flags/text |
| `hasWarmSleep` / `sleepNotes` | 0 | 5,409 | community-only, no seed data |
| `hasOutlets` / `outletNotes` | 0 | 5,409 | community-only, no seed data |
| `toiletsOpenAtNight` | 0 | 5,409 | community-only; no official source |
| `wifiHasLimit` | 0 | 5,409 | no per-station limit source |
| `category` / `priceCategory` | 5,409 | 0 | 1–7; `priceCategory != category` at **266** stations (e.g. Augsburg Hbf 1/2, Mannheim Hbf 1/2) |

`additionalInfo` term frequency (all 5,409 rows):

| Term | Count | Term | Count |
|---|---:|---|---:|
| Mobility Service | 5,409 | Travel Shop | 603 |
| Stepless Access | 5,396 | Travel Center | 393 |
| Parking | 3,950 | Lockers | 186 |
| Bike Parking | 3,878 | Lost & Found | 148 |
| Taxi | 1,346 | Railway Mission | 101 |
| | | Car Rental | 88 |
| | | DB Lounge | 14 |

- `Stepless Access`: yes 4,490, partial 528, no 378, **missing 13** (Altenahr, Bebitz, Hamm-Bockum-Hövel, Ahrbrück, Dernau, Ehrang, Frankfurt-Sossenheim, Hamburg-Wandsbek, Osternienburg, Sulzbach-Rosenberg Hütte, Trebitz (b Könnern), Vachendorf, Wiesbaden-Igstadt).
- `Mobility Service`: "no" 5,158; "Nur nach Voranmeldung unter 030 65 21 28 88 (Ortstarif)" 251; spec mentions "yes, advance notification requested/required" variants, none present here.
- DB Lounge (14): 12 category-1 stations + Bremen Hbf (cat 2) + Frankfurt am Main Flughafen Fernbahnhof (cat 3).

### 2.2 Coverage by station category

Counts are true/present rows; total rows per category in parentheses.

| Cat | n | hasWifi | hasToilets | isOpen24h | openingHours | Travel Center | Lockers | DB Lounge | Railway Mission | Parking | Bike Parking | Taxi | Travel Shop | Lost & Found | Car Rental | Stepless present |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 23 | 22 | 23 | 10 | 23 | 23 | 21 | 12 | 19 | 23 | 23 | 23 | 22 | 22 | 16 | 23 |
| 2 | 84 | 72 | 81 | 1 | 81 | 70 | 69 | 1 | 45 | 84 | 83 | 83 | 71 | 71 | 38 | 84 |
| 3 | 275 | 40 | 129 | 0 | 66 | 139 | 68 | 1 | 29 | 263 | 253 | 236 | 162 | 50 | 19 | 275 |
| 4 | 643 | 12 | 156 | 0 | 4 | 95 | 17 | 0 | 5 | 608 | 569 | 383 | 190 | 4 | 10 | 642 |
| 5 | 980 | 1 | 126 | 0 | 0 | 41 | 9 | 0 | 3 | 907 | 810 | 346 | 101 | 0 | 4 | 978 |
| 6 | 2,502 | 0 | 111 | 0 | 0 | 22 | 1 | 0 | 0 | 2,054 | 1,673 | 252 | 53 | 1 | 1 | 2,495 |
| 7 | 902 | 0 | 15 | 0 | 0 | 3 | 1 | 0 | 0 | 608 | 467 | 23 | 4 | 0 | 0 | 899 |

Category distribution overall: 1: 23, 2: 84, 3: 275, 4: 643, 5: 980, 6: 2,502, 7: 902.
`hasWifi` is strongly concentrated in cat 1–2 (94/107 = 87.9%) and nearly absent in cat 5–7 (1/4,384). `hasToilets` is much broader (641; 104 in cat 1–2, 537 in cat 3–7). `openingHours` exists only in cat 1–4 (174 total). `isOpen24h` occurs only at 10 cat-1 hubs + Berlin Friedrichstraße (cat 2, EVA 8011306).

### 2.3 Category 1 hubs (23) — field audit and anomalies

All 23 category-1 stations have `hasToilets=true`, `openingHours`, `Travel Center`, `Taxi`, `Parking`, `Bike Parking`, `Stepless Access` and `Mobility Service`. Key exceptions:

- **Augsburg Hbf (EVA 8000013)** is the only category-1 station with **`hasWifi=false`** (confirmed by `db.info/augsburg-hbf`: no WLAN card). `priceCategory=2`. `additionalInfo` says `Lockers`, but `db.info` has no Schließfächer card and `https://db.info/augsburg-hbf/schliessfaecher` returns **404**. `openingHours` 06:00–23:30 daily (matches page).
- **Mannheim Hbf** has `priceCategory=2` (only other cat-1 non-1 price category besides Augsburg).
- **Hannover Hbf**: `openingHours` is `mon: 00:00-23:59 … sun: 00:00-23:59`, so `isOpen24h` is absent — an off-by-one parser artifact; `db.info/hannover-hbf` displays `00:00 – 24:00 Rund um die Uhr`. **`Lockers` is absent in StaDa but `db.info` shows a `Schließfächer` card** (false negative).
- **Karlsruhe Hbf** also has no `Lockers` in `additionalInfo`; **Köln Messe/Deutz** lacks `Travel Shop` and `Lost & Found`; Railway Mission missing at Berlin Gesundbrunnen, Köln Messe/Deutz, München Ost, Berlin Südkreuz; Car Rental missing at 7 cat-1 hubs.
- `isOpen24h` cat-1 stations (10): Berlin Hauptbahnhof, Berlin Ostbahnhof, Dortmund, Düsseldorf, Essen, Frankfurt (Main), Hamburg, Köln, München, Stuttgart. It reflects **DB Information/service-staff availability**, not guaranteed 24/7 building/platform/toilet access.

### 2.4 Major hubs with WiFi false / missing openingHours / other gaps

- **Cat 1 WiFi false (1):** Augsburg Hbf.
- **Cat 2 WiFi false (12):** Berlin-Spandau, Fürth (Bay) Hbf, Hamburg-Harburg, Herford, Kassel Hbf, Ludwigshafen (Rhein) Hbf, Neumünster, Berlin Ostkreuz, Pforzheim Hbf, Singen (Hohentwiel), Worms Hbf, **Flughafen BER**. All 12 have `openingHours`. `db.info` confirmed no WLAN card for `flughafen-ber`, `kassel-hbf`, `fuerth-bay-hbf` (and for the lower-category sample below).
- **Cat 3 hubs with WiFi false (235/275):** e.g. Bayreuth Hbf, Bremerhaven Hbf, Dessau Hbf, Eberswalde Hbf, Gera Hbf, Gütersloh Hbf, Halle? (Halle Saale Hbf is cat2 true), Hof Hbf, Homburg (Saar) Hbf, Kempten (Allgäu) Hbf, Naumburg (Saale) Hbf, Neunkirchen (Saar) Hbf, Recklinghausen Hbf, Reutlingen Hbf, Saarlouis Hbf, Schweinfurt Hbf, Siegen Hbf, Wanne-Eickel Hbf, Witten Hbf.
- **"Hbf" named stations:** 57 have `hasWifi=false`; 45 lack `openingHours` (including cat-3 Castrop-Rauxel Hbf, Eberswalde Hbf, Frankenthal Hbf, Halberstadt Hbf, Neunkirchen (Saar) Hbf, Recklinghausen Hbf, Reutlingen Hbf, Saarlouis Hbf, Wanne-Eickel Hbf, Witten Hbf, plus many cat-4/5).
- **Cat 2 missing `openingHours` (3):** Bietigheim-Bissingen, Plochingen, Berlin Potsdamer Platz (all have WiFi true).
- **Cross-field gaps:** 134 stations with `Travel Center` lack `hasToilets`; 280 with `Travel Center` lack `hasWifi`; 24 `hasWifi=true` stations lack `hasToilets`; 34 `hasWifi=true` stations lack `openingHours`.
- **`hasToilets` vs DB "public facilities":** StaDa spec describes `hasPublicFacilities` only as "public facilities y/n"; it is not documented as toilets-only (DB Open Data describes public toilets among station amenities). The mapping in `crawl-db.ts` is approximate. The `db.info` "Toiletten" indicator matched StaDa in 20/22 stratified pages; conflicts were StaDa true / page no Toiletten at **Berlin Alexanderplatz** and **Abensberg**. Do not infer free/24h toilets from it.
- **`openingHours` semantics:** 174 values = DB Information or local service staff availability from StaDa `DBinformation.availability` / `localServiceStaff.availability` (crawler prefers DBinformation). It is **not** station opening/access hours; 5,235 stations have none, and no official source found for station-building or toilet night hours. `tools/stations-latest.json` contains **zero** `toiletsOpenAtNight` values (11 inferred production flags are noted in `STATION_DATA_SOURCES.md`/migration notes, not in this JSON).

### 2.5 Why only 147 WiFi when DB says ~600?

- DB's current service page `https://db.info/service/wlan` (200, fetched 2026-12-30) says: *"An circa 600 Bahnhöfen können sie über WIFI@DB oder Partner:innenangebote … surfen. Das Angebot wird bis 2028 ausgebaut. Dann steht an weiteren 820 Bahnhöfen kostenloses WLAN zur Verfügung."* It lists partner offers **Telekom, Mobyklick, RMV_WLAN**. `WIFI@DB` usage time is unlimited; partner offers can be time-limited (examples given: RMV_WLAN 30 minutes, Telekom 30 minutes).
- `db.info` station pages expose a `WLAN` card only for stations with WLAN (absent for Augsburg, Kassel, Fürth, Bayreuth, Andernach, BER, Frankfurt West, Offenbach Hbf, Karlsruhe-Durlach etc.). Across **64 distinct station pages** checked (22 stratified across cat 3–7 + 42 hub/Hessen/other pages), WLAN card ↔ StaDa `hasWifi` agreed on **63**; sole conflict: **Bensheim** (StaDa true, no WLAN card on `db.info/bensheim`).
- Therefore StaDa and `db.info` appear to reflect the same DB-managed WIFI@DB flag, while the ~600 DB figure includes third-party hotspots that are not in StaDa. **Do not silently rewrite `false` to `true`** or present false as "no Wi-Fi"; keep a note that partner WLAN may exist / availability limited to WIFI@DB. `wifiHasLimit` cannot be derived per station (WIFI@DB unlimited vs partners limited).

## 3. Source capability and terms matrix

| Source | Amenities available | Key / access | Licence / terms | Deterministic? | Verdict for Station Atlas |
|---|---|---|---|---|---|
| **DB StaDa v2** (`apis.deutschebahn.com/db-api-marketplace/apis/station-data/v2/stations`) | category, priceCategory, hasWiFi, hasPublicFacilities, hasTravelCenter, hasDBLounge, hasRailwayMission, hasLostAndFound, hasTravelNecessities, hasLockerSystem, hasTaxiRank, hasCarRental, hasParking, hasBicycleParking, hasSteplessAccess, hasMobilityService, DBinformation/localServiceStaff availability, address, EVAs, RIL100 | API key (`DB-Client-ID`/`DB-Api-Key`); portal/product page 503 maintenance on 2026-12-30; unauth endpoint 401; docs previously note max 1 call/day/key for static data | **CC BY 4.0** | Yes, bulk JSON | **Primary spine.** Keep, but document flags as DB-reported/possibly stale; add source timestamps; reconcile with OpenStation/db.info. |
| **db.info station pages** (all `bahnhof.de/bahnhof-de/bahnhof/<Name>-<EVA>` redirect here; e.g. `/augsburg-hbf`) | Per-station indicator list: Toiletten, Fahrradparkhaus, Fahrradstellplätze, Parkplätze, Mietwagen, Taxi; cards/links: WLAN, Schließfächer, DB Reisezentrum, DB Lounge, Bahnhofsmission, Parken, Barrierefreiheit, Essen/einkaufen; per-facility opening hours (including 00:00–24:00); meta `bf:id` (DB station number), `bf:evaNumbers` (comma-separated EVAs); address, owner | Public HTML (Next.js SSR/RSC); `robots.txt` allows station pages, disallows `/api/*`, `/meldungen`, `/meldung`, `/en/alerts`; `sitemap.xml` 12,121 `<loc>` (~6,059 DE/EN station entries plus DE-only service pages; 6,169 non-en paths incl. services) | **No open-data licence.** `https://db.info/nutzungsbedingungen` §IV: use only for viewing, checking information, and using site functions; other use needs prior written consent; commercial copying/distribution/public reproduction **including automated extraction** prohibited without consent; no excessive load | Yes, HTML parse by slug (EVA-in-URL `X-<eva>` does **not** work: 404) | **Best validation/ground-truth reference, not a bulk import.** Use manually on a capped hub list, or obtain written permission first. Do not deploy a scraper. |
| **DB FaSta** (`/db-api-marketplace/apis/fasta/v2/facilities`, `/stations/{stationnumber}`) | Only operational status of **public elevators and escalators**: equipmentnumber, type (`ELEVATOR`/`ESCALATOR`), state (`ACTIVE`/`INACTIVE`/`UNKNOWN`), description, operator, coordinates, stationnumber | API key; product page 503 maintenance; unauth 401; spec via apis.guru (v2.1) | **CC BY 4.0** (per apis.guru info) | Yes, JSON | Only for elevator/escalator live status; **not** a toilet/WiFi/locker source. |
| **DB Reisezentren API (legacy `reisezentren/v1`)** | Travel centres: id, name, address, lat/lon, openingTimes, type | apis.guru lists old spec (`/reisezentren`, `/loc/...`, `/{id}`); product page 503; marketplace URI returns 404 "API not found" / 401 without key; old data.deutschebahn.com terms URL dead | No licence in old spec | No current endpoint | **Dead end currently**; useful only if DB restores it. |
| **DB OpenStation NeTEx + SIRI FM** (cross-ref `openstation-capabilities.md`) | NeTEx: **SanitaryEquipment (toilets/WC/restroom)**, lift/escalator/ramp/stair/travelator equipment, information desks, departure monitors, speakers, `ShelterEquipment`; real-time facility status via SIRI FM; no WiFi, lockers, outlets, sleeping or opening hours observed | Mobilithek no-auth offers (200); stable redirects `bahnhof.de/daten/netex` (307 → Mobilithek noauth), `/siri-lite/fm.xml` (301); NeTEx file HTTP 200 octet-stream | Data **CC0**, docs/code repo Apache 2.0 | Yes, XML/NeTEx | **Best deterministic open enrichment** for toilets/accessibility/lifts; match by StopPlace/EVA; preserve source timestamp; no WiFi/lockers. |
| **Bahn-Vorhersage** | Operational identifiers/transports only; no amenities | Public JSON 200 | ODbL | Yes | Not an amenity source. |
| **DELFI ZHV** | Stops/real-time passenger info; no facility/amenity fields; linked ZHV URL `/deutschlandweite-fahrgastinformation/zhv` returned **404**; root 200 | Public site | Not evaluated further | N/A | Not a source for amenities. |
| **Railway-Stations.org / RSAPI** | Station `id`, `title`, `lat`, `lon`, `shortCode`, `inactive`, `photos` only; no amenities | API 200 (8,593 DE stations) | Per-photo licences in API; MIT code | Yes for photos/IDs | Not an amenity source. |
| **Wikidata** | Berlin Hbf (Q1097) check: 77 properties incl. `P2846` wheelchair accessibility = Q24192067 ("wheelchair accessible"); **no** toilet/WiFi/locker/outlet/opening-hours claims observed | EntityData/SPARQL 200 | CC0 | Yes | Sparse supplementary cross-check only (wheelchair accessibility); no amenity import. |
| **OpenStreetMap / Overpass** | Station node/way tags (wheelchair, internet_access, opening_hours, toilets on station element or separate `amenity=toilets` POIs, bicycle_parking/parking) | Public Overpass API 200 (with UA); usage policy/rate limits | **ODbL**; attribution "© OpenStreetMap contributors"; share-alike for derived DB | Yes, but incomplete/community | Hints only, with provenance; not authoritative; see conflict at Augsburg. |
| **Traveller/community sites** | Free-form reports/photos of toilets, showers, lockers, waiting rooms, outlets, sleeping | Website-specific/ToS | Mostly no open licence | No | Leads/community reporting only. |
| **Warm sleep / outlets / toilet night availability** | No open dataset found in any source reviewed | — | — | — | **Community-only.** Leave null unless user-contributed; do not invent from opening hours or 24h flags. |

## 4. Verified examples and live checks (2026-12-30 UTC)

| Station (EVA) | StaDa JSON | Live official check | Outcome |
|---|---|---|---|
| **Augsburg Hbf (8000013)** | cat 1, price 2, `hasWifi=false`, `hasToilets=true`, `openingHours` 06:00–23:30 daily, `Lockers`, `Travel Center`, `Stepless Access: yes` | `https://www.bahnhof.de/bahnhof-de/bahnhof/Augsburg-Hbf-8000013` → 200 `https://db.info/augsburg-hbf`; `bf:id=220`, `bf:evaNumbers=8000013`; indicators `Fahrradparkhaus, Toiletten, Fahrradstellplätze`; **no WLAN card**; DB Reisezentrum card present; no Schließfächer card, `/augsburg-hbf/schliessfaecher` **404**; hours `06:00 – 23:30` | Confirms no WIFI@DB and hours; **stale `Lockers=true`**. OSM node 1058668074 (Augsburg Hauptbahnhof) has `internet_access=wlan`, `wheelchair=limited` — conflicts with DB (no WLAN). |
| **Hannover Hbf (8000152)** | cat 1, `hasWifi=true`, `openingHours` `00:00-23:59` all days, `isOpen24h` absent, **no Lockers** | `https://db.info/hannover-hbf` 200; WLAN card, Schließfächer card, multiple `00:00 – 24:00 Rund um die Uhr` hour entries, DB Lounge | **`isOpen24h` parser anomaly** and **stale locker false-negative**. |
| **Berlin Hauptbahnhof (8011160)** | cat 1, `hasWifi=true`, `hasToilets=true`, `isOpen24h=true`, `openingHours` 00:00–24:00, `Lockers`, `DB Lounge` | `https://db.info/berlin-hauptbahnhof` 200; `bf:id=1071`, `bf:evaNumbers=8089021,8098160,8011160,8089522` (multi-EVA!); WLAN, Schließfächer, DB Lounge, `00:00 – 24:00` | Agreement; shows EVA matching must accept any EVA in `bf:evaNumbers`, not only exact single match. |
| **Flughafen BER (8011201)** | cat 2, `hasWifi=false`, `hasToilets=true`, `Travel Center`, `Taxi`, `Travel Shop`, `Lost & Found`; `stationIdGER=8192` | `https://db.info/flughafen-ber` 200; `bf:id=8192`, `bf:evaNumbers=8089201,8011201`; indicators `Toiletten, Fahrradstellplätze, Mietwagen`; **no WLAN card**; no DB Reisezentrum card; no Taxi indicator | WLAN matches (no WIFI@DB); **`Travel Center`/`Taxi` conflict** — needs manual check. |
| **Bensheim (8000031)** | cat 4, `hasWifi=true`, `hasToilets=false`, `Travel Center` | `https://db.info/bensheim` 200; indicators `Fahrradstellplätze, Taxi`; **no WLAN card**; DB Reisezentrum card | **WiFi conflict** (only WLAN mismatch in 64 pages). |
| **Kassel Hbf (8000193)** | cat 2, `hasWifi=false`, `hasToilets=true`, `openingHours` 08:00–20:00, `Travel Center`, `Lockers` | `https://db.info/kassel-hbf` 200; `bf:id=3124`; no WLAN card; no DB Reisezentrum card; Schließfächer card present; mobile service `08:00 – 20:00` | Hours/WLAN/Lockers match; **`Travel Center=true` stale**. |
| **Berlin Alexanderplatz (8011155)** | cat 3, `hasWifi=true`, `hasToilets=true`, `Travel Center`, `Lockers`, `Taxi`, `Bike Parking` | `https://db.info/berlin-alexanderplatz` 200; `bf:evaNumbers=8089001,8011155`; WLAN/S-Bahn Kundenzentrum/Parken cards; indicators none | Matches WLAN; multiple conflicts on toilet/travel center/lockers/taxi/bike (StaDa true, page absent) — verify manually. |
| **Andernach (8000331)** | cat 3, `hasWifi=false`, `hasToilets=false`, `Travel Center`, `Parking`, `Bike Parking`, `Taxi`, `Stepless Access: partial` | `https://db.info/andernach` 200; indicators `Fahrradstellplätze, Parkplätze, Taxi`; no Reisezentrum card | Toilet/Parking/Bike/Taxi match; **Travel Center conflict**. |

Other live results:

- **WiFi count:** 64 distinct `db.info` station pages parsed for WLAN card vs `hasWifi`: 63 agreements, 1 conflict (Bensheim).
- **Stratified 22-station parse** (`https://db.info/<derived-slug>`, checked meta `bf:evaNumbers` matches JSON EVA): WLAN 21/22, toilets 20/22, travel centre 18/22, lockers 20/22, DB Lounge 22/22, bike 20/22, taxi 20/22, car rental 22/22, mission 22/22. Parking initially reported as mismatch when compared to card "Parken"; after using the indicator **`Parkplätze`** all sampled parking flags matched (some pages expose "Parken" detail card, others only the indicator). Use indicator list for boolean checks, cards for detail links.
- **`db.info` sitemap** `https://db.info/sitemap.xml` 200, 2.7 MB, 12,121 `<loc>` entries (~6,059 paired DE/EN station pages + DE-only service pages); broader than StaDa's 5,409 stations, so it may also be a lead source for missing stations.
- **`db.info` URL construction:** `https://www.bahnhof.de/bahnhof-de/bahnhof/<Name>-<EVA>` 200 redirects to slug; `https://db.info/X-<EVA>` **404**. Derive slug from name (expand ä/ö/ü→ae/oe/ue, ß→ss, drop parens, lowercase, hyphenate) and verify `<meta name="bf:evaNumbers">` contains the station EVA; handle collisions (notably multi-EVA stations and duplicate names).
- **DB API Marketplace:** `product/stada`, `product/open-station`, `product/fasta`, `product/reisezentren` all HTTP **503** maintenance on this check; StaDa/FaSta unauth endpoints **401 Invalid client id or secret**; Reisezentren URI **404** "API not found".
- **OpenStation:** docs repo 200 and README/NeTEx docs via raw GitHub 200; `https://bahnhof.de/daten/netex` → 307 Mobilithek noauth 200; `https://bahnhof.de/daten/siri-lite/fm.xml` → 301 200; Mobilithek NeTEx/SIRI offers 200. `NeTEx.md` documents `SanitaryEquipment` for "Toilet, WC, Restroom" as **newly published data** (with caveats about unlocalised equipment and non-public access spaces), plus lifts/escalators/ramps/stairs/info desks/shelters; **no WiFi, lockers, outlets or sleeping**. Example `examples/saarbruecken-hbf.netex.xml` contains 4 `SanitaryEquipment` elements.
- **OSM sample:** Overpass query around 28 sampled station coordinates returned 29 elements: `wheelchair` 28, `wikidata` 27, `internet_access` 4, `station` 8, **0 `toilets`/`toilet`, 0 `opening_hours`, 0 lockers, 0 bike/parking tags on station elements**. Separate POIs near Berlin Hbf include `amenity=toilets` ("WC Center Berlin-Hauptbahnhof", `opening_hours=24/7`, `fee=yes`, `wheelchair=yes`; "rail&fresh" 24/7; another `Mo-Su 05:30-23:00`, `fee=yes`), showing OSM can carry toilet/opening hours as POIs, but coverage is highly uneven and includes wrong/stale tags (Augsburg `internet_access=wlan`).
- **Wikidata:** Q1097 Berlin Hauptbahnhof has `P2846` wheelchair accessibility = Q24192067 ("wheelchair accessible"); no `P912` "has facility" or other amenity claims. Not useful for toilets/WiFi/lockers/outlets/sleep.
- **Railway-Stations.org:** `photoStationsByCountry/de` 200, 8,593 stations, station schema keys only `country,id,title,lat,lon,shortCode,inactive,photos`. No amenities.
- **DELFI:** root `https://www.delfi.de/` 200; `/deutschlandweite-fahrgastinformation/zhv` 404. No facility fields expected/observed.

## 5. Recommended deterministic enrichment and validation scripts

Priority order and scope:

1. **`tools/validate-amenities.ts` (offline invariants, add to existing `validate:stations` or new script):**
   - `isOpen24h` consistency: flag all-days `00:00-24:00` with false; flag `00:00-23:59` as suspicious (Hannover Hbf); treat 23:59 as 24h only if explicitly normalized, or normalize source hours during import and document.
   - `hasWifi=false` must not carry `wifiNotes`; `wifiNotes` must never mention `WIFIonICE`; keep `wifiHasLimit=null` unless operator known.
   - `hasToilets` note should say "Public facilities available" (source-faithful) or add a `toiletSource`/`amenitySource` field; validate 641 true/4,768 false against re-import diff budget.
   - Assert source provenance/timestamp fields once added; warn if `hasOutlets`/`hasWarmSleep`/`toiletsOpenAtNight` populated without `community` source.
   - Warn (not fail) on category-1/2 stations with missing `openingHours` (currently 3 cat-2) or `hasWifi=false` list changes.
2. **`tools/import-openstation-amenities.ts` (deterministic, official, preferred new source):**
   - Download Mobilithek NeTEx (no auth; stable redirects) on a monthly schedule; parse StopPlaces by EVA/DB station number; extract `SanitaryEquipment` (presence, type/accessibility attributes, location level/quay), lifts/escalators/ramps, information desk, shelter; write separate fields (`toilet_source='openstation'`, `toilet_verified_at`, `sanitary_equipment_count`, accessibility fields) instead of overwriting `hasToilets` silently.
   - Source precedence for toilets: OpenStation (fresh, structured, CC0) > db.info manual verification > StaDa `hasPublicFacilities`; keep raw source values and report conflicts. Do not infer night opening or free access unless attributes explicitly state it.
   - Cross-reference OpenStation finding for StopPlace ID/EVA matching details and SIRI FM status.
3. **`tools/check-station-detail-pages.ts` (on-demand validation only; not a production scraper):**
   - Maintain a small **golden sample** (top ~20–50 hubs, all 23 cat-1 + the documented conflicts: Augsburg, Hannover, Bensheim, Flughafen BER, Kassel, Andernach, Achim, Abensberg, Achern, Berlin Alexanderplatz).
   - Resolve `https://www.bahnhof.de/bahnhof-de/bahnhof/<Name>-<EVA>` or slugify name; fetch with polite rate limit; verify `<meta name="bf:evaNumbers">` contains EVA and `<meta name="bf:id">` matches DB station number; parse `[data-testid="indicators"]` and card links; map WLAN card, Toiletten/Fahrradparkhaus/Fahrradstellplätze/Parkplätze/Mietwagen/Taxi indicators, Schließfächer/DB Reisezentrum/DB Lounge/Bahnhofsmission cards, and facility hours.
   - Run quarterly/manual for validation and issue reports; cache fixtures offline; require explicit flag acknowledging `db.info` terms; **do not** crawl all 6,059 stations. Use only to flag stale StaDa flags or build a permission request to DB InfraGO.
   - If DB grants written permission, promote a capped, cached bulk job with attribution "DB InfraGO / db.info".
4. **`tools/enrich-osm-hints.ts` (optional, ODbL-compliant, evidence-only):**
   - Overpass queries by station coordinates/name; record nearest matching `railway=station` tags and nearby `amenity=toilets` POIs (≤150–200 m) with OSM IDs and timestamps as **hints** (`osm_wheelchair`, `osm_nearby_toilet_count`, `osm_internet_access_hint`), never as authoritative booleans; show attribution/ODbL notice; respect Overpass rate limits; refresh quarterly.
   - Do not derive `hasWifi` from OSM `internet_access` (Augsburg contradiction) or night toilets solely from nearby POI `opening_hours` without labelling as POI-based.
5. **`tools/import-reisezentren.ts` (deferred):** only if DB restores the Reisezentren API/product; use it for `hasTravelCenter` + opening hours. Until then, treat StaDa `hasTravelCenter` as stale-prone and validate via golden sample/community reports.
6. **Data-model/UI semantics (coordinate with schema/pipeline finding):**
   - Store **DB station number separately** from Railway-Stations.org id (`station_id_ger` is overloaded and 14 corrected stations diverge). Match keys: EVA primary (any EVA in `bf:evaNumbers`/StaDa `evaNumbers`), DB station number (`bf:id`, FaSta `stationnumber`, station plans), RIL100/DS100, coordinates as fallback ≤150–1,000 m.
   - Rename/relabel semantics in docs/UI: `hasPublicFacilities` → "public facilities" unless confirmed toilets; `isOpen24h` → "DB Information/local service hours 24h", not station access; `hasWifi` → "WIFI@DB (DB-managed) reported; partner WLAN may exist".
   - Add provenance fields for each amenity (`source`, `observed_at`, `url`) so StaDa/db.info/OpenStation/community values can coexist without overwriting human reports.
   - Keep `hasWarmSleep`, `hasOutlets`, `toiletsOpenAtNight` community-only; add structured community forms/verification rather than scraping.
7. **Schedule and attribution:**
   - StaDa: monthly refresh (product terms noted max 1 call/day/key; static data); retain CC BY 4.0 attribution and source URL per row.
   - OpenStation NeTEx: monthly (check Mobilithek offer metadata); SIRI FM only if real-time facility status is displayed (poll no faster than service needs).
   - FaSta: only if elevator/escalator live status feature is added; CC BY 4.0; otherwise skip.
   - Golden db.info checks: manual/quarterly after permission or as limited validation; no schedule without written consent.
   - OSM hints: quarterly if used; ODbL attribution and share-alike compliance.
   - Community reports: continuous moderation; highest value for outlets, warm sleep, toilet night availability, partner Wi-Fi/limits, station access hours.

## 6. Gaps, negatives, blockers and manual targets

- **Blockers:** DB API Marketplace is in maintenance (503) on 2026-12-30; no DB API key available here, so StaDa/FaSta/Reisezentren could not be re-fetched; db.info terms prohibit automated extraction without consent; OpenStation NeTEx full parse left to the OpenStation workstream (cross-reference).
- **Negative evidence (do not retry blindly):**
  - `https://developers.deutschebahn.com/db-api-marketplace/apis/product/{stada,fasta,reisezentren}` → 503 maintenance; unauth API endpoints → 401; Reisezentren marketplace URI → 404.
  - `https://db.info/X-<eva>` → 404; use station-name slug or bahnhof.de name-EVA URL.
  - `https://db.info/augsburg-hbf/schliessfaecher` → 404 (lockers removed/absent though StaDa says true).
  - `https://www.delfi.de/deutschlandweite-fahrgastinformation/zhv` → 404.
  - `https://data.deutschebahn.com/dataset/data-stationsdaten.html` → 404 (already documented; portal migrated).
  - `https://db.info/api/*` is disallowed by robots.txt and was not requested.
  - Wikidata has no toilet/WiFi/locker/outlet/opening-hours properties for Berlin Hbf; Railway-Stations.org has no amenity fields; OSM station elements in a 28-station sample had zero toilets/opening_hours/lockers.
- **Unresolved manual targets:** Bensheim WiFi conflict; Augsburg lockers (StaDa true vs db.info 404); Hannover lockers false negative; Flughafen BER travel centre/taxi conflict; Berlin Alexanderplatz toilet/locker/taxi/bike/travel-centre conflicts; Andernach/Achim/Abensberg/Achern travel-centre/locker stale flags; category-1/2 stations lacking `openingHours`; whether any partner WLAN exists at individual stations (Telekom/Mobyklick/RMV_WLAN) — only community/manual/DB-permission can answer.
- **Never infer:** `toiletsOpenAtNight` from `isOpen24h` or `openingHours` (info/staff hours only); `hasWarmSleep`/`hasOutlets` from station category or Travel Center; `wifiHasLimit` without operator; station building access 24/7 from `isOpen24h`.

## 7. Ledger events (JSONL, ready to merge into `docs/research/ledger.jsonl`)

```jsonl
{"date":"2026-12-30","project":"station-sv","kind":"data_audit","status":"complete","url":"tools/stations-latest.json","note":"5409 stations: hasWifi 147/5409; hasToilets 641/5409; openingHours 174/5409; isOpen24h 11; additionalInfo all 5409; no warmSleep/outlets/toiletNight/wifiHasLimit values; 266 category!=priceCategory"}
{"date":"2026-12-30","project":"station-sv","kind":"data_audit","status":"gap","url":"tools/stations-latest.json","note":"Category 1 (23): all have toilets/openHours/TravelCenter; Augsburg Hbf only cat1 hasWifi=false; Hannover Hbf openingHours 00:00-23:59 not flagged 24h; cat2 missing openingHours at Bietigheim-Bissingen, Plochingen, Berlin Potsdamer Platz; 45 Hbf stations lack openingHours"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://db.info/augsburg-hbf","note":"200 SSR page; bf:id=220, bf:evaNumbers=8000013; no WLAN card; indicators Fahrradparkhaus/Toiletten/Fahrradstellplaetze; DB Reisezentrum present; Schliessfaecher missing and /augsburg-hbf/schliessfaecher 404; hours 06:00-23:30; matches StaDa except Lockers"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://db.info/hannover-hbf","note":"200; WLAN card, Schliessfaecher card present though StaDa has no Lockers; page shows 00:00-24:00 24/7 hours while StaDa has 00:00-23:59 and isOpen24h absent"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://db.info/berlin-hauptbahnhof","note":"200; multi-EVA bf:evaNumbers=8089021,8098160,8011160,8089522; bf:id=1071; WLAN/Schliessfaecher/DB Lounge cards; matches StaDa"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"conflict","url":"https://db.info/bensheim","note":"StaDa hasWifi=true but db.info/bensheim has no WLAN card (sole WLAN mismatch among 64 sampled pages); manual verification needed"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"conflict","url":"https://db.info/flughafen-ber","note":"StaDa cat2 hasWifi=false matches no WLAN card; but StaDa Travel Center/Taxi true vs page no DB Reisezentrum card/no Taxi indicator; bf:evaNumbers=8089201,8011201 bf:id=8192"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://db.info/service/wlan","note":"DB says ~600 stations have WIFI@DB or partner offers (Telekom, Mobyklick, RMV_WLAN), +820 by 2028; WIFI@DB unlimited, partner can be limited (RMV_WLAN 30 min, Telekom 30 min); explains 147 StaDa hasWifi as DB-managed subset"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"restricted","url":"https://db.info/nutzungsbedingungen","note":"Terms section IV: site use limited to viewing/checking info/using functions; other use requires prior written consent; commercial reproduction/distribution including automated extraction prohibited; no open-data licence"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://db.info/sitemap.xml","note":"200, 12121 loc entries (~6059 DE/EN station pages); station pages allow EVA/slug validation; robots disallows /api/*, /meldungen, /meldung, /en/alerts"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"maintenance","url":"https://developers.deutschebahn.com/db-api-marketplace/apis/product/fasta","note":"503 maintenance; unauth fasta/v2/facilities 401; apis.guru spec v2.1: only ELEVATOR/ESCALATOR operational state/status, CC-BY 4.0"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"dead","url":"https://apis.deutschebahn.com/db-api-marketplace/apis/reisezentren/v1/reisezentren","note":"404 API not found; product/reisezentren 503; legacy apis.guru Reisezentren v1 spec only; no current endpoint"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://bahnhof.de/daten/netex","note":"307 redirect to Mobilithek noauth 200; NeTEx docs include SanitaryEquipment (toilet/WC/restroom, newly published) plus lifts/escalators/ramps/stairs/info desks/shelters; no WiFi/lockers/outlets/sleep; data CC0"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://overpass-api.de/api/interpreter","note":"OSM sample 28 stations/29 elements: wheelchair 28, wikidata 27, internet_access 4, 0 toilets/opening_hours/lockers/parking on station elements; ODbL; separate amenity=toilets POIs exist near Berlin Hbf (some 24/7 fee=yes)"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"conflict","url":"https://www.openstreetmap.org/node/1058668074","note":"Augsburg Hauptbahnhof OSM node has internet_access=wlan while StaDa hasWifi=false and db.info/augsburg-hbf has no WLAN card; OSM not authoritative for WiFi"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://www.wikidata.org/wiki/Q1097","note":"Berlin Hbf has P2846 wheelchair accessibility=Q24192067 (wheelchair accessible); no toilet/WiFi/locker/outlet/opening-hours claims; Wikidata CC0, sparse"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"ok","url":"https://api.railway-stations.org/photoStationsByCountry/de","note":"8593 DE stations; station schema only country/id/title/lat/lon/shortCode/inactive/photos; no amenity fields"}
{"date":"2026-12-30","project":"station-sv","kind":"negative","status":"dead","url":"https://db.info/X-8000013","note":"EVA-only slug URL 404; use station-name slug or bahnhof.de/bahnhof-de/bahnhof/<Name>-<EVA> redirect; always verify bf:evaNumbers"}
{"date":"2026-12-30","project":"station-sv","kind":"negative","status":"dead","url":"https://www.delfi.de/deutschlandweite-fahrgastinformation/zhv","note":"404 on ZHV path; DELFI root 200; DELFI ZHV not a station amenity source"}
{"date":"2026-12-30","project":"station-sv","kind":"negative","status":"not_found","url":"https://db.info/augsburg-hbf/schliessfaecher","note":"404 while StaDa additionalInfo has Lockers; old lockers may be removed and flag stale"}
{"date":"2026-12-30","project":"station-sv","kind":"lead","status":"open","url":"https://db.info/sitemap.xml","note":"Sitemap covers ~6059 station pages vs 5409 StaDa rows; candidate lead for stations missing from StaDa (respect terms; no bulk scrape)"}
```
