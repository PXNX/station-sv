// src/routes/station/[id]/+page.server.ts
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db';
import { stations, stationOperations } from '#lib/server/schema';
import { eq } from 'drizzle-orm';
import { getStationPhotoData, type StationPhotoData } from '#lib/server/photo-cache';
import { mockMode } from '#lib/server/mock-mode';
import { displayCity, normalizeCategory, normalizeCountry } from '#lib/features/stations/normalize';

// Station-plan PDFs are served by DB station number (Bahnhofsnummer); the legacy
// station_id_ger column stores that number for StaDa imports.
function getStationPdfUrl(stationIdGer: number): string {
	return `https://www.bahnhof.de/downloads/station-plans/${stationIdGer}.pdf`;
}

export const load: PageServerLoad = async ({ params }) => {
	const eva = parseInt(params.eva);
	if (isNaN(eva)) {
		throw error(400, 'Invalid EVA number');
	}

	// Try to find station in database, together with its operations - neither
	// query depends on the other.
	const [dbStation, operationsRows] = await Promise.all([
		db.select().from(stations).where(eq(stations.eva, eva)).limit(1),
		db.select().from(stationOperations).where(eq(stationOperations.stationEva, eva)).limit(1)
	]);
	const station = dbStation[0];
	const operations = operationsRows[0];

	// If not in database, we can't create it without knowing the stationIdGer
	if (!station) {
		throw error(404, 'Station not found in database. Please add it first.');
	}

	// Photos come from a third-party API. Return the promise instead of awaiting
	// it: SvelteKit streams it, so the page renders immediately and the photo
	// fills in when it arrives. Cached stations often resolve instantly.
	let photoData: Promise<StationPhotoData | null> = Promise.resolve(null);
	let pdfUrl = null;

	if (station.stationIdGER) {
		if (mockMode) {
			const { mockStationPhotos } = await import('#lib/mocks');
			photoData = Promise.resolve({ photoBaseUrl: '/', photos: mockStationPhotos });
		} else {
			photoData = getStationPhotoData(station.country, station.stationIdGER);
		}
		pdfUrl = getStationPdfUrl(station.stationIdGER);
	}

	return {
		station: {
			eva: station.eva,
			station_id_ger: station.stationIdGER,
			name: station.name,
			city: displayCity(station.name, station.city),
			country: normalizeCountry(station.country),
			has_warm_sleep: station.hasWarmSleep,
			sleep_notes: station.sleepNotes,
			has_outlets: station.hasOutlets,
			outlet_notes: station.outletNotes,
			has_toilets: station.hasToilets,
			toilet_notes: station.toiletNotes,
			toilets_open_at_night: station.toiletsOpenAtNight,
			is_open_24h: station.isOpen24h,
			opening_hours: station.openingHours,
			has_wifi: station.hasWifi,
			wifi_has_limit: station.wifiHasLimit,
			wifi_notes: station.wifiNotes,
			latitude: station.latitude,
			longitude: station.longitude,
			category: normalizeCategory(station.category),

			additional_info: station.additionalInfo
		},
		operations: operations
			? {
					ds100: operations.ds100,
					isActiveRis: operations.isActiveRis,
					isActiveIris: operations.isActiveIris,
					metaEvas: operations.metaEvas,
					availableTransports: operations.availableTransports,
					sourceName: operations.sourceName,
					importedAt: operations.importedAt
				}
			: null,
		photoData,
		pdfUrl: pdfUrl
	};
};
