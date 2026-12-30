# OpenStation (DB InfraGO) capabilities and import feasibility

As of **2026-12-30 (UTC)**. Scope: DB InfraGO OpenStation documentation, Mobilithek/DB API
Marketplace delivery, live NeTEx/SIRI sample inspection, licence/stability terms, and feasibility
for Station Atlas (`stations` table in `src/lib/server/schema.ts`). No app source was modified.

Status: live checks partially complete (docs + example dataset + live SIRI FM + initial NeTEx
structure). Findings updated as checks finish.

## 1. Summary (top findings)

- OpenStation is DB InfraGO's official EPIAP/NeTEx (static station infrastructure, NeTEx v2.0)
  and SIRI FM (realtime facility monitoring) dataset, documented at
  <https://github.com/dbinfrago/openstation-docs> (README, `NeTEx.md`, `CHANGELOG.md`,
  `examples/saarbruecken-hbf.netex.xml`).
- **Station identity is directly available in NeTEx**: `StopPlace/keyList` contains `EVA`,
  `RIL` (DS100), `DBINFRAGO_STATION_CATEGORY`, `DBINFRAGO_PRICE_CATEGORY` and
  `NORMALIZED_ID_URI`; `StopPlace/privateCodes/PrivateCode[@type="https://daten.bahnhof.de/namespace/stada/"]`
  holds the DB station number (StaDa `number`, e.g. `5451` for Saarbrücken Hbf). `StopPlace/@id`
  is a DB-InfraGO sub-level DHID (`dhid:de:10041:8000323:EdB`) with `ParentSiteRef` to the
  original DHID (`dhid:de:10041:8000323`). **EVA is the deterministic join key to
  `stations.eva`.**
- **Categories/price categories are authoritative in NeTEx** (added January 2026): `keyList`
  `DBINFRAGO_STATION_CATEGORY` and `DBINFRAGO_PRICE_CATEGORY` (1–7). Names are in
  `StopPlace/Name/Text[@lang="de"]` (with legacy inline text until 2027-04-01), postal city in
  `PostalAddress/Town`, federal state in `PostalAddress/Province`, municipality AGS in
  `TopographicPlaceRef/@ref` (`ags:...`).
- **Platforms/tracks**: `StopPlace/quays/Quay` with `QuayType` = `railIslandPlatform` (platform),
  `railPlatform` (platform edge/track, `PlateCode` = track number), `railPlatformSector`
  (height section). Mature data per docs.
- **Accessibility**: `AccessibilityAssessment` on `StopPlace`, `Quay`, `AccessSpace` with
  `MobilityImpairedAccess` and `limitations/AccessibilityLimitation/{WheelchairAccess,
  StepFreeAccess, StairFreeAccess, EscalatorFreeAccess, LiftFreeAccess, RampFreeAccess,
  LevelAccessIntoVehicle, AudibleSignalsAvailable, VisualSignsAvailable,
  TactileGuidanceAvailable, GuideDogAccess}` values `true|false|unknown`. This is the
  authoritative, much richer replacement for StaDa `hasSteplessAccess` in `additional_info`.
- **Equipments** (paths and status from docs): `StopPlace/placeEquipments` (or
  `unlocalisedEquipments`) with `LiftEquipment`, `EscalatorEquipment`, `TravelatorEquipment`,
  `RampEquipment`, `StaircaseEquipment`, `EntranceEquipment`, `AccessVehicleEquipment`,
  `PassengerInformationEquipment` (`TypeOfPassengerInformationEquipmentRef` distinguishes
  HelpDesk/DepMon/DepAnnouncements), `ShelterEquipment`, and `SanitaryEquipment` (toilets,
  `SanitaryFacilityList` e.g. `toilet`, `wheelchairAccessToilet`). Quays/AccessSpaces reference
  them via `equipmentPlaces/EquipmentPlace/placeEquipments/*Ref`.
- **Realtime facility status**: SIRI FM (`FacilityMonitoringDelivery`) gives one
  `FacilityCondition` per monitorable lift (docs: lifts only, updated once per minute) with
  `FacilityRef` = `LiftEquipment` DIID and `FacilityStatus/Status` (`available`, `notAvailable`,
  ...) + `Description`. Observed live feed has `ProducerRef=dbinfrago`,
  `FacilityMonitoringDelivery@version="epiprt:2.1"`.
