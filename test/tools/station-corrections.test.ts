import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const migration = readFileSync('drizzle/0003_station_data_corrections.sql', 'utf8');

const idCorrections: Array<[number, number, number]> = [
	[8011922, 2932, 8011922],
	[8013493, 4552, 8070833],
	[8001846, 7027, 8085457],
	[8003934, 7813, 8003934],
	[8011416, 8092, 8080763],
	[8001091, 8213, 8001091],
	[8013241, 8214, 8013241],
	[8002943, 8215, 8019696],
	[8012273, 8276, 8012273],
	[8012686, 8294, 8020088],
	[8017050, 8298, 8017050],
	[8012200, 8312, 8012200],
	[8001580, 8459, 8015653],
	[8002711, 8498, 2660]
];

const nightToiletEvas = [
	8011306, 8010255, 8011160, 8000080, 8000085, 8000098, 8000105, 8002549, 8000207, 8000261,
	8000096
];

describe('station data correction migration', () => {
	it(
		'fixes legacy notes, inferred night toilets and station ids idempotently',
		async () => {
			const client = new PGlite();
			await client.exec(`
				CREATE TABLE stations (
					eva integer PRIMARY KEY,
					station_id_ger integer,
					wifi_notes text,
					toilets_open_at_night boolean
				);
			`);
			const values: string[] = [
				"(8000001, 1, 'Free DB WiFi (WIFIonICE)', NULL)",
				'(8000002, 4, NULL, NULL)'
			];
			for (const eva of nightToiletEvas) {
				values.push(`(${eva}, ${eva}, NULL, TRUE)`);
			}
			for (const [eva, oldId] of idCorrections) {
				values.push(`(${eva}, ${oldId}, NULL, NULL)`);
			}
			await client.exec(
				`INSERT INTO stations (eva, station_id_ger, wifi_notes, toilets_open_at_night) VALUES ${values.join(', ')}`
			);

			await client.exec(migration);
			await client.exec(migration);

			const result = await client.query<{
				eva: number;
				station_id_ger: number;
				wifi_notes: string | null;
				toilets_open_at_night: boolean | null;
			}>('SELECT eva, station_id_ger, wifi_notes, toilets_open_at_night FROM stations');
			const rows = new Map(result.rows.map((row) => [row.eva, row]));

			expect(rows.get(8000001)?.wifi_notes).toBe('Public Wi-Fi available');
			expect(rows.get(8000001)?.station_id_ger).toBe(1);
			expect(rows.get(8000002)?.wifi_notes).toBeNull();
			for (const eva of nightToiletEvas) {
				expect(rows.get(eva)?.toilets_open_at_night).toBeNull();
			}
			for (const [eva, , newId] of idCorrections) {
				expect(rows.get(eva)?.station_id_ger).toBe(newId);
			}

			await client.close();
		},
		20_000
	);
});
