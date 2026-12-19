import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestEvent } from '../../../../test/helpers/event';
import { deferred, jsonResponse } from '../../../../test/helpers/http';

vi.mock('#lib/server/db', async () => ({ db: (await import('#lib/server/db.mock')).db }));

import { load } from './+page.server';
import { clearPhotoCache } from '#lib/server/photo-cache';

type LoadData = NonNullable<Awaited<ReturnType<typeof load>>>;
type LoadEvent = Parameters<typeof load>[0];

async function loadStation(eva: string): Promise<LoadData> {
	return (await load(requestEvent({ params: { eva } }) as unknown as LoadEvent)) as LoadData;
}

beforeEach(() => {
	clearPhotoCache();
});

describe('station page load', () => {
	it.each([
		['abc', 400],
		['1', 404]
	])('rejects %s with status %i', async (eva, status) => {
		await expect(loadStation(eva)).rejects.toMatchObject({ status });
	});

	it('returns the page before the photo host answers', async () => {
		const pending = deferred<Response>();
		const fetchMock = vi.fn(() => pending.promise);
		vi.stubGlobal('fetch', fetchMock);

		const data = await loadStation('8011160');

		expect(data.station.name).toBe('Berlin Hbf');
		expect(data.operations?.ds100).toBe('BHF');
		expect(data.pdfUrl).toMatch(/\/105\.pdf$/);
		expect(data.photoData).toBeInstanceOf(Promise);
		expect(fetchMock).toHaveBeenCalledOnce();

		pending.resolve(
			jsonResponse({
				photoBaseUrl: 'https://photos.example',
				stations: [{ photos: [{ path: '/one.jpg', photographer: 'Ada' }] }]
			})
		);
		await expect(data.photoData).resolves.toEqual({
			photoBaseUrl: 'https://photos.example',
			photos: [{ path: '/one.jpg', photographer: 'Ada' }]
		});
	});

	it('resolves the photo promise to null when the host fails', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				throw new Error('down');
			})
		);

		const data = await loadStation('8011160');

		await expect(data.photoData).resolves.toBeNull();
	});

	it('skips the photo lookup without a German id', async () => {
		const fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);

		const data = await loadStation('8007777');

		expect(fetchMock).not.toHaveBeenCalled();
		await expect(data.photoData).resolves.toBeNull();
		expect(data.pdfUrl).toBeNull();
	});
});