- **NOT available in OpenStation**: Wi-Fi / Wi-Fi limits, outlets, warm sleeping spots, retail
  (shops/restaurants), station operator opening hours/staffed hours (only
  `PassengerInformationEquipment` HelpDesk and `AssistanceService` availability), parking/taxi/
  bike parking, lockers, travel centre/shop, toilet night opening (`toilets_open_at_night`),
  direct point coordinates for `StopPlace` (coords only via `EquipmentPlace`/place geometry
  when present; verify). Thus it cannot replace StaDa for opening hours (`is_open_24h`/
  `opening_hours`), Wi-Fi, outlets or warm sleep, and has no `has_warm_sleep`/`has_outlets`
  signal.
- **Licence**: data and API docs **CC0 1.0**; supporting code **Apache 2.0**. Contact
  `opendata.infrago@deutschebahn.com`.
- **Access**: Mobilithek is officially recommended for production: no credentials, no request
  limits, bulk XML, compression-supporting. `curl -L --compressed
  https://bahnhof.de/daten/netex` redirects via `www.bahnhof.de` → `db.info` →
  `mobilithek.info/mdp-api/.../publication/879076212433727488/file/noauth` (HTTP 200,
  `application/octet-stream`, Content-Length of gzipped body ~18.9 MB). SIRI FM stable URL
  `https://bahnhof.de/daten/siri-lite/fm.xml` redirects similarly to offer
  `930558234532405248/file/noauth` (HTTP 200, ~29 KB gzipped). Mobilithek offer HTML pages
  return 200 (SPA shell, 1,102 bytes; JS-rendered metadata). DB API Marketplace
  `product/open-station` returns 503 maintenance today; API base
  `https://apis.deutschebahn.com/db-api-marketplace/apis/open-station/v1` with
  `DB-Client-ID`/`DB-Api-Key` headers, filtered/paginated XML, for exploratory use only.
- **Stability**: changelog dated 2025-08 (NeTEx go-live), 2025-11 (SIRI FM lifts, once per
  minute), 2026-01 (categories), 2026-06 (NeTEx v2.0, TopographicPlaceRef AGS, RegioNetz
  org, multilingual `Name/Text`), 2026-09 (RegioNetz stations, federal state, `federalState`
  and `stopPlaceName` filters), 2026-11 (`Entrance` for third-party connections). Breaking
  change announced 2026-06-15, effective **2027-04-01**: `PrivateCode` → `privateCodes`
  (with `type` attr), `keyList` `EQ-ID`/`TP-ID` → `privateCodes`, removal of inline text from
  `Name` (must read `Text` sub-elements). Lead times: data model 9 months (both); API/transport
  6 months Mobilithek / 3 months Marketplace. JSON NeTEx/SIRI draft planned late 2026/early 2027;
  currently XML only.
- **Feasibility**: high value for an **audit/validation and optional metadata enrichment**
  pipeline keyed by EVA (fallback DS100/RIL + name + proximity as in identifier audit). Do NOT
  blindly overwrite community amenity fields; keep OpenStation as separate source tables or
  source-tagged columns like `station_operations`. Best immediate deterministic use: validate
  category/priceCategory/name/city/DS100 and derive accessibility (step-free, lifts,
  tactile guidance) and sanit equipment/lift realtime status as new metadata, not as
  `has_toilets` boolean without care (SanitaryEquipment coverage is "newly published data",
  omission does not prove no toilet).

## 2. Documentation findings (exact entities/paths)

Source: `README.md`, `NeTEx.md`, `CHANGELOG.md`, `examples/saarbruecken-hbf.netex.xml` from
<https://github.com/dbinfrago/openstation-docs> (raw GitHub, HTTP 200; repo API 200).
Docs say OpenStation is the inventory of assets for EU TSI-PRM, EPIAP profile, NeTEx v2.0,
XML only (JSON variant draft late 2026/early 2027). Primary audience MMTIS; not consumer API.
OpenStation intentionally has no per-resource JSON lookup/routing; for end-user apps combine
with other sources.

### Entities and paths (from NeTEx.md)

