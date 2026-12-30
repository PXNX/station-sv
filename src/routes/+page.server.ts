// src/routes/+page.server.ts
import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db';
import { stations } from '#lib/server/schema';
import { or, sql, asc, desc } from 'drizzle-orm';
import type { StationWithPhoto } from '#lib/types';
import {
	getStationPhotoData,
	peekStationPhoto,
	type StationPhotoData
} from '#lib/server/photo-cache';
import { mockMode } from '#lib/server/mock-mode';
import {
	displayCity,
	normalizeCategory,
	normalizeCountry,
	photoUrl
} from '#lib/features/stations/normalize';
import { AMENITY_FILTER_KEYS } from '#lib/features/stations/amenities';

type FilterKey = (typeof AMENITY_FILTER_KEYS)[number];

/**
 * Fuzzy station search. Amenity filters are applied in the browser so toggling
 * one is instant and doesn't refetch photos; this query only narrows by name/city.
 */
/** The columns a search result needs; the fallback query returns the same shape. */
const stationColumns = {
	eva: stations.eva,
	stationIdGER: stations.stationIdGER,
	name: stations.name,
	city: stations.city,
	country: stations.country,
	category: stations.category,
	hasWarmSleep: stations.hasWarmSleep,
	hasOutlets: stations.hasOutlets,
	hasToilets: stations.hasToilets,
	toiletsOpenAtNight: stations.toiletsOpenAtNight,
	isOpen24h: stations.isOpen24h,
	hasWifi: stations.hasWifi,
	latitude: stations.latitude,
	longitude: stations.longitude
};

async function searchStationsInDB(query: string) {
	try {
		const rows = await db
			.select({
				...stationColumns,
				similarityScore: sql<number>`
					GREATEST(
						similarity(${stations.name}, ${query}) * 2.0,
						COALESCE(similarity(${stations.city}, ${query}), 0) * 1.5,
						CASE WHEN LOWER(${stations.name}) LIKE ${`${query.toLowerCase()}%`} THEN 2.0
						     WHEN LOWER(${stations.city}) LIKE ${`${query.toLowerCase()}%`} THEN 1.8
						     ELSE 0 END,
						CASE WHEN LOWER(${stations.name}) LIKE ${`%${query.toLowerCase()}%`} THEN 1.0
						     WHEN LOWER(${stations.city}) LIKE ${`%${query.toLowerCase()}%`} THEN 0.8
						     ELSE 0 END
					)
				`.as('similarity_score')
			})
			.from(stations)
			.where(
				or(
					sql`${stations.name} % ${query}`,
					sql`${stations.city} % ${query}`,
					sql`LOWER(${stations.name}) LIKE ${`${query.toLowerCase()}%`}`,
					sql`LOWER(${stations.city}) LIKE ${`${query.toLowerCase()}%`}`,
					sql`LOWER(${stations.name}) LIKE ${`%${query.toLowerCase()}%`}`,
					sql`LOWER(${stations.city}) LIKE ${`%${query.toLowerCase()}%`}`
				)
			)
			.orderBy(desc(sql`similarity_score`), asc(stations.category))
			.limit(40);
		return { stations: rows, failed: false };
	} catch (error) {
		console.error('Database query error:', error);
		// Only retry when the trigram functions are missing (pg_trgm not
		// installed). A connection or timeout error would just fail again after
		// a second full wait.
		const code = (error as { code?: string } | null)?.code;
		if (code !== '42883') return { stations: [], failed: true };
		try {
			const like = `%${query.toLowerCase()}%`;
			const rows = await db
				.select({ ...stationColumns, similarityScore: sql<number>`0` })
				.from(stations)
				.where(
					or(sql`LOWER(${stations.name}) LIKE ${like}`, sql`LOWER(${stations.city}) LIKE ${like}`)
				)
				.orderBy(asc(stations.category))
				.limit(40);
			return { stations: rows, failed: false };
		} catch (fallbackError) {
			console.error('Fallback query error:', fallbackError);
			return { stations: [], failed: true };
		}
	}
}

type StationRow = {
	eva: number;
	name: string;
	city: string;
	country: string;
	category: number;
	stationIdGER: number | null;
	hasWarmSleep: boolean | null;
	hasOutlets: boolean | null;
	hasToilets: boolean | null;
	toiletsOpenAtNight: boolean | null;
	isOpen24h: boolean | null;
	hasWifi: boolean | null;
	latitude: number | null;
	longitude: number | null;
};

/**
 * Attach photos without making the page wait for them: a cached photo is used
 * right away, an unknown one is streamed as a promise the card fills in later.
 */
function mergeStationData(
	dbStations: StationRow[],
	mockPhoto?: StationPhotoData
): StationWithPhoto[] {
	return dbStations.map((dbStation) => {
		const station: StationWithPhoto = {
			eva: dbStation.eva,
			name: dbStation.name,
			city: displayCity(dbStation.name, dbStation.city),
			country: normalizeCountry(dbStation.country),
			category: normalizeCategory(dbStation.category),
			has_warm_sleep: dbStation.hasWarmSleep,
			has_outlets: dbStation.hasOutlets,
			has_toilets: dbStation.hasToilets,
			toilets_open_at_night: dbStation.toiletsOpenAtNight,
			is_open_24h: dbStation.isOpen24h,
			has_wifi: dbStation.hasWifi,
			photoUrl: null,
			latitude: dbStation.latitude,
			longitude: dbStation.longitude
		};

		const germanId = dbStation.stationIdGER;
		if (!germanId) return station;

		// Mock mode serves the fixtures' photos; never call the photo host.
		if (mockPhoto) {
			return {
				...station,
				photoUrl: photoUrl(mockPhoto.photoBaseUrl, mockPhoto.photos.at(-1)?.path)
			};
		}

		const known = peekStationPhoto(dbStation.country, germanId);
		if (known !== undefined) {
			const latest = known?.photos.at(-1);
			return { ...station, photoUrl: photoUrl(known?.photoBaseUrl, latest?.path) };
		}

		return {
			...station,
			photo: getStationPhotoData(dbStation.country, germanId).then((data) =>
				photoUrl(data?.photoBaseUrl, data?.photos.at(-1)?.path)
			)
		};
	});
}

export const load: PageServerLoad = async ({ url }) => {
	const query = url.searchParams.get('name')?.trim() ?? '';
	// Accept both `true` (legacy links) and `on` (native checkbox submits).
	const filters = Object.fromEntries(
		AMENITY_FILTER_KEYS.map((key) => [
			key,
			url.searchParams.get(key) === 'true' || url.searchParams.get(key) === 'on'
		])
	) as Record<FilterKey, boolean>;

	// `user` and `session` come from the layout already; duplicating them here
	// only bloated every search response.
	const base = { query, filters, searchFailed: false };
	if (query.length < 2) return { ...base, stations: [] };

	const { stations: rows, failed } = await searchStationsInDB(query);
	if (failed) return { ...base, stations: [], searchFailed: true };

	let mockPhoto: StationPhotoData | undefined;
	if (mockMode && rows.length > 0) {
		const { mockStationPhotos } = await import('#lib/mocks');
		mockPhoto = { photoBaseUrl: '/', photos: mockStationPhotos };
	}

	return { ...base, stations: mergeStationData(rows, mockPhoto) };
};
