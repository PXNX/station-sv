import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearPhotoCache, getStationPhotoData, peekStationPhoto } from './photo-cache';

const jsonResponse = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json' }
	});

const photoPayload = {
	photoBaseUrl: 'https://photos.example',
	stations: [
		{
			photos: [
				{ path: 'old.jpg', photographer: 'A' },
				{ path: 'new.jpg', photographer: 'B' }
			]
		}
	]
};

beforeEach(() => {
	clearPhotoCache();
	vi.useRealTimers();
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

describe('getStationPhotoData', () => {
	it('loads a station once and serves later calls from the cache', async () => {
		const fetchMock = vi.fn(async () => jsonResponse(photoPayload));
		vi.stubGlobal('fetch', fetchMock);

		const first = await getStationPhotoData('de', 1);
		const second = await getStationPhotoData('DE', 1);

		expect(fetchMock).toHaveBeenCalledOnce();
		expect(fetchMock.mock.calls[0][0]).toBe(
			'https://api.railway-stations.org/photoStationById/de/1'
		);
		expect(first?.photos.map((photo) => photo.path)).toEqual(['old.jpg', 'new.jpg']);
		expect(second).toBe(first);
	});

	it('shares one request between concurrent callers', async () => {
		let resolve!: (response: Response) => void;
		const fetchMock = vi.fn(() => new Promise<Response>((r) => (resolve = r)));
		vi.stubGlobal('fetch', fetchMock);

		const first = getStationPhotoData('de', 2);
		const second = getStationPhotoData('de', 2);
		expect(fetchMock).toHaveBeenCalledOnce();

		resolve(jsonResponse(photoPayload));
		const [a, b] = await Promise.all([first, second]);
		expect(a).toBe(b);
		expect(a?.photos).toHaveLength(2);
	});

	it('caches a miss for an hour and retries after it expires', async () => {
		vi.useFakeTimers();
		const fetchMock = vi.fn(async () => jsonResponse({ error: 'nope' }, 404));
		vi.stubGlobal('fetch', fetchMock);

		await getStationPhotoData('de', 3);
		await getStationPhotoData('de', 3);
		expect(fetchMock).toHaveBeenCalledOnce();

		vi.setSystemTime(Date.now() + 60 * 60 * 1000 + 1);
		await getStationPhotoData('de', 3);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('keeps successful data for six hours', async () => {
		vi.useFakeTimers();
		const fetchMock = vi.fn(async () => jsonResponse(photoPayload));
		vi.stubGlobal('fetch', fetchMock);

		await getStationPhotoData('de', 4);

		vi.setSystemTime(Date.now() + 6 * 60 * 60 * 1000 - 1);
		await getStationPhotoData('de', 4);
		expect(fetchMock).toHaveBeenCalledOnce();

		vi.setSystemTime(Date.now() + 2);
		await getStationPhotoData('de', 4);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('bounds how many outbound requests run at once', async () => {
		let active = 0;
		let maxActive = 0;
		const fetchMock = vi.fn(async () => {
			active += 1;
			maxActive = Math.max(maxActive, active);
			await new Promise((resolve) => setTimeout(resolve, 5));
			active -= 1;
			return jsonResponse(photoPayload);
		});
		vi.stubGlobal('fetch', fetchMock);

		await Promise.all(
			Array.from({ length: 20 }, (_, offset) => getStationPhotoData('de', 100 + offset))
		);

		expect(maxActive).toBeLessThanOrEqual(5);
	});

	it('keeps entries that are still being read when the cache is full', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => jsonResponse(photoPayload))
		);

		for (let stationIdGer = 0; stationIdGer < 200; stationIdGer += 1) {
			await getStationPhotoData('de', stationIdGer);
		}
		// Touch the oldest entry, then overflow the cache.
		await getStationPhotoData('de', 0);
		await getStationPhotoData('de', 300);

		expect(peekStationPhoto('de', 0)).toBeDefined();
		expect(peekStationPhoto('de', 1)).toBeUndefined();
	});

	it('keeps at most 200 entries, dropping the oldest', async () => {
		const fetchMock = vi.fn(async () => jsonResponse(photoPayload));
		vi.stubGlobal('fetch', fetchMock);

		for (let stationIdGer = 0; stationIdGer < 201; stationIdGer += 1) {
			await getStationPhotoData('de', stationIdGer);
		}

		expect(peekStationPhoto('de', 0)).toBeUndefined();
		expect(peekStationPhoto('de', 1)).toBeDefined();
		expect(peekStationPhoto('de', 200)).toBeDefined();
	});
});

describe('peekStationPhoto', () => {
	it('distinguishes unknown from known-empty', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => jsonResponse({ stations: [{ photos: [] }] }))
		);

		expect(peekStationPhoto('de', 5)).toBeUndefined();
		await getStationPhotoData('de', 5);
		expect(peekStationPhoto('de', 5)).toEqual({
			photoBaseUrl: 'https://api.railway-stations.org/photos',
			photos: []
		});
	});
});
