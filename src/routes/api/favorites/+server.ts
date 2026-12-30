import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db';
import { stations } from '#lib/server/schema';
import { inArray } from 'drizzle-orm';
import { getStationPhotoData } from '#lib/server/photo-cache';
import {
	displayCity,
	normalizeCategory,
	normalizeCountry,
	photoUrl
} from '#lib/features/stations/normalize';

export const GET: RequestHandler = async ({ url }) => {
	// The payload depends only on `evas`, so every response - including the
	// empty ones - may be cached by the browser and CDN.
	const cacheHeaders = {
		'cache-control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'
	};
	// Get favorite EVA numbers from URL params
	const evaParam = url.searchParams.get('evas');

	if (!evaParam) {
		return json({ stations: [] }, { headers: cacheHeaders });
	}

	const evaNumbers = evaParam
		.split(',')
		.map((eva) => parseInt(eva))
		.filter((eva) => !isNaN(eva));

	if (evaNumbers.length === 0) {
		return json({ stations: [] }, { headers: cacheHeaders });
	}

	// Only the columns the response actually carries.
	const dbStations = await db
		.select({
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
		})
		.from(stations)
		.where(inArray(stations.eva, evaNumbers));

	// Photos come from the shared bounded cache, so favorites, search and the
	// station page never ask the photo host for the same station twice.
	const stationsWithPhotos = await Promise.all(
		dbStations.map(async (station) => {
			let stationPhotoUrl = null;
			if (station.stationIdGER) {
				const photoData = await getStationPhotoData(station.country, station.stationIdGER);
				stationPhotoUrl = photoUrl(photoData?.photoBaseUrl, photoData?.photos.at(-1)?.path);
			}

			return {
				eva: station.eva,
				name: station.name,
				city: displayCity(station.name, station.city),
				country: normalizeCountry(station.country),
				category: normalizeCategory(station.category),
				has_warm_sleep: station.hasWarmSleep,
				has_outlets: station.hasOutlets,
				has_toilets: station.hasToilets,
				toilets_open_at_night: station.toiletsOpenAtNight,
				is_open_24h: station.isOpen24h,
				has_wifi: station.hasWifi,
				photoUrl: stationPhotoUrl,
				latitude: station.latitude,
				longitude: station.longitude
			};
		})
	);

	// The payload depends only on `evas`, so repeat visits can be served from
	// the browser or CDN cache.
	return json({ stations: stationsWithPhotos }, { headers: cacheHeaders });
};
