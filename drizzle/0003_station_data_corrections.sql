-- Correct StaDa-derived station fields that were seeded from tools/stations-latest.sql.
-- Idempotent: each update only touches rows still carrying the old value.
--> statement-breakpoint
UPDATE "stations"
SET "wifi_notes" = 'Public Wi-Fi available'
WHERE "wifi_notes" = 'Free DB WiFi (WIFIonICE)';
--> statement-breakpoint
UPDATE "stations"
SET "toilets_open_at_night" = NULL
WHERE "toilets_open_at_night" IS TRUE
  AND "eva" IN (
    8011306, 8010255, 8011160, 8000080, 8000085, 8000098, 8000105, 8002549, 8000207, 8000261, 8000096
  );
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8011922 WHERE "eva" = 8011922 AND "station_id_ger" = 2932;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8070833 WHERE "eva" = 8013493 AND "station_id_ger" = 4552;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8085457 WHERE "eva" = 8001846 AND "station_id_ger" = 7027;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8003934 WHERE "eva" = 8003934 AND "station_id_ger" = 7813;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8080763 WHERE "eva" = 8011416 AND "station_id_ger" = 8092;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8001091 WHERE "eva" = 8001091 AND "station_id_ger" = 8213;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8013241 WHERE "eva" = 8013241 AND "station_id_ger" = 8214;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8019696 WHERE "eva" = 8002943 AND "station_id_ger" = 8215;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8012273 WHERE "eva" = 8012273 AND "station_id_ger" = 8276;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8020088 WHERE "eva" = 8012686 AND "station_id_ger" = 8294;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8017050 WHERE "eva" = 8017050 AND "station_id_ger" = 8298;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8012200 WHERE "eva" = 8012200 AND "station_id_ger" = 8312;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 8015653 WHERE "eva" = 8001580 AND "station_id_ger" = 8459;
--> statement-breakpoint
UPDATE "stations" SET "station_id_ger" = 2660 WHERE "eva" = 8002711 AND "station_id_ger" = 8498;
