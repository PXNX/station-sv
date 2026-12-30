#!/usr/bin/env bun
// Deterministic HTTP checks for the station data source URLs documented in
// docs/STATION_DATA_SOURCES.md. Exits 1 only on dead or unreachable sources;
// temporary maintenance (HTTP 503 "maintenance") is reported as a warning.
// Usage: bun tools/check-station-sources.ts [--json] [--markdown]
interface SourceTarget {
	id: string;
	url: string;
	allowMaintenance?: boolean;
	expectedRedirect?: string;
}

interface SourceResult {
	id: string;
	url: string;
	status: number | null;
	finalUrl: string | null;
	contentType: string | null;
	classification: 'ok' | 'maintenance' | 'dead' | 'restricted' | 'error';
	note: string;
}

const targets: SourceTarget[] = [
	{
		id: 'stada-product',
		url: 'https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada',
		allowMaintenance: true
	},
	{
		id: 'stada-api',
		url: 'https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada/api/173477',
		allowMaintenance: true
	},
	{
		id: 'openstation-product',
		url: 'https://developers.deutschebahn.com/db-api-marketplace/apis/product/open-station',
		allowMaintenance: true
	},
	{ id: 'openstation-docs', url: 'https://github.com/dbinfrago/openstation-docs' },
	{ id: 'openstation-netex-offer', url: 'https://mobilithek.info/offers/879076212433727488' },
	{ id: 'openstation-siri-offer', url: 'https://mobilithek.info/offers/930558234532405248' },
	{ id: 'openstation-netex-file', url: 'https://bahnhof.de/daten/netex' },
	{ id: 'openstation-siri-file', url: 'https://bahnhof.de/daten/siri-lite/fm.xml' },
	{ id: 'rsapi-root', url: 'https://api.railway-stations.org/' },
	{ id: 'rsapi-openapi', url: 'https://api.railway-stations.org/openapi.yaml' },
	{ id: 'rsapi-de-stations', url: 'https://api.railway-stations.org/photoStationsByCountry/de' },
	{ id: 'bahnvorhersage-stations', url: 'https://bahnvorhersage.de/api/stations.json' },
	{ id: 'bahnvorhersage-stops', url: 'https://bahnvorhersage.de/open-data/stops' },
	{ id: 'bahnvorhersage-mobilithek', url: 'https://mobilithek.info/offers/940263406913355776' },
	{ id: 'db-wlan-bahn', url: 'https://www.bahn.de/service/zug/wlan-bahnhof' },
	{ id: 'db-wlan-bahnhof', url: 'https://www.bahnhof.de/service/wlan' },
	{ id: 'db-opendata-portal', url: 'https://data.deutschebahn.com/opendata' }
];

async function probe(target: SourceTarget): Promise<SourceResult> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 20_000);
	try {
		const response = await fetch(target.url, {
			redirect: 'follow',
			signal: controller.signal,
			headers: { Accept: '*/*', 'User-Agent': 'station-atlas-source-check/1.0' }
		});
		const contentType = response.headers.get('content-type') ?? '';
		let body = '';
		if (response.status >= 400 || contentType.includes('text/html')) {
			body = (await response.text()).slice(0, 4000);
		} else {
			await response.body?.cancel();
		}
		const maintenance = /maintenance mode|wartungsmodus|maintenance/i.test(body);
		let classification: SourceResult['classification'];
		if (response.status >= 200 && response.status < 400) classification = 'ok';
		else if (response.status === 503 && maintenance) classification = 'maintenance';
		else if (response.status === 404 || response.status === 410) classification = 'dead';
		else if (response.status === 401 || response.status === 403) classification = 'restricted';
		else classification = 'error';

		const notes: string[] = [];
		if (response.url !== target.url) notes.push(`redirects to ${response.url}`);
		if (classification === 'maintenance' && !target.allowMaintenance) {
			notes.push('unexpected maintenance');
		}
		if (classification === 'restricted') notes.push('requires credentials/login');

		return {
			id: target.id,
			url: target.url,
			status: response.status,
			finalUrl: response.url,
			contentType,
			classification,
			note: notes.join('; ')
		};
	} catch (error) {
		return {
			id: target.id,
			url: target.url,
			status: null,
			finalUrl: null,
			contentType: null,
			classification: 'error',
			note: error instanceof Error ? error.message : String(error)
		};
	} finally {
		clearTimeout(timer);
	}
}

const results = await Promise.all(targets.map(probe));
const failures = results.filter((result) => {
	const target = targets.find((item) => item.id === result.id);
	if (result.classification === 'ok') return false;
	if (result.classification === 'maintenance' && target?.allowMaintenance) return false;
	if (result.classification === 'restricted') return false;
	return true;
});

if (process.argv.includes('--json')) {
	console.log(
		JSON.stringify(
			{ checkedAt: new Date().toISOString(), results, failures: failures.length },
			null,
			2
		)
	);
} else if (process.argv.includes('--markdown')) {
	console.log('| Source | URL | Status | Result | Notes |');
	console.log('|---|---|---:|---|---|');
	for (const result of results) {
		console.log(
			`| ${result.id} | ${result.url} | ${result.status ?? 'ERR'} | ${result.classification} | ${result.note || ''} |`
		);
	}
} else {
	console.log(`Station source check - ${new Date().toISOString()}\n`);
	for (const result of results) {
		const status = result.status ?? 'ERR';
		console.log(
			`${result.classification.padEnd(11)} ${String(status).padEnd(3)} ${result.id.padEnd(26)} ${result.finalUrl ?? result.url}${result.note ? ` (${result.note})` : ''}`
		);
	}
	console.log(
		`\n${results.length - failures.length}/${results.length} sources ok; ${failures.length} failure(s).`
	);
}

process.exit(failures.length > 0 ? 1 : 0);