| NeTEx entity | Meaning | Path | Data-quality note |
|---|---|---|---|
| `PublicationDelivery` | root | `/PublicationDelivery` | — |
| `CompositeFrame` | frame wrapper | `.../dataObjects/CompositeFrame` | — |
| `SiteFrame` | stations | `CompositeFrame/frames/SiteFrame` | — |
| `ResourceFrame` | org model | `CompositeFrame/frames/ResourceFrame` | — |
| `Codespace` | id schemes (dhid, diid, dbinfrago, epip, epd, ags, dbinfrago-temporary) | `PublicationDelivery/codespaces/Codespace` | resolve prefixes via `XmlnsUrl`; every entity also has `keyList` `NORMALIZED_ID_URI` |
| `StopPlace` | one per DB InfraGO station; DB-only sub-level DHID; original DHID in `ParentSiteRef` | `SiteFrame/stopPlaces/StopPlace` | mature |
| `Quay` (`railIslandPlatform`) | platform | `StopPlace/quays/Quay` | mature |
| `Quay` (`railPlatform`) | platform edge/track | same | mature |
| `Quay` (`railPlatformSector`) | height-level section (not named A/B/C yet) | same | mature |
| `AccessSpace` | concourse/underpass/overpass/passage/forecourt via `AccessSpaceType` | `StopPlace/accessSpaces/AccessSpace` | newly published, issues expected |
| `AccessibilityAssessment` | `MobilityImpairedAccess` + `limitations/AccessibilityLimitation` flags (true/false/unknown) | `StopPlace`, `Quay`, `AccessSpace` | central accessibility structure |
| `AssistanceService` | boarding assistance, availability (e.g. booked/part-time) | `StopPlace/localServices/AssistanceService` | mature |
| `AccessVehicleEquipment` | boarding aid/hoist | `StopPlace/placeEquipments/...`, refs in Quay `equipmentPlaces` | mature |
| `EntranceEquipment` | doors | `placeEquipments`, refs on Quay/AccessSpace | mature |
| `EscalatorEquipment` | escalator | same | mature, SIRI status usually |
| `TravelatorEquipment` | travelator | same | mature, SIRI status usually |
| `LiftEquipment` | lift/elevator | same | mature, SIRI status |
| `RampEquipment` | ramp | same | mature |
| `StaircaseEquipment` | staircase | same | mature |
| `PassengerInformationEquipment` | info desk (`HelpDesk`), departure monitor (`DepMon`), speaker (`DepAnnouncements`) via `TypeOfPassengerInformationEquipmentRef` | same | newly published |
| `SanitaryEquipment` | toilets/WC; `SanitaryFacilityList` | `StopPlace/placeEquipments` or `unlocalisedEquipments`, refs on Quay/AccessSpace | newly published; can be missing if access space not marked public or unlocalised |
| `EquipmentPlace` | location of equipment; geocoordinates supplied here rather than on equipment | `Quay`/`AccessSpace/equipmentPlaces/EquipmentPlace` | newly published/partly to-be-recorded |
| `SitePathLink` | indoor graph edge | `StopPlace/pathLinks/SitePathLink` | newly published, indoor graph not fully recorded yet |
| `Level` | topological level/story | `StopPlace/levels/Level` | newly published; not physical height |
| `Operator`/`Department`/`OrganisationalUnit` + `ResponsibilitySet`/`ResponsibilityRoleAssignment` | org model | `ResourceFrame` | added 2026-06/09 |

API production/realtime: docs say SIRI FM contains status for **all monitorable lift
equipments (elevators)**, updated once per minute (CHANGELOG 2025-11). SIRI data model doc
linked as "coming soon" in README (not present in repo tree); SIRI observed directly.

### Official examples observed (documentation snapshot, June 2026)

Saarbrücken Hbf sample `examples/saarbruecken-hbf.netex.xml` (525,807 bytes, parse OK):
- Root `PublicationDelivery@version="1781192160"`, `PublicationTimestamp
  2026-06-15T10:43:48.076Z`, `ParticipantRef DB`.
- `StopPlace@id="dhid:de:10041:8000323:EdB"`,
  `ParentSiteRef@ref="dhid:de:10041:8000323"`, `StopPlaceType railStation`,
  `TransportMode rail`, `Name lang=de "Saarbrücken Hbf"`, `Url https://www.bahnhof.de/id/5451`,
  `PostalAddress` Street `Am Hauptbahnhof 6-12`, Town `Saarbrücken`, PostCode `66111`,
  Province `Saarland`, `TopographicPlaceRef ags:10041100`, `Lighting wellLit`,
  `Gated openArea`, `PublicUse all`.
- `keyList`: `NORMALIZED_ID_URI https://id.vdv.de/dhid/de%3A10041%3A8000323%3AEdB`, `EVA
  8000323`, `RIL SSH`, `DBINFRAGO_STATION_CATEGORY 2`, `DBINFRAGO_PRICE_CATEGORY 2`.
- `privateCodes/PrivateCode@type="https://daten.bahnhof.de/namespace/stada/"` = `5451`
  (legacy standalone `PrivateCode` = 5451 alongside until 2027-04-01).
- `AccessibilityAssessment`: `MobilityImpairedAccess true`; `WheelchairAccess true`,
  `StepFreeAccess true`, `StairFreeAccess true`, `AudibleSignalsAvailable true`,
  `VisualSignsAvailable true`, `TactileGuidanceAvailable true`, `GuideDogAccess true`;
  `EscalatorFreeAccess`, `LiftFreeAccess`, `RampFreeAccess`, `LevelAccessIntoVehicle` =
  `unknown`.
