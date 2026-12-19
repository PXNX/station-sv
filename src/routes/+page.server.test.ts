import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestEvent } from '../../test/helpers/event';
import { jsonResponse } from '../../test/helpers/http';

vi.mock('#lib/server/db', async () => ({ db: (await import('#lib/server/db.mock')).db }));

import { load } from './+page.server';
import { db } from '#lib/server/db';
import { clearPhotoCache, getStationPhotoData } from '#lib/server/photo-cache';

type LoadData = NonNullable<Awaited<ReturnType<typeof load>>>;
type LoadEvent = Parameters<typeof load>[0];

async function loadHome(search = ''): Promise<LoadData> {
	const url = new URL(`http://localhost/${search}`);
	return (await load(requestEvent({ url }) as unknown as LoadEvent)) as LoadData;
}

beforeEach(() => {
	clearPhotoCache();
	// Search results stream photo lookups; answer them instantly so no fetch is
	// left pending when the test tears down.
	vi.stubGlobal(
		'fetch',
		vi.fn(async () => jsonResponse({ stations: [] }))
	);
});

/** Await the streamed photo promises of a load result. */
async function settlePhotos(data: LoadData) {
	await Promise.all(data.stations.map((station) => station.photo ?? Promise.resolve()));
}

describe('home page load', () => {
	it('returns no stations for a query shorter than two characters without querying the database', async () => {
		const selectSpy = vi.spyOn(db, 'select');

		const data = await loadHome('?name=a');

		expect(data.stations).toEqual([]);
		expect(data.query).toBe('a');
		expect(data.searchFailed).toBe(false);
		expect(selectSpy).not.toHaveBeenCalled();
	});

	it('finds stations by name and city and parses amenity filters from true and on', async () => {
		const data = await loadHome('?name=Berlin&wifi=on&outlets=true&toilets=false');
		await settlePhotos(data);

		expect(data.stations.length).toBeGreaterThan(0);
		expect(data.stations.map((s) => s.name)).toContain('Berlin Hbf');
		expect(data.filters).toEqual({
			open24h: false,
			warmSleep: false,
			outlets: true,
			toilets: false,
			toiletsAtNight: false,
			wifi: true
		});
		for (const station of data.stations) {
			expect(station.category).toBeGreaterThanOrEqual(1);
			expect(station.category).toBeLessThanOrEqual(7);
			expect(station.country).toMatch(/^[A-Z]{2}$/);
		}
	});

	it('falls back to a LIKE search when the fuzzy query fails with a missing-function error', async () => {
		const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.spyOn(db, 'select').mockImplementationOnce(() => {
			throw Object.assign(new Error('function similarity does not exist'), { code: '42883' });
		});

		const data = await loadHome('?name=Berl');
		await settlePhotos(data);

		expect(data.stations.length).toBeGreaterThan(0);
		expect(data.stations.every((s) => s.name.toLowerCase().includes('berl'))).toBe(true);
		expect(data.searchFailed).toBe(false);
		expect(consoleSpy).toHaveBeenCalledOnce();
	});

	it('reports searchFailed when the fuzzy query and its fallback both throw', async () => {
		const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.spyOn(db, 'select')
			.mockImplementationOnce(() => {
				throw Object.assign(new Error('pg_trgm unavailable'), { code: '42883' });
			})
			.mockImplementationOnce(() => {
				throw new Error('db down');
			});

		const data = await loadHome('?name=Berlin');

		expect(data.stations).toEqual([]);
		expect(data.searchFailed).toBe(true);
		expect(consoleSpy).toHaveBeenCalledTimes(2);
	});

	it('returns cached photos immediately and streams unknown ones', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				jsonResponse({
					photoBaseUrl: 'https://photos.example',
					stations: [{ photos: [{ path: '/one.jpg', photographer: 'Ada' }] }]
				})
			)
		);
		await getStationPhotoData('DE', 105);

		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				throw new Error('down');
			})
		);
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});

		const data = await loadHome('?name=Hbf');
		const berlin = data.stations.find((s) => s.eva === 8011160);
		const streamed = data.stations.find((s) => s.photo instanceof Promise);

		expect(berlin?.photoUrl).toBe('https://photos.example/one.jpg');
		expect(berlin?.photo).toBeUndefined();
		expect(streamed).toBeDefined();
		await expect(streamed?.photo).resolves.toBeNull();
		await settlePhotos(data);

		const noId = await loadHome('?name=Teststation');
		await settlePhotos(noId);
		expect(noId.stations.map((s) => s.eva)).toContain(8007777);
		const stationWithoutId = noId.stations.find((s) => s.eva === 8007777);
		expect(stationWithoutId?.photoUrl).toBeNull();
		expect(stationWithoutId?.photo).toBeUndefined();
	});
});
