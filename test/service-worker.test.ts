import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listeners } from '$app/service-worker';
import { version } from '$app/env';
import '../src/service-worker';

// A Map-backed stand-in for the worker's CacheStorage.
class FakeCache {
	entries = new Map<string, Response>();

	async match(request: Request | string): Promise<Response | undefined> {
		const key =
			typeof request === 'string' ? new URL(request, 'http://localhost').href : request.url;
		return this.entries.get(key)?.clone();
	}

	async put(request: Request, response: Response): Promise<void> {
		this.entries.set(request.url, response.clone());
	}

	async add(url: string): Promise<void> {
		this.entries.set(new URL(url, 'http://localhost').href, new Response('cached'));
	}
}

class FakeCacheStorage {
	stores = new Map<string, FakeCache>();

	async open(name: string): Promise<FakeCache> {
		if (!this.stores.has(name)) this.stores.set(name, new FakeCache());
		return this.stores.get(name)!;
	}

	async keys(): Promise<string[]> {
		return [...this.stores.keys()];
	}

	async delete(name: string): Promise<boolean> {
		return this.stores.delete(name);
	}
}

const CACHE = `cache-${version}`;

interface FetchEventLike {
	request: { url: string; method: string; mode: string; destination: string };
	respondWith: (response: Promise<Response>) => void;
	waitUntil: (promise: Promise<unknown>) => void;
}

function dispatchFetch(request: FetchEventLike['request']) {
	const event: FetchEventLike = {
		request,
		respondWith: vi.fn(),
		waitUntil: vi.fn()
	};
	(listeners.fetch as (event: FetchEventLike) => void)(event);
	return event;
}

beforeEach(() => {
	vi.stubGlobal('caches', new FakeCacheStorage());
});

describe('service worker fetch handling', () => {
	it('serves the offline page when a navigation fails and nothing is cached', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				throw new Error('offline');
			})
		);
		const cache = await (caches as unknown as FakeCacheStorage).open(CACHE);
		await cache.put(new Request('http://localhost/offline'), new Response('offline page'));

		const event = dispatchFetch({
			url: 'http://localhost/station/8011160',
			method: 'GET',
			mode: 'navigate',
			destination: ''
		});
		const response = await (event.respondWith as ReturnType<typeof vi.fn>).mock.calls[0][0];

		expect(await response.text()).toBe('offline page');
	});

	it('prefers the exact cached page over the offline page', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				throw new Error('offline');
			})
		);
		const cache = await (caches as unknown as FakeCacheStorage).open(CACHE);
		await cache.put(new Request('http://localhost/station/8011160'), new Response('station page'));
		await cache.put(new Request('http://localhost/offline'), new Response('offline page'));

		const event = dispatchFetch({
			url: 'http://localhost/station/8011160',
			method: 'GET',
			mode: 'navigate',
			destination: ''
		});
		const response = await (event.respondWith as ReturnType<typeof vi.fn>).mock.calls[0][0];

		expect(await response.text()).toBe('station page');
	});

	it('never caches auth endpoints but caches a normal page', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response('hello'))
		);

		const login = dispatchFetch({
			url: 'http://localhost/auth/login',
			method: 'GET',
			mode: 'cors',
			destination: ''
		});
		const apiAuth = dispatchFetch({
			url: 'http://localhost/api/auth/session',
			method: 'GET',
			mode: 'cors',
			destination: ''
		});
		expect(login.respondWith).not.toHaveBeenCalled();
		expect(apiAuth.respondWith).not.toHaveBeenCalled();

		const page = dispatchFetch({
			url: 'http://localhost/about',
			method: 'GET',
			mode: 'cors',
			destination: ''
		});
		expect(page.respondWith).toHaveBeenCalledOnce();
		const response = await (page.respondWith as ReturnType<typeof vi.fn>).mock.calls[0][0];
		expect(await response.text()).toBe('hello');

		const cache = await (caches as unknown as FakeCacheStorage).open(CACHE);
		expect(await (await cache.match(new Request('http://localhost/about')))?.text()).toBe('hello');
	});
});
