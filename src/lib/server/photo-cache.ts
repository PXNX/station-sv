// src/lib/server/photo-cache.ts
// Station photo metadata comes from a third-party API that is sometimes slow
// or unresponsive. Every lookup goes through this bounded cache so one station
// is never requested twice (concurrent callers share the in-flight request),
// and a page never waits on the same photo host more than once.
import { fetchJsonWithTimeout } from './http';
import type { StationPhoto } from '#lib/types';

export interface StationPhotoData {
	photoBaseUrl: string;
	photos: StationPhoto[];
}

const DEFAULT_PHOTO_BASE = 'https://api.railway-stations.org/photos';

/** Successful lookups rarely change (photos are appended); misses may be temporary. */
const DATA_TTL_MS = 6 * 60 * 60 * 1000;
// A station without photos is retried at most once an hour: without this, every
// search re-asks the third party for all its photoless stations every minute.
const MISS_TTL_MS = 60 * 60 * 1000;
const MAX_ENTRIES = 200;
/** Cap on simultaneous requests to the photo host; the rest wait their turn. */
const MAX_CONCURRENT = 5;

interface Entry {
	data: StationPhotoData | null;
	expiresAt: number;
}

const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<StationPhotoData | null>>();

// `stationIdGer` is the Railway-Stations.org station id (stored in the legacy
// `stations.station_id_ger` column; see docs/STATION_IDENTIFIERS.md).
const cacheKey = (country: string, stationIdGer: number) =>
	`${country.toLowerCase()}-${stationIdGer}`;

function read(key: string): StationPhotoData | null | undefined {
	const entry = cache.get(key);
	if (!entry) return undefined;
	if (entry.expiresAt <= Date.now()) {
		cache.delete(key);
		return undefined;
	}
	// Re-insert so eviction drops the least recently *used* entry, not written.
	cache.delete(key);
	cache.set(key, entry);
	return entry.data;
}

function write(key: string, data: StationPhotoData | null) {
	cache.delete(key);
	cache.set(key, { data, expiresAt: Date.now() + (data ? DATA_TTL_MS : MISS_TTL_MS) });
	while (cache.size > MAX_ENTRIES) {
		const oldest = cache.keys().next().value;
		if (oldest === undefined) break;
		cache.delete(oldest);
	}
}

// Counting semaphore: a permit is handed straight to the next waiter on
// release, so `active` can never exceed MAX_CONCURRENT. A free permit is taken
// synchronously, so the common case adds no microtask before the request.
let active = 0;
const waiters: (() => void)[] = [];

function acquire(): Promise<void> | null {
	if (active < MAX_CONCURRENT) {
		active += 1;
		return null;
	}
	return new Promise<void>((resolve) => waiters.push(resolve));
}

function release(): void {
	const next = waiters.shift();
	if (next) next();
	else active -= 1;
}

/**
 * Already-known photo data: `undefined` while unknown, `null` when the station
 * is known to have none. Lets a load function render without waiting.
 */
export function peekStationPhoto(
	country: string,
	stationIdGer: number
): StationPhotoData | null | undefined {
	return read(cacheKey(country, stationIdGer));
}

async function fetchStationPhotoData(
	country: string,
	stationIdGer: number
): Promise<StationPhotoData | null> {
	const data = await fetchJsonWithTimeout<{
		photoBaseUrl?: string;
		stations?: { photos?: StationPhoto[] }[];
	}>(`https://api.railway-stations.org/photoStationById/${country.toLowerCase()}/${stationIdGer}`);

	if (!data) return null;
	return {
		photoBaseUrl: data.photoBaseUrl || DEFAULT_PHOTO_BASE,
		photos: data.stations?.[0]?.photos || []
	};
}

/** Photo data for one station: cached when known, de-duplicated while loading. */
export function getStationPhotoData(
	country: string,
	stationIdGer: number
): Promise<StationPhotoData | null> {
	const key = cacheKey(country, stationIdGer);
	const cached = read(key);
	if (cached !== undefined) return Promise.resolve(cached);

	const pending = inflight.get(key);
	if (pending) return pending;

	const request = (async () => {
		const waiting = acquire();
		if (waiting) await waiting;
		try {
			return await fetchStationPhotoData(country, stationIdGer);
		} finally {
			release();
		}
	})()
		.then((data) => {
			write(key, data);
			return data;
		})
		.finally(() => inflight.delete(key));
	inflight.set(key, request);
	return request;
}

/** Drop everything; used by tests so cases cannot see each other's entries. */
export function clearPhotoCache() {
	cache.clear();
	inflight.clear();
	active = 0;
	waiters.length = 0;
}
