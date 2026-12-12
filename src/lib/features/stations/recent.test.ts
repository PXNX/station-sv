import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockStations } from '#lib/mocks';
import type { StationResult } from '#lib/types';

const station = (eva: number): StationResult => ({
	...mockStations[0],
	eva,
	name: `Station ${eva}`
});

async function loadModule() {
	vi.resetModules();
	return await import('./recent.svelte');
}

beforeEach(() => {
	localStorage.clear();
});

describe('recentlyViewed', () => {
	it('puts the newest station first', async () => {
		const { recentlyViewed } = await loadModule();
		recentlyViewed.load();
		recentlyViewed.visit(station(1));
		recentlyViewed.visit(station(2));
		expect(recentlyViewed.stations.map((s) => s.eva)).toEqual([2, 1]);
	});

	it('moves a revisited station to the front without duplicating it', async () => {
		const { recentlyViewed } = await loadModule();
		recentlyViewed.load();
		recentlyViewed.visit(station(1));
		recentlyViewed.visit(station(2));
		recentlyViewed.visit(station(1));
		expect(recentlyViewed.stations.map((s) => s.eva)).toEqual([1, 2]);
	});

	it('caps the history at eight stations', async () => {
		const { recentlyViewed } = await loadModule();
		recentlyViewed.load();
		for (let eva = 0; eva < 9; eva += 1) recentlyViewed.visit(station(eva));
		expect(recentlyViewed.stations).toHaveLength(8);
		expect(recentlyViewed.stations.map((s) => s.eva)).not.toContain(0);
	});

	it('loads persisted stations only once', async () => {
		localStorage.setItem('station_recently_viewed', JSON.stringify([station(5)]));
		const { recentlyViewed } = await loadModule();
		recentlyViewed.load();
		localStorage.setItem('station_recently_viewed', JSON.stringify([station(6)]));
		recentlyViewed.load();
		expect(recentlyViewed.stations.map((s) => s.eva)).toEqual([5]);
	});

	it('clears both memory and storage', async () => {
		const { recentlyViewed } = await loadModule();
		recentlyViewed.load();
		recentlyViewed.visit(station(1));
		recentlyViewed.clear();
		expect(recentlyViewed.stations).toEqual([]);
		expect(JSON.parse(localStorage.getItem('station_recently_viewed') ?? 'null')).toEqual([]);
	});

	it.each([
		['corrupt JSON', '{oops'],
		['a non-array value', '{"eva":1}']
	])('ignores %s', async (_label, value) => {
		localStorage.setItem('station_recently_viewed', value);
		const { recentlyViewed } = await loadModule();
		recentlyViewed.load();
		expect(recentlyViewed.stations).toEqual([]);
	});

	it('keeps working when storage writes fail', async () => {
		const { recentlyViewed } = await loadModule();
		recentlyViewed.load();
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('blocked');
		});
		expect(() => recentlyViewed.visit(station(1))).not.toThrow();
		expect(recentlyViewed.stations).toHaveLength(1);
	});
});
