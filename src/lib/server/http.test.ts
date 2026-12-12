import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchJsonWithTimeout, fetchWithTimeout } from './http';

const jsonResponse = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json' }
	});

/** A fetch that only settles when its abort signal fires. */
function hangingFetch() {
	return vi.fn(
		(_url: string | URL | Request, init?: RequestInit) =>
			new Promise<Response>((_resolve, reject) => {
				init?.signal?.addEventListener('abort', () =>
					reject(new DOMException('Aborted', 'AbortError'))
				);
			})
	);
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

describe('fetchWithTimeout', () => {
	it('returns the response when fetch is fast enough', async () => {
		const response = jsonResponse({ ok: true });
		const fetchMock = vi.fn(async () => response);
		vi.stubGlobal('fetch', fetchMock);

		await expect(fetchWithTimeout('https://example.com')).resolves.toBe(response);
		expect(fetchMock).toHaveBeenCalledOnce();
	});

	it('aborts after the default 1800 ms', async () => {
		vi.useFakeTimers();
		const fetchMock = hangingFetch();
		vi.stubGlobal('fetch', fetchMock);

		const request = fetchWithTimeout('https://example.com');
		const assertion = expect(request).rejects.toMatchObject({ name: 'AbortError' });
		await vi.advanceTimersByTimeAsync(1800);
		await assertion;
		expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
	});

	it('honours a custom timeout', async () => {
		vi.useFakeTimers();
		vi.stubGlobal('fetch', hangingFetch());

		const request = fetchWithTimeout('https://example.com', {}, 50);
		const assertion = expect(request).rejects.toMatchObject({ name: 'AbortError' });
		await vi.advanceTimersByTimeAsync(49);
		expect(vi.getTimerCount()).toBe(1);
		await vi.advanceTimersByTimeAsync(1);
		await assertion;
	});

	it('forwards an already aborted signal', async () => {
		const controller = new AbortController();
		controller.abort();
		const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
			expect(init?.signal?.aborted).toBe(true);
			return jsonResponse({});
		});
		vi.stubGlobal('fetch', fetchMock);

		await fetchWithTimeout('https://example.com', { signal: controller.signal });
	});

	it('rejects a non-Response result', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => ({}) as unknown as Response)
		);
		await expect(fetchWithTimeout('https://example.com')).rejects.toThrow(
			'Invalid response from fetch'
		);
	});

	it('clears its timer after success and failure', async () => {
		vi.useFakeTimers();
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => jsonResponse({}))
		);
		await fetchWithTimeout('https://example.com');
		expect(vi.getTimerCount()).toBe(0);

		vi.stubGlobal(
			'fetch',
			vi.fn(async () => Promise.reject(new Error('down')))
		);
		await expect(fetchWithTimeout('https://example.com')).rejects.toThrow('down');
		expect(vi.getTimerCount()).toBe(0);
	});
});

describe('fetchJsonWithTimeout', () => {
	it('parses JSON from a successful response', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => jsonResponse({ stations: [1, 2] }))
		);
		await expect(fetchJsonWithTimeout('https://example.com')).resolves.toEqual({
			stations: [1, 2]
		});
	});

	it('returns null for an HTTP error without reading the body', async () => {
		const response = jsonResponse({}, 500);
		const json = vi.spyOn(response, 'json');
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => response)
		);
		await expect(fetchJsonWithTimeout('https://example.com')).resolves.toBeNull();
		expect(json).not.toHaveBeenCalled();
	});

	it('logs and returns null for invalid JSON', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.stubGlobal(
			'fetch',
			vi.fn(
				async () => new Response('not json', { headers: { 'content-type': 'application/json' } })
			)
		);
		await expect(fetchJsonWithTimeout('https://example.com')).resolves.toBeNull();
		expect(error).toHaveBeenCalled();
	});

	it('warns instead of erroring on a timeout', async () => {
		vi.useFakeTimers();
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.stubGlobal('fetch', hangingFetch());

		const request = fetchJsonWithTimeout('https://example.com');
		const assertion = expect(request).resolves.toBeNull();
		await vi.advanceTimersByTimeAsync(1800);
		await assertion;

		expect(warn).toHaveBeenCalledOnce();
		expect(error).not.toHaveBeenCalled();
	});

	it('logs network failures and returns null', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => Promise.reject(new Error('down')))
		);
		await expect(fetchJsonWithTimeout('https://example.com')).resolves.toBeNull();
		expect(error).toHaveBeenCalled();
	});
});
