#!/usr/bin/env bun
// Keep tools/stations-latest.json and tools/stations-latest.sql canonical.
// Usage:
//   bun tools/sync-station-data.ts             check for drift (exit 1 if stale)
//   bun tools/sync-station-data.ts --write     rewrite JSON + SQL
//   bun tools/sync-station-data.ts --input FILE --sql FILE
import { generateStationsSQL, type StationRecord } from './lib/station-sql';

const args = process.argv.slice(2);
const write = args.includes('--write');

function argValue(name: string, fallback: string): string {
	const index = args.indexOf(name);
	if (index !== -1 && args[index + 1]) return args[index + 1];
	return fallback;
}

const inputPath = argValue('--input', 'tools/stations-latest.json');
const sqlPath = argValue('--sql', 'tools/stations-latest.sql');

const stations = (await Bun.file(inputPath).json()) as StationRecord[];
if (!Array.isArray(stations) || stations.length === 0) {
	console.error(`${inputPath} did not contain a non-empty station array`);
	process.exit(1);
}

const canonicalJson = JSON.stringify(stations, null, 2) + '\n';
const canonicalSql = generateStationsSQL(stations);
const currentJson = await Bun.file(inputPath).text();
const currentSql = await Bun.file(sqlPath).text();

const jsonInSync = currentJson === canonicalJson;
const sqlInSync = currentSql === canonicalSql;

if (jsonInSync && sqlInSync) {
	console.log(
		`${inputPath} and ${sqlPath} are canonical and in sync (${stations.length} stations)`
	);
	process.exit(0);
}

if (write) {
	if (!jsonInSync) await Bun.write(inputPath, canonicalJson);
	if (!sqlInSync) await Bun.write(sqlPath, canonicalSql);
	console.log(
		`Updated ${jsonInSync ? '(json unchanged)' : inputPath} and ${sqlInSync ? '(sql unchanged)' : sqlPath}`
	);
	process.exit(0);
}

console.error('Station data files are out of sync or not canonical; run with --write to fix.');
for (const [label, current, expected] of [
	['JSON formatting', currentJson, canonicalJson],
	['SQL content', currentSql, canonicalSql]
] as const) {
	if (current === expected) continue;
	const currentLines = current.split('\n');
	const expectedLines = expected.split('\n');
	const max = Math.max(currentLines.length, expectedLines.length);
	for (let index = 0; index < max; index += 1) {
		if (currentLines[index] !== expectedLines[index]) {
			console.error(`${label}: first difference at line ${index + 1}:`);
			console.error(`  current:  ${currentLines[index]?.slice(0, 160) ?? '<missing>'}`);
			console.error(`  expected: ${expectedLines[index]?.slice(0, 160) ?? '<missing>'}`);
			break;
		}
	}
}
process.exit(1);
