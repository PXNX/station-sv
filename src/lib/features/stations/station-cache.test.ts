import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	clearStationCache,
	getAllCachedStations,
	getCachedStations,
	rememberStations
} from './station-cache';
import { mockStations } from '#lib/mocks';
import type { StationResult } from '#lib/types';

const station = (eva: number): StationResult => ({
	...mockStations[0],
	eva,
	name: `Station ${eva}`
});

beforeEach(() => {
	localStorage.clear();
	clearStationCache();
	vi.useRealTimers();
});

describe('rememberStations', () => {
	it('does nothing for an empty list', () => {
		const setItem = vi.spyOn(Storage.prototype, 'setItem');
		rememberStations([]);
		expect(setItem).not.toHaveBeenCalled();
	});

	it('stores stations and returns them in the requested order', () => {
		rememberStations([station(1), station(2)]);
		expect(getCachedStations([2, 1]).map((s) => s.eva)).toEqual([2, 1]);
	});

	it('skips missing entries and keeps duplicates', () => {
		rememberStations([station(1)]);
		expect(getCachedStations([1, 99, 1]).map((s) => s.eva)).toEqual([1, 1]);
	});

	it('refreshes savedAt so the newest station comes first', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
		rememberStations([station(1)]);
		vi.setSystemTime(new Date('2026-01-02T00:00:00Z'));
		rememberStations([station(2)]);
		vi.setSystemTime(new Date('2026-01-03T00:00:00Z'));
		rememberStations([station(1)]);
		expect(getAllCachedStations().map((s) => s.eva)).toEqual([1, 2]);
	});

	it('keeps at most 150 entries, dropping the oldest', () => {
		vi.useFakeTimers();
		for (let eva = 0; eva < 151; eva += 1) {
			vi.setSystemTime(new Date(2026, 0, 1, 0, 0, eva));
			rememberStations([station(eva)]);
		}
		const all = getAllCachedStations();
		expect(all).toHaveLength(150);
		expect(all.map((s) => s.eva)).not.toContain(0);
		expect(all.map((s) => s.eva)).toContain(150);
	});

	it('survives a full or blocked storage', () => {
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('QuotaExceededError');
		});
		expect(() => rememberStations([station(1)])).not.toThrow();
	});

	it('persists writes after the debounce and flushes on pagehide', () => {
		vi.useFakeTimers();
		rememberStations([station(1)]);
		expect(localStorage.getItem('station_cache_v1')).toBeNull();

		vi.advanceTimersByTime(250);
		const written = JSON.parse(localStorage.getItem('station_cache_v1') ?? '{}');
		expect(written[1].station.eva).toBe(1);

		rememberStations([station(2)]);
		expect(JSON.parse(localStorage.getItem('station_cache_v1') ?? '{}')[2]).toBeUndefined();

		window.dispatchEvent(new Event('pagehide'));
		expect(JSON.parse(localStorage.getItem('station_cache_v1') ?? '{}')[2].station.eva).toBe(2);
	});
});

describe('reading the cache', () => {
	it('falls back to an empty cache for corrupt JSON', () => {
		localStorage.setItem('station_cache_v1', '{oops');
		expect(getAllCachedStations()).toEqual([]);
		expect(getCachedStations([1])).toEqual([]);
	});

	it('returns empty when storage itself throws', () => {
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new Error('blocked');
		});
		expect(getAllCachedStations()).toEqual([]);
	});

	it('clears the cache', () => {
		rememberStations([station(1)]);
		clearStationCache();
		expect(getAllCachedStations()).toEqual([]);
	});
});
