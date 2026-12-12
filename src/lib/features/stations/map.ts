// src/lib/features/stations/map.ts
// Equirectangular projection for the station map, kept pure so it can be tested
// without a browser. Stations without coordinates are dropped.
import type { StationResult } from '#lib/types';

export interface ProjectedStation {
	station: StationResult;
	/** 0-100 viewBox coordinates. */
	x: number;
	y: number;
}

export function projectStations(stations: StationResult[], padding = 12): ProjectedStation[] {
	const placed = stations.filter(
		(station) => station.latitude != null && station.longitude != null
	);
	if (placed.length === 0) return [];

	const lats = placed.map((station) => station.latitude as number);
	const lons = placed.map((station) => station.longitude as number);
	const minLat = Math.min(...lats);
	const maxLat = Math.max(...lats);
	const minLon = Math.min(...lons);
	const maxLon = Math.max(...lons);
	const spanLat = maxLat - minLat;
	const spanLon = maxLon - minLon;
	const inner = 100 - padding * 2;

	return placed.map((station) => {
		const lat = station.latitude as number;
		const lon = station.longitude as number;
		// A single station (or several at the same spot) belongs in the middle.
		const nx = spanLon === 0 ? 0.5 : (lon - minLon) / spanLon;
		const ny = spanLat === 0 ? 0.5 : (lat - minLat) / spanLat;
		return {
			station,
			x: padding + nx * inner,
			y: padding + (1 - ny) * inner
		};
	});
}
