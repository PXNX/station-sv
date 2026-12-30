// src/lib/types.ts

export interface Station {
	eva: number;
	/** Legacy name; numeric Railway-Stations.org station id for photo/map lookups. */
	station_id_ger?: number | null;
	name: string;
	city?: string | null;
	country: string;
	has_warm_sleep?: boolean | null;
	sleep_notes?: string | null;
	has_outlets?: boolean | null;
	outlet_notes?: string | null;
	has_toilets?: boolean | null;
	toilet_notes?: string | null;
	toilets_open_at_night?: boolean | null;
	is_open_24h?: boolean | null;
	opening_hours?: string | null;
	has_wifi?: boolean | null;
	wifi_has_limit?: boolean | null;
	wifi_notes?: string | null;
	latitude: number;
	longitude: number;
	additional_info?: string | null;
}

export interface StationResult {
	eva: number;
	name: string;
	/** null when the source repeats the station name as its city. */
	city: string | null;
	country: string;
	category: StationCategory; // 1-7, where 1 is most important (major hubs)
	has_warm_sleep: boolean | null;
	has_outlets: boolean | null;
	has_toilets: boolean | null;
	toilets_open_at_night: boolean | null;
	is_open_24h: boolean | null;
	has_wifi: boolean | null;
	photoUrl: string | null;
	latitude: number | null;
	longitude: number | null;
}

/**
 * A station summary whose photo may still be on its way: server loads stream
 * `photo` as a promise so the page renders before the photo host answers.
 */
export type StationWithPhoto = StationResult & { photo?: Promise<string | null> };

// Category descriptions live in #lib/features/stations/categories.ts together
// with the colours, so labels and presentation cannot drift apart.
export type StationCategory = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface StationPhoto {
	path: string;
	photographer: string;
	createdAt?: string;
	license?: string;
}