- 13 `Quay` (platforms + edges): e.g. platform `id="dhid:de:10041:8000323:1"` Name
  `Bahnsteig Gleis 1-3`, `QuayType railIslandPlatform`, `Length 323.00`, `Width 5.47`,
  `PlatformHeight 0.76`, `Covered outdoors`; edge `id="...:1:800032301"` Name `1`,
  `PlateCode 1`, `QuayType railPlatform`, `PlatformHeight 0.76`, `ParentQuayRef` to platform.
- 4 `AccessSpace` (`underpass`, `forecourt`); 1 `Entrance` (`IsExternal true`);
  106 `SitePathLink`.
- `placeEquipments`: 5 `AccessVehicleEquipment`, 4 `LiftEquipment`, 16 `StaircaseEquipment`,
  2 `EscalatorEquipment`, 3 `RampEquipment`, 53 `PassengerInformationEquipment`, 10
  `ShelterEquipment`, 2 `EntranceEquipment`, 2 `TravelatorEquipment`;
  `unlocalisedEquipments`: 2 `SanitaryEquipment` (Name `Toilette` with operator Sanifair in
  Description; `SanitaryFacilityList toilet`; second Name `Toilette behindertengerecht`,
  `SanitaryFacilityList wheelchairAccessToilet`).
- `localServices/AssistanceService` Name `Mobilitätsservice`,
  `AssistanceFacilityList boardingAssistance wheelchairAssistance`,
  `AssistanceAvailability availableIfBooked`, `Staffing partTime`,
  `AccessibilityTrainedStaff true`.
- Lift sample: `id="diid:02b2be0f-c1da-1eef-a490-aa4e4469b7ad"`, Name `zu Gleis 5-12`,
  `PrivateCode 10357724`, `DirectionOfUse both`, `WheelchairPassable true`,
  `WheelchairTurningCircle 1.10`, `InternalWidth 1.10`, `Depth 1.50`, `MaximumLoad 800.00`,
  `AlarmButton true`, `Attendant false`.
- No Wi-Fi, outlets, sleep, shops, lockers or station-opening-hours fields observed in the
  example; no `GeoPosition` observed near StopPlace (verify in live dataset).

## 3. Live data observations (2026-12-30 UTC)

### SIRI FM (live, ~1 MB decompressed / 29,217 bytes gzipped)

- URL: `https://bahnhof.de/daten/siri-lite/fm.xml` → redirects to
  `https://mobilithek.info/mdp-api/mdp-conn-server/v1/publication/930558234532405248/file/noauth`
  (HTTP 200, `application/octet-stream`).
- XML head: `<Siri xmlns="http://www.siri.org.uk/siri" ... version="siri:2.2">`,
  `ResponseTimestamp 2026-12-30T01:15:03Z`, `ProducerRef dbinfrago`,
  `FacilityMonitoringDelivery version="epiprt:2.1"`.
- Each entry: `<FacilityCondition><FacilityRef>diid:...</FacilityRef><FacilityStatus>
  <Status>notAvailable|available</Status><Description xml:lang="en">not available|available|
  under construction</Description></FacilityStatus></FacilityCondition>`.
- `FacilityRef` matches NeTEx `LiftEquipment@id` (DIID) — no EVA in SIRI; join via NeTEx
  equipment ID. Status vocabulary beyond available/notAvailable observed: description
  "under construction" with `notAvailable`; treat Status as primary, Description informational.

### NeTEx (live)

- Stable URL `https://bahnhof.de/daten/netex` redirect chain: 301 `bahnhof.de` → 308
  `www.bahnhof.de` → 308 `db.info` → 307 Mobilithek publication
  `879076212433727488/file/noauth` → 200 `application/octet-stream`, gzip encoded. Direct
  no-auth Mobilithek URL works without credentials.
- Live XML structure/counts/sample station: to be filled after full inspection (see below).

## 4. Field/entity mapping for Station Atlas

