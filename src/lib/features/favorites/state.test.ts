import { beforeEach, describe, expect, it, vi } from 'vitest';

async function loadModule() {
	vi.resetModules();
	return await import('./state.svelte');
}

beforeEach(() => {
	localStorage.clear();
});

describe('favorites', () => {
	it('toggles a station on and off while keeping order', async () => {
		const { favorites } = await loadModule();
		favorites.load();
		favorites.toggle(1);
		favorites.toggle(2);
		expect(favorites.evas).toEqual([1, 2]);
		expect(favorites.has(1)).toBe(true);
		expect(favorites.count).toBe(2);
		favorites.toggle(1);
		expect(favorites.evas).toEqual([2]);
		expect(favorites.has(1)).toBe(false);
	});

	it('hydrates from local storage once', async () => {
		localStorage.setItem('station_favorites', JSON.stringify([7, 8]));
		const { favorites } = await loadModule();
		favorites.load();
		localStorage.setItem('station_favorites', JSON.stringify([9]));
		favorites.load();
		expect(favorites.evas).toEqual([7, 8]);
	});

	it('reloads when another tab changes the favorites', async () => {
		const { favorites } = await loadModule();
		favorites.load();
		localStorage.setItem('station_favorites', JSON.stringify([3]));
		window.dispatchEvent(new StorageEvent('storage', { key: 'station_favorites' }));
		expect(favorites.evas).toEqual([3]);
	});

	it('ignores storage events for other keys', async () => {
		const { favorites } = await loadModule();
		favorites.load();
		localStorage.setItem('station_favorites', JSON.stringify([3]));
		window.dispatchEvent(new StorageEvent('storage', { key: 'something_else' }));
		expect(favorites.evas).toEqual([]);
	});

	it('recovers from corrupt JSON', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		localStorage.setItem('station_favorites', '{oops');
		const { favorites } = await loadModule();
		favorites.load();
		expect(favorites.evas).toEqual([]);
		expect(error).toHaveBeenCalled();
	});

	it('keeps state when storage writes fail', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { favorites } = await loadModule();
		favorites.load();
		const broken = {
			...localStorage,
			setItem: () => {
				throw new Error('blocked');
			}
		} as Storage;
		vi.stubGlobal('localStorage', broken);
		favorites.toggle(4);
		expect(favorites.evas).toEqual([4]);
		expect(error).toHaveBeenCalled();
		vi.unstubAllGlobals();
	});

	it('clears everything', async () => {
		const { favorites } = await loadModule();
		favorites.load();
		favorites.toggle(1);
		favorites.clear();
		expect(favorites.evas).toEqual([]);
		expect(JSON.parse(localStorage.getItem('station_favorites') ?? 'null')).toEqual([]);
	});
});
