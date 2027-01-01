import { SQL } from "bun";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");

const sql = new SQL(connectionString, { max: 1 });

interface StationSummary {
  station_count: number;
  stations_with_photo_id: number;
  stations_with_wifi_data: number;
  stations_with_toilet_data: number;
  stations_with_outlet_data: number;
  stations_with_opening_hours: number;
}

interface OperationsSummary {
  operation_records: number;
}

try {
  const [summary] = await sql<StationSummary[]>`
		SELECT
			COUNT(*)::int AS station_count,
			COUNT("station_id_ger")::int AS stations_with_photo_id,
			COUNT("has_wifi")::int AS stations_with_wifi_data,
			COUNT("has_toilets")::int AS stations_with_toilet_data,
			COUNT("has_outlets")::int AS stations_with_outlet_data,
			COUNT("opening_hours")::int AS stations_with_opening_hours
		FROM stations
	`;
  const [operations] = await sql<OperationsSummary[]>`
		SELECT COUNT(*)::int AS operation_records FROM station_operations
	`;
  console.log(JSON.stringify({ ...summary, ...operations }, null, 2));
} finally {
  await sql.end({ timeout: 5 });
}