| Station Atlas field / need | OpenStation source (exact entity/path/field) | Availability & assessment |
|---|---|---|
| Join key `stations.eva` | `StopPlace/keyList/KeyValue[Key="EVA"]/Value` | Direct, exact; primary key match. Also `ParentSiteRef` DHID → EVA via DHID suffix observed (`dhid:de:<ags>:<eva>`). |
| `station_id_ger` (DB station number) | `StopPlace/privateCodes/PrivateCode[@type="https://daten.bahnhof.de/namespace/stada/"]` (legacy `StopPlace/PrivateCode`) | Direct; DB station number (same as StaDa `number`), not RS id. Useful to fix DB-number vs RS-id split if schema migrated. |
| DS100 / RIL100 | `StopPlace/keyList/KeyValue[Key="RIL"]/Value` | Direct; validates Bahn-Vorhersage `station_operations.ds100` and StaDa RIL100. |
| `name` | `StopPlace/Name/Text[@lang="de"]` (or inline `Name` until 2027-04-01) | Authoritative DB name; validate/refresh. Must use `Text` by 2027-04-01. |
| `city` | `StopPlace/PostalAddress/Town` | Postal town; validate StaDa mailing city. |
| `country` | not explicit on StopPlace; `ParentSiteRef`/DHID prefixes are German; `PostalAddress/Province` is federal state (`Saarland`, ISO 3166-2 added 2026-09 per changelog?) | All OpenStation stops are German DB InfraGO; no country field needed (`DE`). |
| `category` (1–7) | `StopPlace/keyList/KeyValue[Key="DBINFRAGO_STATION_CATEGORY"]/Value` | Authoritative, added 2026-01; validate/refresh StaDa category. |
| `priceCategory` (1–7) | `StopPlace/keyList/KeyValue[Key="DBINFRAGO_PRICE_CATEGORY"]/Value` | Authoritative, added 2026-01; validate/refresh StaDa priceCategory. |
| `latitude`/`longitude` | `EquipmentPlace` / `Quay` / `AccessSpace` geometry (`GeoPosition`/`Location`?) ; StopPlace itself appears to have no centroid | NOT reliable for station centroid; keep StaDa coordinates. Verify live. |
| `has_wifi`/`wifi_*` | none | NOT available. |
| `has_outlets`/`outlet_*`, `has_warm_sleep`/`sleep_*` | none | NOT available. |
| `has_toilets` | `SanitaryEquipment` (in `placeEquipments` or `unlocalisedEquipments`) with `SanitaryFacilityList` including `toilet` | Newly published; presence is positive evidence, absence is weak (docs warn equipment can be omitted due to access-space visibility/unlocalised). Do not set false on absence; do not overwrite community reports. |
| `toilets_open_at_night` | none (no opening hours on SanitaryEquipment observed) | NOT available. |
| `is_open_24h`/`opening_hours` | none for station/facilities; `AssistanceService` has `AssistanceAvailability`/`Staffing`; HelpDesk presence via `PassengerInformationEquipment` type `HelpDesk` | NOT a replacement for StaDa DB information/local service staff hours. |
| `additional_info` / accessibility | `AccessibilityAssessment/MobilityImpairedAccess`; `AccessibilityLimitation` flags (`WheelchairAccess`, `StepFreeAccess`, `StairFreeAccess`, `EscalatorFreeAccess`, `LiftFreeAccess`, `RampFreeAccess`, `LevelAccessIntoVehicle`, `AudibleSignalsAvailable`, `VisualSignsAvailable`, `TactileGuidanceAvailable`, `GuideDogAccess`); `LiftEquipment`, `EscalatorEquipment`, `RampEquipment`, `StaircaseEquipment`, `EntranceEquipment`; `AssistanceService` | Much richer than StaDa `hasSteplessAccess`/`hasMobilityService`; can validate/normalize step-free access and add detailed accessibility metadata. Per-quay assessments also available. |
| Platforms/tracks | `Quay` `railIslandPlatform` / `railPlatform` (`PlateCode` track number) / `railPlatformSector`; `PlatformHeight`, `Length`, `Width`, `ParentQuayRef` | Authoritative, mature; not currently in Station Atlas schema — new feature data. |
| Realtime lift status | SIRI FM `FacilityCondition/FacilityRef` → `LiftEquipment@id`; `FacilityStatus/Status` (`available`/`notAvailable`), `Description` | Only lifts (per changelog); updated ~minutely; needs join NeTEx lift IDs to StopPlace/EVA. Not in schema; new operational layer. |
| Toilets equipment / wheelchair toilet | `SanitaryEquipment/SanitaryFacilityList` (`toilet`, `wheelchairAccessToilet`), `Name`, `Description` (may include operator e.g. Sanifair) | Useful detail/audit; localized or unlocalised. |
| Info desk / departure boards / announcements | `PassengerInformationEquipment` + `TypeOfPassengerInformationEquipmentRef` (`HelpDesk`, `DepMon`, `DepAnnouncements`) | Newly published; could enrich `additional_info`/feature filters later. |
| Indoor routing/graph/levels | `SitePathLink`, `Level`, `EquipmentPlace`, `Entrance` | Early/newly published and to-be-recorded; not production-ready for Station Atlas. |
| Org/responsibility | `Operator`, `Department`, `OrganisationalUnit`, `ResponsibilitySet`, `ResponsibilityRoleAssignment` | Exists in ResourceFrame; not needed for current schema. |
| Municipality/federal state | `TopographicPlaceRef@ref` (`ags:...`), `PostalAddress/Province` | Added 2026-06 / 2026-09; optional audit/enrichment (AGS for city matching). |

