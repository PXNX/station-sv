# Manual TODO / queries (station data research, as_of 2026-12-30)

## Open
- [ ] **Railway-Stations.org non-numeric ids** · 13 station matches use `Z...` ids (e.g. Z943 Leutershausen-Wiedersbach, Z189 Lindau-Reutin); legacy integer `stations.station_id_ger` cannot store them. Decide schema split/migration (`db_station_number` + `railway_stations_id text`) and import from RS.
- [ ] **3 nearby non-numeric name-variant candidates** · EVA 8011201 Flughafen BER → RS Z1644 (85 m, CC0 photo); EVA 8002037 Frankfurt (Main) Ginnheim → RS Z3449 (8 m, CC0 photo); EVA 8003775 Lübeck-Moisling → RS Z3084 (87 m, CC0 photo). Confirm identity before use.
- [ ] **28 stations with no RS match** · see docs/STATION_IDENTIFIERS.md and findings/identifier-and-dataset-audit.md §3.3; no match by id, DS100/RL100, or exact normalized title + ≤1 km.
- [ ] **Production DB state** · no DATABASE_URL here: verify whether production has category/price_category, `opening_hours text`, station_operations, indexes, and whether `0003_station_data_corrections.sql` was applied; fresh migrations currently cannot seed current data.
- [ ] **DB API Marketplace portal** · product pages (`stada`, `open-station`, `fasta`, `reisezentren`) were 503 maintenance on 2026-12-30; re-check later when portal is back.
- [ ] **`db.info` terms permission** · terms §IV restrict use to viewing/using the site and require prior written consent for automated extraction; request permission before any wider per-station validation.
- [ ] **Stale StaDa flags to verify manually** · Bensheim WiFi (StaDa true vs db.info no WLAN card); Augsburg Hbf lockers (StaDa true vs db.info 404); Hannover Hbf lockers (page true vs StaDa absent); Flughafen BER travel centre/taxi; Berlin Alexanderplatz toilet/locker/taxi/bike/travel centre; Andernach/Achim/Abensberg/Achern travel centre/locker flags.
- [ ] **Missing opening hours** · category-1/2 stations lacking `openingHours` (e.g. Bietigheim-Bissingen, Plochingen, Berlin Potsdamer Platz) and 45 Hbf stations; Hannover Hbf `00:00-23:59` not flagged 24h.
- [ ] **Partner WLAN presence** · DB's ~600 stations include WIFI@DB or partner offers (Telekom/Mobyklick/RMV_WLAN); StaDa `hasWifi` true only for 147 DB-managed stations; only manual/community/DB-permission checks can resolve individual stations.
- [ ] **OpenStation full live NeTEx inspection** · docs + official Saarbrücken example (EVA 8000323) + live SIRI FM inspected; full live NeTEx station counts/XML parse still pending.
- [ ] **Mobilithek Parquet verification** · offer 940263406913355776 pages are JS SPA shells; `research render` timed out; verify Parquet schema/counts via browser/manual.
- [ ] **Community-only fields** · warm sleep, outlets, toilet night availability, Wi-Fi limits have no official/open source; keep community-only and do not infer.

## Checked / negative evidence
- [2026-12-30] DB API Marketplace product pages returned 503 maintenance mode; content corroborated via Wayback 2026-10-30 snapshots + indexed pages.
- [2026-12-30] `data.deutschebahn.com/dataset/data-stationsdaten.html` is dead (404); use Mobilithek/GovData/Opendata-OEPNV for open data, Marketplace for APIs.
- [2026-12-30] `db.info/X-<eva>` URL is 404 (use station slug/name-EVA redirect + verify `bf:evaNumbers`); `db.info/augsburg-hbf/schliessfaecher` 404; `delfi.de/.../zhv` 404; legacy Reisezentren API 404.
- [2026-12-30] `db.info/nutzungsbedingungen` §IV restricts automated extraction (no open-data licence); `/api/*` disallowed by robots.txt (not requested).
- [2026-12-30] 41 exception stored ids verified 404 on RS `photoStationById`; 13 Z matches active exact-title 5–71 m (10 have CC0 photos); 3 candidates have CC0 photos; 28 unresolved have no deterministic match.
- [2026-12-30] Live RS checks: 8,593 de stations, 2,012 non-numeric, 1,645 inactive, 8,178 with primary photo; Bahn-Vorhersage JSON 17,432 rows / 16,596 unique EVAs, covers 5,408/5,409 stations.
