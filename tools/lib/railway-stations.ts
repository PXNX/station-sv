// tools/lib/railway-stations.ts
// Shared matching helpers for Railway-Stations.org station ids. The public API
// returns station ids as strings; most German DB station ids are numeric
// (the DB station number), but some are alphanumeric (for example "Z943").
// `shortCode` is the provider-specific code (RIL100/DS100 for German stations).

export interface RailwayStation {
	id: string;
	title: string;
	lat: number;
	lon: number;
	shortCode?: string | null;
	inactive?: boolean | null;
}

export interface RailwayStationIndex {
	byId: Map<string, RailwayStation>;
	byShortCode: Map<string, RailwayStation[]>;
	byTitle: Map<string, RailwayStation[]>;
}

export type RailwayMatchMethod = 'id' | 'shortCode' | 'name';

export interface RailwayStationMatch {
	station: RailwayStation;
	method: RailwayMatchMethod;
	distanceMeters: number;
}

export interface StationIdentityQuery {
	name: string;
	latitude: number;
	longitude: number;
	dbStationNumber?: number | null;
	ril100?: string | null;
}

const MAX_COORDINATE_DISTANCE_METERS = 1500;
const MAX_NAME_DISTANCE_METERS = 1000;

export function normalizeStationName(value: string): string {
	return value
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/\s+/g, ' ')
		.trim();
}

export function normalizeShortCode(value: string | null | undefined): string | null {
	const code = value?.trim().toUpperCase();
	return code ? code : null;
}

export function distanceMeters(latA: number, lonA: number, latB: number, lonB: number): number {
	const radius = 6_371_000;
	const toRadians = Math.PI / 180;
	const phiA = latA * toRadians;
	const phiB = latB * toRadians;
	const deltaPhi = (latB - latA) * toRadians;
	const deltaLambda = (lonB - lonA) * toRadians;
	const haversine =
		Math.sin(deltaPhi / 2) ** 2 + Math.cos(phiA) * Math.cos(phiB) * Math.sin(deltaLambda / 2) ** 2;
	return 2 * radius * Math.asin(Math.min(1, Math.sqrt(haversine)));
}

export function buildRailwayStationIndex(stations: RailwayStation[]): RailwayStationIndex {
	const index: RailwayStationIndex = {
		byId: new Map(),
		byShortCode: new Map(),
		byTitle: new Map()
	};

	for (const station of stations) {
		const id = station.id?.trim();
		if (!id) continue;
		const normalized: RailwayStation = { ...station, id };
		index.byId.set(id, normalized);

		const shortCode = normalizeShortCode(station.shortCode);
		if (shortCode) {
			const current = index.byShortCode.get(shortCode) ?? [];
			current.push(normalized);
			index.byShortCode.set(shortCode, current);
		}

		const title = normalizeStationName(station.title ?? '');
		if (title) {
			const current = index.byTitle.get(title) ?? [];
			current.push(normalized);
			index.byTitle.set(title, current);
		}
	}

	return index;
}

function nearestStation(
	candidates: RailwayStation[] | undefined,
	latitude: number,
	longitude: number,
	maxDistance: number
): { station: RailwayStation; distanceMeters: number } | null {
	let best: { station: RailwayStation; distanceMeters: number } | null = null;
	for (const candidate of candidates ?? []) {
		const distance = distanceMeters(latitude, longitude, candidate.lat, candidate.lon);
		if (distance > maxDistance) continue;
		if (!best || distance < best.distanceMeters) {
			best = { station: candidate, distanceMeters: distance };
		}
	}
	return best;
}

export function matchRailwayStation(
	query: StationIdentityQuery,
	index: RailwayStationIndex
): RailwayStationMatch | null {
	if (query.dbStationNumber != null) {
		const station = index.byId.get(String(query.dbStationNumber));
		if (station) {
			const distance = distanceMeters(query.latitude, query.longitude, station.lat, station.lon);
			if (distance <= MAX_COORDINATE_DISTANCE_METERS) {
				return { station, method: 'id', distanceMeters: distance };
			}
		}
	}

	const shortCode = normalizeShortCode(query.ril100);
	if (shortCode) {
		const nearest = nearestStation(
			index.byShortCode.get(shortCode),
			query.latitude,
			query.longitude,
			MAX_COORDINATE_DISTANCE_METERS
		);
		if (nearest) return { ...nearest, method: 'shortCode' };
	}

	const title = normalizeStationName(query.name);
	if (title) {
		const nearest = nearestStation(
			index.byTitle.get(title),
			query.latitude,
			query.longitude,
			MAX_NAME_DISTANCE_METERS
		);
		if (nearest) return { ...nearest, method: 'name' };
	}

	return null;
}

export function numericRailwayStationId(value: RailwayStation | string): number | null {
	const id = typeof value === 'string' ? value.trim() : value.id.trim();
	if (!/^\d+$/.test(id)) return null;
	const numeric = Number(id);
	return Number.isSafeInteger(numeric) && numeric <= 2_147_483_647 ? numeric : null;
}

export function pickMainRil100(
	identifiers: Array<{ rilIdentifier?: string | null; isMain?: boolean }> | undefined
): string | null {
	if (!identifiers?.length) return null;
	const main = identifiers.find((identifier) => identifier.isMain && identifier.rilIdentifier);
	const fallback = identifiers.find((identifier) => identifier.rilIdentifier);
	return normalizeShortCode(main?.rilIdentifier ?? fallback?.rilIdentifier);
}
