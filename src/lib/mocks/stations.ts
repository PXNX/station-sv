// src/lib/mocks/stations.ts
// Deterministic station fixtures shared by unit tests, component tests and the
// in-memory mock database (`MOCK_DB=1 bun run dev:mock`). They intentionally
// cover every presentation state: all amenities known, all unknown, mixed,
// missing photo, missing city, long names and all seven categories.
import type { Station, StationResult } from '#lib/types';

/**
 * Full station record as stored in the `stations` table (camelCase, like the
 * Drizzle schema) plus a presentation-only photo URL that the database does
 * not store.
 */
export interface MockStationRow {
	eva: number;
	stationIdGER: number | null;
	name: string;
	city: string;
	country: string;
	category: number;
	priceCategory?: number | null;
	hasWarmSleep: boolean | null;
	sleepNotes: string | null;
	hasOutlets: boolean | null;
	outletNotes: string | null;
	hasToilets: boolean | null;
	toiletNotes: string | null;
	toiletsOpenAtNight: boolean | null;
	isOpen24h: boolean | null;
	openingHours: string | null;
	hasWifi: boolean | null;
	wifiHasLimit: boolean | null;
	wifiNotes: string | null;
	latitude: number;
	longitude: number;
	additionalInfo: string | null;
	photoUrl?: string | null;
}

/** Map a database-shaped mock row to the client-facing station summary. */
export function toStationResult(row: MockStationRow): StationResult {
	return {
		eva: row.eva,
		name: row.name,
		city: row.city || null,
		country: row.country,
		category: row.category as StationResult['category'],
		has_warm_sleep: row.hasWarmSleep,
		has_outlets: row.hasOutlets,
		has_toilets: row.hasToilets,
		toilets_open_at_night: row.toiletsOpenAtNight,
		is_open_24h: row.isOpen24h,
		has_wifi: row.hasWifi,
		photoUrl: row.photoUrl ?? null,
		latitude: row.latitude,
		longitude: row.longitude
	};
}

/** Map a mock row to the full station shape used by detail pages. */
export function toStationDetail(row: MockStationRow): Station {
	return {
		eva: row.eva,
		station_id_ger: row.stationIdGER,
		name: row.name,
		city: row.city,
		country: row.country,
		has_warm_sleep: row.hasWarmSleep,
		sleep_notes: row.sleepNotes,
		has_outlets: row.hasOutlets,
		outlet_notes: row.outletNotes,
		has_toilets: row.hasToilets,
		toilet_notes: row.toiletNotes,
		toilets_open_at_night: row.toiletsOpenAtNight,
		is_open_24h: row.isOpen24h,
		opening_hours: row.openingHours,
		has_wifi: row.hasWifi,
		wifi_has_limit: row.wifiHasLimit,
		wifi_notes: row.wifiNotes,
		latitude: row.latitude,
		longitude: row.longitude,
		additional_info: row.additionalInfo
	};
}

const base = {
	stationIdGER: null,
	priceCategory: null,
	hasWarmSleep: null,
	sleepNotes: null,
	hasOutlets: null,
	outletNotes: null,
	hasToilets: null,
	toiletNotes: null,
	toiletsOpenAtNight: null,
	isOpen24h: null,
	openingHours: null,
	hasWifi: null,
	wifiHasLimit: null,
	wifiNotes: null,
	additionalInfo: null,
	photoUrl: null
} satisfies Partial<MockStationRow>;