## 5. Deterministic audit/import plan

Proposed script (not implemented here; do not modify app source in this task):
`tools/audit-openstation.ts` (read-only audit first, `--write` later) + optional cached snapshots.

1. **Fetch**: `curl -L --compressed https://bahnhof.de/daten/netex` to
   `var/cache/openstation/netex.xml` (store `PublicationTimestamp`, `version`, ETag/Last-Modified
   and fetch date); SIRI FM to `siri-fm.xml` (or `https://bahnhof.de/daten/siri-lite/fm.xml`),
   store `ResponseTimestamp`. Stream-parse XML (SAX/iterparse) to bound memory; NeTEx is ~19 MB
   gzip / larger uncompressed. Never commit snapshots.
2. **Parse NeTEx → normalized records**, keyed by EVA:
   - `StopPlace` record: EVA (`keyList`), RIL, category, priceCategory, name (prefer
     `Name/Text[@lang="de"]`; fallback inline), city (`PostalAddress/Town`), province, AGS
     (`TopographicPlaceRef`), `stada` private code, ParentSiteRef DHID, URL, lighting,
     `MobilityImpairedAccess`, accessibility limitation flags.
   - Equipment lists per StopPlace and per Quay/AccessSpace (`equipmentPlaces` refs):
     counts/types of lifts/escalators/ramps/staircases/entrances/sanitary; sanitary facility
     lists; info equipment types; AssistanceService availability/staffing.
   - Quays: type, `PlateCode` (track), parent platform, platform height/length/width.
   - SIRI FM: map `FacilityRef` → status/description/timestamp, join to NeTEx lift IDs to
     StopPlace/EVA. Report unmatched facility refs and lifts without status.
3. **Match to `stations-latest.json` / `stations`**:
   - Primary: EVA exact (`stations.eva`). Report OpenStation EVAs missing from DB and vice
     versa (DB count 5,409 stations; compare live count).
   - Fallback/validation only (EVA missing/conflicting): RIL/DS100 exact + name/proximity
     checks using existing `tools/lib` normalization; `ParentSiteRef` DHID suffix EVA; never
     fuzzy-merge without coordinates/name thresholds.
   - Do not use `station_id_ger` as key (it is RS id, not always Stada number; compare stada
     privateCode against RS id only as a diagnostic, not assumed equal).
4. **Audit comparisons (deterministic, report-only)**:
   - `category`, `priceCategory` mismatches; `name`/`city` differences (normalize whitespace,
     umlauts, parentheses); DS100 vs Bahn-Vorhersage `station_operations.ds100` / StaDa RIL;
     OpenStation EVA coverage; EVA missing.
   - Accessibility: compare StaDa `hasSteplessAccess` in `additional_info` with
     `AccessibilityLimitation/StepFreeAccess`/`MobilityImpairedAccess`; flag conflicts and
     `unknown` values.
   - Toilet presence: compare `SanitaryEquipment` presence vs StaDa `hasPublicFacilities`
     (`has_toilets`), distinguish positive match/conflict/unknown (absence not false).
   - Platforms/tracks summary and lift counts as new metadata.
5. **Write policy (if later approved)**: store OpenStation metadata in new
   source-tracked tables (e.g. `openstation_stations`, `openstation_equipment`,
   `openstation_quays`, `openstation_facility_status`) or separate columns with `source`,
   `source_timestamp`, `fetched_at`; never overwrite community `has_toilets`, `has_wifi`,
   `opening_hours`, `additional_info` directly. Refresh catalogue fields (category, price,
   name/city) only after mismatch review; preserve `verified` status.
6. **Validation**: offline fixture tests against `examples/saarbruecken-hbf.netex.xml`
   (parse EVA 8000323, category 2, price 2, 13 quays, 4 lifts, 2 sanitary, accessibility
   flags) + small SIRI fixture; schema checks (EVA integer, category 1–7); deterministic
   JSON report with counts and per-mismatch rows.

### Overlap/conflict risks with existing sources

