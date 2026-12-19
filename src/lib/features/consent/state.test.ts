import { beforeEach, describe, expect, it, vi } from 'vitest';

async function loadModule() {
	vi.resetModules();
	return await import('./state.svelte');
}

beforeEach(() => {
	localStorage.clear();
});

describe('consent state', () => {
	it('loads the stored consent once and persists a new choice', async () => {
		localStorage.setItem('station_cookie_consent', 'all');

		const { consent } = await loadModule();
		expect(consent.decided).toBe(false);

		consent.load();
		expect(consent.choice).toBe('all');
		expect(consent.decided).toBe(true);

		// Later storage changes are ignored: load runs once per app lifetime.
		localStorage.setItem('station_cookie_consent', 'essential');
		consent.load();
		expect(consent.choice).toBe('all');

		consent.choose('essential');
		expect(consent.choice).toBe('essential');
		expect(localStorage.getItem('station_cookie_consent')).toBe('essential');
	});

	it('ignores an unknown stored value', async () => {
		localStorage.setItem('station_cookie_consent', 'maybe');

		const { consent } = await loadModule();
		consent.load();

		expect(consent.choice).toBeNull();
		expect(consent.decided).toBe(false);
	});
});
