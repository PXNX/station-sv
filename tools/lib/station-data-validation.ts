// tools/lib/station-data-validation.ts
// Deterministic integrity checks for the checked-in StaDa station source
// (tools/stations-latest.json / .sql). No network access.
import { generateStationsSQL, type StationRecord } from './station-sql';

export interface ValidationIssue {
	severity: 'error' | 'warning';
	scope: string;
	eva?: number;
	message: string;
}

export interface StationDataValidationResult {
	stationCount: number;
	errors: ValidationIssue[];
	warnings: ValidationIssue[];
}

const booleanFields: Array<keyof StationRecord> = [
	'hasWarmSleep',
	'hasOutlets',
	'hasToilets',
	'toiletsOpenAtNight',
	'isOpen24h',
	'hasWifi',
	'wifiHasLimit'
];

const stringFields: Array<keyof StationRecord> = [
	'name',
	'city',
	'country',
	'sleepNotes',
	'outletNotes',
	'toiletNotes',
	'openingHours',
	'wifiNotes',
	'additionalInfo'
];

function isNonEmptyString(value: unknown): value is string {
	return typeof value === 'string' && value.trim().length > 0;
}

function isNullish(value: unknown): boolean {
	return value === null || value === undefined;
}

export function validateStationData(input: {
	stations: StationRecord[];
	jsonText?: string;
	sqlText?: string;
}): StationDataValidationResult {
	const { stations, jsonText, sqlText } = input;
	const errors: ValidationIssue[] = [];
	const warnings: ValidationIssue[] = [];
	const addError = (scope: string, message: string, eva?: number) =>
		errors.push({ severity: 'error', scope, eva, message });
	const addWarning = (scope: string, message: string, eva?: number) =>
		warnings.push({ severity: 'warning', scope, eva, message });

	if (!Array.isArray(stations) || stations.length === 0) {
		addError('stations', 'station list is empty or not an array');
		return { stationCount: 0, errors, warnings };
	}

	const seenEva = new Set<number>();
	const seenIds = new Map<number, number>();

	for (const station of stations) {
		const eva = typeof station.eva === 'number' ? station.eva : undefined;
		const scope = eva !== undefined ? `station ${eva}` : 'station';

		if (typeof station.eva !== 'number' || !Number.isInteger(station.eva) || station.eva <= 0) {
			addError(scope, 'eva must be a positive integer');
		} else if (seenEva.has(station.eva)) {
			addError(scope, `duplicate eva ${station.eva}`, station.eva);
		} else {
			seenEva.add(station.eva);
		}

		const id = station.stationIdGER;
		if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) {
			addError(scope, 'stationIdGER must be a positive integer', eva);
		} else if (seenIds.has(id)) {
			addError(scope, `stationIdGER ${id} is also used by eva ${seenIds.get(id)}`, eva);
		} else {
			seenIds.set(id, station.eva);
		}

		for (const field of stringFields) {
			const value = station[field];
			if (isNullish(value)) {
				if (field === 'name' || field === 'city' || field === 'country') {
					addError(scope, `${field} is required`, eva);
				}
				continue;
			}
			if (typeof value !== 'string') {
				addError(scope, `${field} must be a string or null`, eva);
			} else if (
				(field === 'name' || field === 'city' || field === 'country') &&
				!isNonEmptyString(value)
			) {
				addError(scope, `${field} must not be empty`, eva);
			}
		}

		if (station.country !== 'DE') {
			addError(
				scope,
				`country must be "DE" for the StaDa source (got ${String(station.country)})`,
				eva
			);
		}

		if (
			typeof station.category !== 'number' ||
			!Number.isInteger(station.category) ||
			station.category < 1 ||
			station.category > 7
		) {
			addError(scope, 'category must be an integer between 1 and 7', eva);
		}
		if (
			!isNullish(station.priceCategory) &&
			(typeof station.priceCategory !== 'number' ||
				!Number.isInteger(station.priceCategory) ||
				station.priceCategory < 1 ||
				station.priceCategory > 7)
		) {
			addError(scope, 'priceCategory must be an integer between 1 and 7 or null', eva);
		}

		if (
			typeof station.latitude !== 'number' ||
			!Number.isFinite(station.latitude) ||
			station.latitude < 47 ||
			station.latitude > 55.2
		) {
			addError(
				scope,
				`latitude ${String(station.latitude)} is outside the expected German range`,
				eva
			);
		}
		if (
			typeof station.longitude !== 'number' ||
			!Number.isFinite(station.longitude) ||
			station.longitude < 5.8 ||
			station.longitude > 15.1
		) {
			addError(
				scope,
				`longitude ${String(station.longitude)} is outside the expected German range`,
				eva
			);
		}

		for (const field of booleanFields) {
			const value = station[field];
			if (!isNullish(value) && typeof value !== 'boolean') {
				addError(scope, `${field} must be boolean or null`, eva);
			}
		}

		if (!isNullish(station.toiletsOpenAtNight)) {
			addError(
				scope,
				'toiletsOpenAtNight must stay null in the StaDa source (do not infer it)',
				eva
			);
		}
		if (station.hasWifi === false && !isNullish(station.wifiNotes)) {
			addWarning(scope, 'wifiNotes is set while hasWifi is false', eva);
		}
		if (station.hasToilets === false && !isNullish(station.toiletNotes)) {
			addWarning(scope, 'toiletNotes is set while hasToilets is false', eva);
		}
		if (
			typeof station.wifiNotes === 'string' &&
			/wifi\s*on\s*ice|wifionice/i.test(station.wifiNotes)
		) {
			addError(scope, 'wifiNotes must not reference WIFIonICE (on-train Wi-Fi)', eva);
		}
	}

	if (jsonText !== undefined) {
		const canonical = JSON.stringify(stations, null, 2) + '\n';
		if (jsonText !== canonical) {
			addError(
				'file',
				'JSON formatting differs from canonical JSON.stringify(..., null, 2) + newline'
			);
		}
	}
	if (sqlText !== undefined) {
		const expected = generateStationsSQL(stations);
		if (sqlText !== expected) {
			addError('file', 'stations-latest.sql is out of sync with stations-latest.json');
		}
	}

	return { stationCount: stations.length, errors, warnings };
}
