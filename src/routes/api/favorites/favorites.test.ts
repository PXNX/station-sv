import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearPhotoCache } from '#lib/server/photo-cache';

const rows = [
	{
		eva: 1,
		stationIdGER: 10,
		name: 'One',
		city: 'City One',
		country: 'de',
		category: 1,
		hasWarmSleep: true,
		hasOutlets: true,
		hasToilets: true,
		toiletsOpenAtNight: false,
		isOpen24h: true,
		hasWifi: true,
		latitude: 1,
		longitude: 2
	},
	{
		eva: 2,
		stationIdGER: 20,
		name: 'Two',
		city: 'City Two',
		country: 'de',
		category: 2,
		hasWarmSleep: false,
		hasOutlets: false,
		hasToilets: false,
		toiletsOpenAtNight: false,
		isOpen24h: false,
		hasWifi: false,
		latitude: 3,
		longitude: 4
	}
];

const { selectMock } = vi.hoisted(() => ({ selectMock: vi.fn() }));

vi.mock('#lib/server/db', () => ({
	db: {
		select: selectMock
	}
}));

const { GET } = await import('./+server');

const event = (url: string) => ({ url: new URL(url) }) as Parameters<typeof GET>[0];

const jsonResponse = (body: unknown) =>
	new Response(JSON.stringify(body), {
		status: 200,
		headers: { 'content-type': 'application/json' }
	});

beforeEach(() => {
	clearPhotoCache();
	selectMock.mockImplementation(() => ({
		from: () => ({
			where: () => Promise.resolve(rows)
		})
	}));
});

describe('GET /api/favorites', () => {
	it('shares photo lookups between visits instead of refetching each time', async () => {
		const fetchMock = vi.fn(async () =>
			jsonResponse({
				photoBaseUrl: 'https://photos.example',
				stations: [{ photos: [{ path: 'a.jpg' }] }]
			})
		);
		vi.stubGlobal('fetch', fetchMock);

		const first = await GET(event('http://localhost/api/favorites?evas=1,2'));
		const firstBody = await first.json();
		const second = await GET(event('http://localhost/api/favorites?evas=1,2'));
		const secondBody = await second.json();

		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(firstBody).toEqual(secondBody);
		expect(firstBody.stations[0].photoUrl).toBe('https://photos.example/a.jpg');

		vi.unstubAllGlobals();
	});

	it('lets the browser and CDN cache the response briefly', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => jsonResponse({ stations: [{ photos: [] }] }))
		);

		const response = await GET(event('http://localhost/api/favorites?evas=1'));
		expect(response.headers.get('cache-control')).toContain('max-age');

		vi.unstubAllGlobals();
	});

	it('skips the database when evas is missing or contains no numbers', async () => {
		selectMock.mockClear();

		const missing = await GET(event('http://localhost/api/favorites'));
		const invalid = await GET(event('http://localhost/api/favorites?evas=abc,def'));

		expect(await missing.json()).toEqual({ stations: [] });
		expect(await invalid.json()).toEqual({ stations: [] });
		expect(selectMock).not.toHaveBeenCalled();
	});

	it('maps rows to the client shape and only looks up photos for stations with a German id', async () => {
		const fetchMock = vi.fn(async () =>
			jsonResponse({
				photoBaseUrl: 'https://photos.example',
				stations: [{ photos: [{ path: 'a.jpg' }, { path: 'b.jpg' }] }]
			})
		);
		vi.stubGlobal('fetch', fetchMock);
		selectMock.mockImplementationOnce(() => ({
			from: () => ({
				where: () =>
					Promise.resolve([
						{ ...rows[0], city: 'One', country: 'de', category: 99 },
						{ ...rows[1], stationIdGER: null }
					])
			})
		}));

		const response = await GET(event('http://localhost/api/favorites?evas=1,2'));
		const body = await response.json();

		expect(body.stations[0]).toMatchObject({
			city: null,
			country: 'DE',
			category: 7,
			photoUrl: 'https://photos.example/b.jpg'
		});
		expect(body.stations[1]).toMatchObject({ photoUrl: null });
		expect(fetchMock).toHaveBeenCalledTimes(1);

		vi.unstubAllGlobals();
	});
});