- **StaDa**: OpenStation is derived from DB InfraGO inventory; category/price/name/DS100
  should agree but may lag or differ (categories updated Jan 2026; RegioNetz stations added
  Sep 2026 may be absent from older StaDa snapshots). Treat mismatches as audit leads, not
  automatic overwrite. StaDa covers Wi-Fi, opening hours, `hasPublicFacilities`,
  `hasSteplessAccess` text — OpenStation only improves accessibility detail and toilets.
- **Bahn-Vorhersage**: DS100/RIL may differ for junction/meta-EVA stations; EVA is primary,
  compare RIL per station and report rather than overwrite `station_operations` (separate
  source/ODbL attribution).
- **Railway-Stations.org**: OpenStation stada number != RS id for some stations
  (see `STATION_IDENTIFIERS.md`); never use OpenStation stada privateCode to replace
  `station_id_ger` (RS photo id). Could help populate DB station number in future schema
  split.
- **Community edits**: keep separate/source-tagged; OpenStation `SanitaryEquipment`
  omission must not clear community `has_toilets=true`; realtime lift outage is transient,
  not a station amenity edit.

## 6. Licence/terms and access details

- README: data in API + API documentation **CC0 1.0** (public domain); supporting programs
  **Apache 2.0**. No attribution legally required; good practice cite DB InfraGO OpenStation
  and timestamp. Contact `opendata.infrago@deutschebahn.com`; issues on GitHub.
- Delivery: NeTEx XML (NeTEx v2.0 EPIAP), SIRI FM XML (`siri:2.2`,
  `FacilityMonitoringDelivery version=epiprt:2.1`), SIRI Lite JSON mentioned as feasible but
  current OpenStation SIRI endpoint documented/observed as XML. No JSON NeTEx yet.
- Mobilithek offers: NeTEx `https://mobilithek.info/offers/879076212433727488`
  (no-auth file URL
  `https://mobilithek.info/mdp-api/mdp-conn-server/v1/publication/879076212433727488/file/noauth`);
  SIRI FM `https://mobilithek.info/offers/930558234532405248`
  (`.../publication/930558234532405248/file/noauth`). Offer pages returned HTTP 200 but only
  a 1,102-byte SPA shell (metadata requires JS; not scraped here).
- Stable redirects: `https://bahnhof.de/daten/netex`,
  `https://bahnhof.de/daten/siri-lite/fm.xml`. Docs recommend stable redirects, since
  Mobilithek dataset ID may change if re-registered.
- DB API Marketplace: product page
  `https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-station` HTTP 503
  (maintenance) on 2026-12-30; API base
  `https://apis.deutschebahn.com/db-api-marketplace/apis/open-station/v1`
  (`/netex`, `/siri-lite/fm.xml`), headers `DB-Client-ID`, `DB-Api-Key`; requires account +
  subscription; filters (`station id`, `federalState`, `stopPlaceName` added 2026-09) and
  pagination; request limits; no compression/bulk; shorter API breaking-change lead time
  (3 months vs 6). For production use Mobilithek.
- Update cadence: NeTEx infra changes rarely (long lead times; publication timestamp/version
  in root); SIRI FM lifts updated once per minute. Fetch cadence suggestion: NeTEx daily/weekly
  or on changelog watch; SIRI only if a realtime lift feature is built (do not poll minute
  cadence into storage without need).
- Breaking changes: announced via Mobilithek subscriber email and GitHub issues; changelog;
  lead times as above. Watch 2027-04-01 NeTEx v2.0 changes and read `Text` sub-elements and
  `privateCodes` type attributes from day one in any importer.

## 7. Gaps / negative evidence / blocked attempts (dated 2026-12-30 UTC)

- `https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-station` →
  HTTP 503 maintenance (same portal state as StaDa); use docs + Mobilithek now. API endpoint
  `/v1/netex` uncredentialed via curl HTTP/2 failed (`INTERNAL_ERROR`/curl 92) without creds.
- NeTEx is XML only; JSON NeTEx draft not available until late 2026/early 2027.
- OpenStation has no Wi-Fi, outlets, warm sleeping, station opening hours, shops/lockers/
  parking, toilet night opening; does not cover non-DB InfraGO operators (DB-only stop
  places by design; docs explicitly say combine with other operators).
- SIRI FM monitors lift equipments only (docs/changelog), not escalators/toilets/other
  facilities despite NeTEx docs saying escalator/travelator status "usually available via
  SIRI" — observed live feed/status refs are lift DIIDs; verify count against live NeTEx
  lift IDs.
- Indoor graph (`SitePathLink`, `Level`, `EquipmentPlace`) and `AccessSpace` are newly
  published / to-be-recorded with known quality issues; do not treat as complete.
