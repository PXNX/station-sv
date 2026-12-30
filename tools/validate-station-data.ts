#!/usr/bin/env bun
// Validate tools/stations-latest.json and .sql without network access.
// Usage: bun tools/validate-station-data.ts [--json] [--input FILE] [--sql FILE]
import type { StationRecord } from './lib/station-sql';
import { validateStationData } from './lib/station-data-validation';

const args = process.argv.slice(2);
function argValue(name: string, fallback: string): string {
	const index = args.indexOf(name);
	if (index !== -1 && args[index + 1]) return args[index + 1];
	return fallback;
}

const inputPath = argValue('--input', 'tools/stations-latest.json');
const sqlPath = argValue('--sql', 'tools/stations-latest.sql');

let stations: StationRecord[] = [];
let jsonText = '';
let sqlText = '';
try {
	jsonText = await Bun.file(inputPath).text();
	stations = JSON.parse(jsonText) as StationRecord[];
} catch (error) {
	console.error(
		`Could not read/parse ${inputPath}: ${error instanceof Error ? error.message : error}`
	);
	process.exit(1);
}
try {
	sqlText = await Bun.file(sqlPath).text();
} catch (error) {
	console.error(`Could not read ${sqlPath}: ${error instanceof Error ? error.message : error}`);
	process.exit(1);
}

const result = validateStationData({ stations, jsonText, sqlText });

if (args.includes('--json')) {
	console.log(JSON.stringify(result, null, 2));
} else {
	for (const issue of [...result.errors, ...result.warnings]) {
		const prefix = issue.severity === 'error' ? 'ERROR  ' : 'WARNING';
		console.log(`${prefix} [${issue.scope}] ${issue.message}`);
	}
	console.log(
		`${result.stationCount} stations checked: ${result.errors.length} error(s), ${result.warnings.length} warning(s)`
	);
}

process.exit(result.errors.length > 0 ? 1 : 0);
