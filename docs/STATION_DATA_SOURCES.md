# Station data sources

This project mixes authoritative directory data with community-maintained traveller observations. The two must stay separate: source imports may refresh directory fields, but they must not overwrite human-contributed amenity reports.

## DB StaDa (Stationsdaten)

DB Station&Service AG publishes station master data through the StaDa API (v2). The current `tools/crawl-db.ts` importer reads this API and produces `tools/stations-latest.json` / `tools/stations-latest.sql`.

Verified field mapping (against the StaDa v2 OpenAPI spec, apis.guru `deutschebahn.com:stada:2.2.01`):

- `number` (StaDa station number) is stored as `station_id_ger`. For German DB stations this matches the Railway-Stations.org station id used by the photo API and map links (spot-checked against live RS API responses, e.g. Aachen Hbf 1, Baumschulenweg 430).
- `evaNumbers[].number` (main EVA) is the primary key.
- `name` and `mailingAddress.city` are the official station name and mailing city. Mailing city can differ from the locality name a traveller expects (for example a district station may carry its parent municipality as mailing city).
- `category` / `priceCategory` are the official DB station category (1-7).
- `hasWiFi` maps to `has_wifi` only as availability. StaDa reports "public Wi-Fi is available y/n" but does not name the network; the note must stay source-faithful ("Public Wi-Fi available"). WIFIonICE is the on-train service and must not be used as a station Wi-Fi label.
- `hasPublicFacilities` maps to `has_toilets` as the closest available StaDa signal. The StaDa description is only "public facilities y/n", so the mapping is approximate and the note should remain generic.
- `hasSteplessAccess` and `hasMobilityService` are stored as text in `additional_info` because they are richer than a boolean.
- `DBinformation` / `localServiceStaff` availability is used for opening hours. A 24/7 availability window is recorded as `is_open_24h`; it describes the staffed/info availability reported by StaDa, not a guarantee that every facility (including toilets) is open all night.

Known gaps: StaDa does not provide outlets, warm sleeping spots, toilet night availability, or Wi-Fi limits. Those fields stay `null` unless reported by the community.

## OpenStation

OpenStation is DB InfraGO’s published source for passenger-station infrastructure. The DB API Marketplace describes it as the source of truth for infrastructure data and states that it aligns with European NeTEx and SIRI standards as well as accessibility requirements under TSI-PRM. Its data model may have gaps for individual stations, so imports must keep a source timestamp and never invent absent values.

For a productive connection, the OpenStation product page recommends the German national access point, Mobilithek, rather than relying on an ad-hoc marketplace integration. OpenStation is a good candidate for future structured imports (platform/accessibility details), but it should not overwrite community amenity fields.

## Existing complementary sources

Bahn-Vorhersage’s public stations dataset (`https://bahnvorhersage.de/api/stations.json`) is used for operational identifiers and transport modes (`station_operations`: DS100/RL100, RIS/IRIS activity, meta EVAs, available transports). It covers more stops than StaDa; name formatting differs slightly from StaDa (e.g. spacing around parentheses), so StaDa remains the preferred display name for stations that exist in both.

Railway-Stations.org provides community photos and per-image metadata. The station identifier must be used only to address the station page/photo lookup, not as a photo object identifier. Photo lookups are cached and time-bounded so a slow third party cannot block a page.

## References

[1] [DB API Marketplace: StaDa](https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada)

[2] [StaDa v2 OpenAPI spec (apis.guru mirror)](https://api.apis.guru/v2/specs/deutschebahn.com/stada/2.2.01/swagger.json)

[3] [DB API Marketplace: OpenStation](https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-station)

[4] [OpenStation NeTEx on Mobilithek](https://mobilithek.info/offers/879076212433727488)

[5] [Bahn-Vorhersage stations dataset](https://bahnvorhersage.de/api/stations.json)

[6] [Railway-Stations.org API](https://api.railway-stations.org/)
