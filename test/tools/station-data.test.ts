import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { generateStationsSQL, sqlEscape, type StationRecord } from '../../tools/lib/station-sql';
import { validateStationData } from '../../tools/lib/station-data-validation';
import {
	buildRailwayStationIndex,
	distanceMeters,
	matchRailwayStation,
	normalizeShortCode,
	normalizeStationName,
	numericRailwayStationId,
	pickMainRil100
} from '../../tools/lib/railway-stations';

function validStation(overrides: Partial<StationRecord> = {}): StationRecord {
	return {
		eva: 8000001,
		stationIdGER: 1,
		name: 'Aachen Hbf',
		city: 'Aachen',
		country: 'DE',
		category: 2,
		priceCategory: 2,
		hasWifi: false,
		hasToilets: false,
		latitude: 50.7678,
		longitude: 6.091499,
		...overrides
	};
}

describe('checked-in station data', () => {
	it('passes deterministic validation and SQL/JSON sync', () => {
		const jsonText = readFileSync('tools/stations-latest.json', 'utf8');
		const sqlText = readFileSync('tools/stations-latest.sql', 'utf8');
		const stations = JSON.parse(jsonText) as StationRecord[];
		const result = validateStationData({ stations, jsonText, sqlText });
		expect(result.stationCount).toBe(5409);
		expect(result.errors).toEqual([]);
		expect(result.warnings).toEqual([]);
	});
});

describe('station data validation', () => {
	it('accepts a valid fixture and canonical SQL', () => {
		const stations = [validStation()];
		const jsonText = JSON.stringify(stations, null, 2) + '\n';
		const sqlText = generateStationsSQL(stations);
		const result = validateStationData({ stations, jsonText, sqlText });
		expect(result.errors).toEqual([]);
		expect(result.warnings).toEqual([]);
	});

	it('flags duplicate ids, bad ranges, forbidden notes and SQL drift', () => {
		const stations = [
			validStation({
				toiletsOpenAtNight: true,
				wifiNotes: 'Free WiFi (WIFIonICE)',
				category: 9,
				latitude: 0,
				longitude: 0
			}),
			validStation()
		];
		const result = validateStationData({ stations, jsonText: '[]', sqlText: 'wrong' });
		const messages = result.errors.map((issue) => issue.message).join('\n');
		expect(messages).toContain('duplicate eva');
		expect(messages).toContain('stationIdGER 1 is also used');
		expect(messages).toContain('category must be');
		expect(messages).toContain('latitude');
		expect(messages).toContain('longitude');
		expect(messages).toContain('toiletsOpenAtNight must stay null');
		expect(messages).toContain('WIFIonICE');
		expect(messages).toContain('JSON formatting differs');
		expect(messages).toContain('stations-latest.sql is out of sync');
	});
});

describe('station SQL generation', () => {
	it('escapes values and produces deterministic SQL', () => {
		expect(sqlEscape("O'Fallon")).toBe("'O''Fallon'");
		expect(sqlEscape(null)).toBe('NULL');
		expect(sqlEscape(true)).toBe('TRUE');
		expect(sqlEscape(false)).toBe('FALSE');
		const sql = generateStationsSQL([validStation({ name: "O'Fallon" })]);
		expect(sql).toContain("'O''Fallon'");
		expect(sql).toContain('ON CONFLICT (eva) DO UPDATE SET');
		expect(sql).toBe(generateStationsSQL([validStation({ name: "O'Fallon" })]));
	});
});

describe('railway-stations matching', () => {
	const stations = [
		{ id: '1', title: 'Aachen Hbf', lat: 50.7677, lon: 6.0912, shortCode: 'KA' },
		{ id: '8003934', title: 'Münster-Mecklenbeck', lat: 51.9242, lon: 7.5796, shortCode: 'EMEK' },
		{ id: 'Z943', title: 'Leutershausen-Wiedersbach', lat: 49.3, lon: 10.2, shortCode: null }
	];
	const index = buildRailwayStationIndex(stations);

	it('normalises names and short codes', () => {
		expect(normalizeStationName('  München  Hbf ')).toBe('munchen hbf');
		expect(normalizeShortCode(' emek ')).toBe('EMEK');
		expect(normalizeShortCode('')).toBeNull();
	});

	it('matches by id with location check', () => {
		const match = matchRailwayStation(
			{ name: 'Aachen Hbf', latitude: 50.7678, longitude: 6.0915, dbStationNumber: 1 },
			index
		);
		expect(match?.station.id).toBe('1');
		expect(match?.method).toBe('id');
	});

	it('matches by short code and exact name fallback', () => {
		const byCode = matchRailwayStation(
			{ name: 'Other name', latitude: 51.924, longitude: 7.5795, ril100: 'emek' },
			index
		);
		expect(byCode?.station.id).toBe('8003934');
		expect(byCode?.method).toBe('shortCode');

		const byName = matchRailwayStation(
			{ name: 'Leutershausen-Wiedersbach', latitude: 49.3, longitude: 10.2 },
			index
		);
		expect(byName?.station.id).toBe('Z943');
		expect(byName?.method).toBe('name');
	});

	it('rejects distant id/name matches and reports numeric compatibility', () => {
		const wrong = matchRailwayStation(
			{ name: 'Aachen Hbf', latitude: 48.1, longitude: 11.6, dbStationNumber: 1 },
			index
		);
		expect(wrong).toBeNull();
		expect(numericRailwayStationId('8003934')).toBe(8003934);
		expect(numericRailwayStationId('Z943')).toBeNull();
		expect(distanceMeters(50.7677, 6.0912, 50.7677, 6.0912)).toBe(0);
		expect(pickMainRil100([{ rilIdentifier: 'KA', isMain: true }])).toBe('KA');
	});
});
