#!/usr/bin/env bun
// Audit `tools/stations-latest.json` station ids against Railway-Stations.org.
// Usage: bun tools/audit-station-identifiers.ts [--json]
import {
	buildRailwayStationIndex,
	distanceMeters,
	matchRailwayStation,
	numericRailwayStationId,
	type RailwayStation
} from './lib/railway-stations';

interface StationRecord {
	eva: number;
	stationIdGER: number | null;
	name: string;
	latitude: number;
	longitude: number;
}

interface BahnStation {
	eva: number;
	ds100?: string | null;
}

const MAX_VALID_DISTANCE_METERS = 1500;

const stations = (await Bun.file('tools/stations-latest.json').json()) as StationRecord[];

const railwayResponse = await fetch('https://api.railway-stations.org/photoStationsByCountry/de', {
	headers: { Accept: 'application/json' }
});
if (!railwayResponse.ok) {
	throw new Error(`Railway-Stations.org responded ${railwayResponse.status}`);
}
const railwayPayload = (await railwayResponse.json()) as { stations?: RailwayStation[] };
const railwayIndex = buildRailwayStationIndex(railwayPayload.stations ?? []);

const bahnResponse = await fetch('https://bahnvorhersage.de/api/stations.json', {
	headers: { Accept: 'application/json' }
});
if (!bahnResponse.ok) {
	throw new Error(`Bahn-Vorhersage responded ${bahnResponse.status}`);
}
const bahnPayload = (await bahnResponse.json()) as { stations?: BahnStation[] };
const ds100ByEva = new Map<number, string>();
for (const station of bahnPayload.stations ?? []) {
	if (station.ds100) ds100ByEva.set(station.eva, station.ds100);
}

type Status = 'valid' | 'resolvable-numeric' | 'resolvable-nonnumeric' | 'unresolved';

interface AuditRow {
	eva: number;
	name: string;
	currentId: number | null;
	ds100: string | null;
	status: Status;
	matchId: string | null;
	matchMethod: string | null;
	matchTitle: string | null;
	distanceMeters: number | null;
}

const rows: AuditRow[] = [];
for (const station of stations) {
	const currentId = station.stationIdGER;
	const currentText = currentId != null ? String(currentId) : null;
	const currentStation = currentText ? railwayIndex.byId.get(currentText) : undefined;
	const currentDistance = currentStation
		? distanceMeters(station.latitude, station.longitude, currentStation.lat, currentStation.lon)
		: null;
	if (currentStation && currentDistance !== null && currentDistance <= MAX_VALID_DISTANCE_METERS) {
		rows.push({
			eva: station.eva,
			name: station.name,
			currentId,
			ds100: ds100ByEva.get(station.eva) ?? null,
			status: 'valid',
			matchId: currentStation.id,
			matchMethod: 'id',
			matchTitle: currentStation.title.trim(),
			distanceMeters: Math.round(currentDistance)
		});
		continue;
	}

	const match = matchRailwayStation(
		{
			name: station.name,
			latitude: station.latitude,
			longitude: station.longitude,
			dbStationNumber: currentId,
			ril100: ds100ByEva.get(station.eva) ?? null
		},
		railwayIndex
	);
	if (!match) {
		rows.push({
			eva: station.eva,
			name: station.name,
			currentId,
			ds100: ds100ByEva.get(station.eva) ?? null,
			status: 'unresolved',
			matchId: null,
			matchMethod: null,
			matchTitle: null,
			distanceMeters: null
		});
		continue;
	}

	const status: Status =
		numericRailwayStationId(match.station) !== null
			? 'resolvable-numeric'
			: 'resolvable-nonnumeric';
	rows.push({
		eva: station.eva,
		name: station.name,
		currentId,
		ds100: ds100ByEva.get(station.eva) ?? null,
		status,
		matchId: match.station.id,
		matchMethod: match.method,
		matchTitle: match.station.title.trim(),
		distanceMeters: Math.round(match.distanceMeters)
	});
}

const counts: Record<Status, number> = {
	valid: 0,
	'resolvable-numeric': 0,
	'resolvable-nonnumeric': 0,
	unresolved: 0
};
for (const row of rows) counts[row.status]++;

if (process.argv.includes('--json')) {
	console.log(JSON.stringify({ checkedAt: new Date().toISOString(), counts, rows }, null, 2));
} else {
	console.log(
		`Checked ${rows.length} stations (Railway-Stations.org de list: ${railwayIndex.byId.size})`
	);
	console.log(JSON.stringify(counts, null, 2));
	const exceptions = rows.filter((row) => row.status !== 'valid');
	if (exceptions.length > 0) {
		console.log(
			'\n| EVA | Station | Current id | DS100 | Status | RS id | Method | RS title | Distance (m) |'
		);
		console.log('|---|---|---:|---|---|---|---|---|---:|');
		for (const row of exceptions) {
			console.log(
				`| ${row.eva} | ${row.name} | ${row.currentId ?? '—'} | ${row.ds100 ?? '—'} | ${row.status} | ${row.matchId ?? '—'} | ${row.matchMethod ?? '—'} | ${row.matchTitle ?? '—'} | ${row.distanceMeters ?? '—'} |`
			);
		}
	}
}