export const mockStationRows: MockStationRow[] = [
	{
		...base,
		eva: 8011160,
		stationIdGER: 105,
		name: 'Berlin Hbf',
		city: 'Berlin',
		country: 'DE',
		category: 1,
		hasWarmSleep: true,
		sleepNotes: 'Warm waiting room on the upper platform level, open all night.',
		hasOutlets: true,
		outletNotes: 'Socket columns along every platform, some under the benches.',
		hasToilets: true,
		toiletNotes: 'Paid toilets on the concourse, accessible cabin available.',
		toiletsOpenAtNight: true,
		isOpen24h: true,
		openingHours: 'Open around the clock',
		hasWifi: true,
		wifiHasLimit: false,
		wifiNotes: 'Free WiFi without a daily limit.',
		latitude: 52.5251,
		longitude: 13.3694,
		additionalInfo: 'Many food options and a luggage storage point on the ground floor.',
		photoUrl: '/icon-512.png'
	},
	{
		...base,
		eva: 8000261,
		stationIdGER: 111,
		name: 'München Hbf',
		city: 'München',
		country: 'DE',
		category: 1,
		hasOutlets: true,
		hasToilets: true,
		toiletsOpenAtNight: null,
		isOpen24h: true,
		openingHours: '04:00 – 01:00',
		hasWifi: false,
		wifiNotes: 'No free hotspot reported.',
		latitude: 48.1402,
		longitude: 11.5601,
		photoUrl: '/icon-512.png'
	},
	{
		...base,
		eva: 8002553,
		stationIdGER: 220,
		name: 'Hamburg-Altona',
		city: 'Hamburg',
		country: 'DE',
		category: 2,
		latitude: 53.5529,
		longitude: 9.935
	},
	{
		...base,
		eva: 8000207,
		stationIdGER: 185,
		name: 'Köln Messe/Deutz',
		city: 'Köln',
		country: 'DE',
		category: 2,
		hasWarmSleep: false,
		hasToilets: true,
		toiletsOpenAtNight: true,
		hasWifi: true,
		wifiHasLimit: true,
		wifiNotes: 'One hour free per day.',
		latitude: 50.9413,
		longitude: 6.9751,
		photoUrl: '/icon-512.png'
	},
	{
		...base,
		eva: 8000036,
		stationIdGER: 42,
		name: 'Frankfurt (Main) Süd',
		city: 'Frankfurt am Main',
		country: 'DE',
		category: 3,
		hasWarmSleep: true,
		hasOutlets: true,
		hasToilets: true,
		latitude: 50.0993,
		longitude: 8.6864
	},
	{
		...base,
		eva: 8010205,
		stationIdGER: 90,
		name: 'Leipzig Hbf',
		city: 'Leipzig',
		country: 'DE',
		category: 3,
		hasOutlets: true,
		hasToilets: true,
		toiletsOpenAtNight: false,
		isOpen24h: true,
		hasWifi: true,
		wifiHasLimit: false,
		latitude: 51.3455,
		longitude: 12.382
	},
	{
		...base,
		eva: 8010085,
		stationIdGER: 77,
		name: 'Dresden-Neustadt',
		city: 'Dresden',
		country: 'DE',
		category: 4,
		hasWarmSleep: false,
		hasOutlets: true,
		hasToilets: false,
		latitude: 51.0654,
		longitude: 13.7414
	},
	{
		...base,
		eva: 8000259,
		stationIdGER: 60,
		name: 'Nürnberg Ost',
		city: 'Nürnberg',
		country: 'DE',
		category: 4,
		hasOutlets: false,
		hasToilets: true,
		toiletsOpenAtNight: true,
		hasWifi: false,
		latitude: 49.4647,
		longitude: 11.098
	},
	{
		...base,
		eva: 8003380,
		stationIdGER: 310,
		name: 'Bremen-Vegesack',
		city: 'Bremen',
		country: 'DE',
		category: 5,
		hasWarmSleep: true,
		latitude: 53.1734,
		longitude: 8.6245
	},
	{
		...base,
		eva: 8002308,
		stationIdGER: 280,
		name: 'Göttingen Siekweg',
		city: 'Göttingen',
		country: 'DE',
		category: 5,
		hasToilets: true,
		latitude: 51.5271,
		longitude: 9.934
	},
	{
		...base,
		eva: 8004964,
		stationIdGER: 400,
		name: 'Regensburg Prüfening',
		city: 'Regensburg',
		country: 'DE',
		category: 6,
		hasOutlets: true,
		toiletsOpenAtNight: false,
		latitude: 49.0161,
		longitude: 12.0772
	},
	{
		...base,
		eva: 8005494,
		stationIdGER: 465,
		name: 'Klein Schönebeck',
		city: 'Schönebeck',
		country: 'DE',
		category: 6,
		latitude: 52.4395,
		longitude: 13.7039
	},
	{
		...base,
		eva: 8010733,
		stationIdGER: 520,
		name: 'Bad Doberan Stadtmitte',
		city: 'Bad Doberan',
		country: 'DE',
		category: 7,
		hasWifi: true,
		latitude: 54.1049,
		longitude: 11.899
	},
	{
		...base,
		eva: 8004131,
		stationIdGER: 333,
		name: 'Wien Hauptbahnhof',
		city: 'Wien',
		country: 'AT',
		category: 1,
		hasWarmSleep: true,
		hasOutlets: true,
		hasToilets: true,
		toiletsOpenAtNight: true,
		isOpen24h: true,
		hasWifi: true,
		latitude: 48.1851,
		longitude: 16.3764
	},
	{
		...base,
		eva: 8007777,
		name: 'Teststation Alle Nein',
		city: 'Teststadt',
		country: 'DE',
		category: 4,
		hasWarmSleep: false,
		hasOutlets: false,
		hasToilets: false,
		toiletsOpenAtNight: false,
		isOpen24h: false,
		hasWifi: false,
		latitude: 50.1109,
		longitude: 8.6821
	},
	{
		...base,
		eva: 8001234,
		name: 'Bahnhof Berlin Friedrichstraße – Nordausgang mit einem außergewöhnlich langen Namen',
		city: 'Berlin',
		country: 'DE',
		category: 2,
		hasOutlets: true,
		latitude: 52.5203,
		longitude: 13.3871
	}
];

