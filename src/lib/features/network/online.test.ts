import { beforeEach, describe, expect, it, vi } from 'vitest';

async function loadModule() {
	vi.resetModules();
	return await import('./online.svelte');
}

function setNavigatorOnline(value: boolean) {
	Object.defineProperty(navigator, 'onLine', { configurable: true, value });
}

beforeEach(() => {
	setNavigatorOnline(true);
});

describe('network', () => {
	it('reads the initial connectivity', async () => {
		setNavigatorOnline(false);
		const { network } = await loadModule();
		network.start();
		expect(network.online).toBe(false);
	});

	it('follows offline and online events', async () => {
		const { network } = await loadModule();
		network.start();
		window.dispatchEvent(new Event('offline'));
		expect(network.online).toBe(false);
		window.dispatchEvent(new Event('online'));
		expect(network.online).toBe(true);
	});

	it('registers listeners only once', async () => {
		const addEventListener = vi.spyOn(window, 'addEventListener');
		const { network } = await loadModule();
		network.start();
		network.start();
		expect(addEventListener.mock.calls.filter(([type]) => type === 'online')).toHaveLength(1);
		expect(addEventListener.mock.calls.filter(([type]) => type === 'offline')).toHaveLength(1);
	});
});