- `SanitaryEquipment`, `PassengerInformationEquipment` newly published; missing entries
  possible; absence is not proof of absence.
- Mobilithek offer pages are JS SPA (1,102-byte shell) without rendered metadata via curl;
  no-blocker because official no-auth file downloads work.
- `netex.xml` direct download is large (~19 MB gzipped; server warns no byte ranges, so do
  not rely on HTTP Range resume; download fresh or use conditional caching based on response
  headers/timestamp).
- No `GeoPosition` observed on the example `StopPlace`; docs say equipment coordinates via
  `EquipmentPlace`; station centroid not directly available. Verify live structure.
- Sample count of 5,409 stations in `tools/stations-latest.json` is from StaDa; live
  OpenStation station count to be recorded after full NeTEx inspection.

## 8. Ledger events

```jsonl
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://github.com/dbinfrago/openstation-docs","note":"OpenStation docs repo reachable via GitHub API 200; README, NeTEx.md, CHANGELOG.md, LICENSE, examples/saarbruecken-hbf.netex.xml fetched at main"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://raw.githubusercontent.com/dbinfrago/openstation-docs/main/README.md","note":"OpenStation README 200: EPIAP NeTEx + SIRI, XML only, Mobilithek recommended for production, CC0 data/docs + Apache 2.0 code, lead times 9mo data / 6mo Mobilithek API / 3mo Marketplace API"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://raw.githubusercontent.com/dbinfrago/openstation-docs/main/NeTEx.md","note":"NeTEx.md 200: entity paths StopPlace/Quay/AccessSpace/AccessibilityAssessment/equipments/SanitaryEquipment/PassengerInformationEquipment/EquipmentPlace/SitePathLink/Level; quality levels; NeTEx v2.0"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://raw.githubusercontent.com/dbinfrago/openstation-docs/main/CHANGELOG.md","note":"CHANGELOG 2025-08 go-live, 2025-11 SIRI FM lifts once/min, 2026-01 categories, 2026-06 NeTEx v2.0 + AGS + Name/Text, 2026-09 RegioNetz/federalState/stopPlaceName filter, 2026-11 Entrance"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://github.com/dbinfrago/openstation-docs/issues/2","note":"Breaking change issue 2026-06-15 effective 2027-04-01: PrivateCode -> privateCodes typed; keyList EQ-ID/TP-ID -> privateCodes; Name inline text removed, use Text sub-elements"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://bahnhof.de/daten/netex","note":"Redirect chain 301->308->308->307 to mobilithek publication 879076212433727488/file/noauth; HTTP 200 application/octet-stream gzip; ~18.9 MB content-length; no byte range support"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://bahnhof.de/daten/siri-lite/fm.xml","note":"Redirect chain to mobilithek publication 930558234532405248/file/noauth; HTTP 200; 29,217 bytes gzip / 1,057,882 bytes XML; Siri v2.2, FacilityMonitoringDelivery epiprt:2.1, ProducerRef dbinfrago, lifts only"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://mobilithek.info/offers/879076212433727488","note":"HTTP 200 but 1,102-byte SPA shell; metadata not rendered via curl; no-auth file download works"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://mobilithek.info/offers/930558234532405248","note":"HTTP 200 but 1,102-byte SPA shell; no-auth SIRI file download works"}
{"date":"2026-12-30","project":"station-sv","kind":"negative","status":"blocked","url":"https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-station","note":"HTTP 503 maintenance mode during check; product page content unavailable; docs and Mobilithek work","negative_quality":"weak"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"error","url":"https://apis.deutschebahn.com/db-api-marketplace/apis/open-station/v1/netex","note":"Uncredentialed curl HTTP/2 stream INTERNAL_ERROR (curl 92); requires DB-Client-ID/DB-Api-Key Marketplace subscription"}
{"date":"2026-12-30","project":"station-sv","kind":"source_check","status":"open","url":"https://raw.githubusercontent.com/dbinfrago/openstation-docs/main/examples/saarbruecken-hbf.netex.xml","note":"Example 525,807 bytes parsed: StopPlace EVA 8000323, RIL SSH, category 2, price 2, stada privateCode 5451, 13 Quays, 4 lifts, 2 unlocalised SanitaryEquipment, accessibility flags"}
{"date":"2026-12-30","project":"station-sv","kind":"note","status":"open","url":"https://github.com/dbinfrago/openstation-docs/blob/main/NeTEx.md","note":"OpenStation has no fields for Wi-Fi, outlets, warm sleep, station opening hours, shops/lockers/parking, toilet night opening; SanitaryEquipment/PassengerInformationEquipment newly published, absence not proof"}
```