/** Client-facing summaries for the same fixtures. */
export const mockStations: StationResult[] = mockStationRows.map(toStationResult);

/** A station summary with no coordinates, for map/empty-state tests. */
export const mockStationWithoutCoordinates: StationResult = {
	...mockStations[0],
	eva: 8099999,
	name: 'Teststation ohne Koordinaten',
	latitude: null,
	longitude: null
};

export interface MockOperationsRow {
	stationEva: number;
	ds100: string | null;
	isActiveRis: boolean | null;
	isActiveIris: boolean | null;
	metaEvas: number[];
	availableTransports: string[];
	sourceName: string;
	sourceUrl: string;
}

export const mockOperations: MockOperationsRow[] = [
	{
		stationEva: 8011160,
		ds100: 'BHF',
		isActiveRis: true,
		isActiveIris: true,
		metaEvas: [8011160, 8096003, 8010036],
		availableTransports: [
			'HIGH_SPEED_TRAIN',
			'INTERCITY_TRAIN',
			'REGIONAL_TRAIN',
			'CITY_TRAIN',
			'BUS'
		],
		sourceName: 'Bahn-Vorhersage',
		sourceUrl: 'https://bahnvorhersage.de'
	},
	{
		stationEva: 8000261,
		ds100: 'MH',
		isActiveRis: true,
		isActiveIris: false,
		metaEvas: [8000261],
		availableTransports: ['HIGH_SPEED_TRAIN', 'REGIONAL_TRAIN', 'SUBWAY', 'TRAM'],
		sourceName: 'Bahn-Vorhersage',
		sourceUrl: 'https://bahnvorhersage.de'
	},
	{
		stationEva: 8000207,
		ds100: 'KKDZ',
		isActiveRis: false,
		isActiveIris: false,
		metaEvas: [],
		availableTransports: ['REGIONAL_TRAIN', 'CITY_TRAIN'],
		sourceName: 'Bahn-Vorhersage',
		sourceUrl: 'https://bahnvorhersage.de'
	}
];

/** Full detail record with every amenity known. */
export const mockStationDetail: Station = toStationDetail(mockStationRows[0]);

/** Full detail record with every amenity unknown. */
export const mockStationDetailUnknown: Station = toStationDetail(
	mockStationRows.find((row) => row.eva === 8002553)!
);
