// RequestEvent and form-request builders for calling load functions and
// actions directly, without a running server.
import type { RequestEvent } from '@sveltejs/kit';
import { isRedirect } from '@sveltejs/kit';
import { expect, vi } from 'vitest';

type EventOverrides = Omit<Partial<RequestEvent>, 'locals'> & {
	locals?: { user?: unknown; session?: unknown } & Record<string, unknown>;
};

/** A minimal RequestEvent; override any field you need. */
export function requestEvent(overrides: EventOverrides = {}): RequestEvent {
	const url = overrides.url ?? new URL('http://localhost/');
	const event = {
		cookies: {
			get: vi.fn(),
			getAll: vi.fn(() => []),
			set: vi.fn(),
			delete: vi.fn(),
			serialize: vi.fn()
		},
		fetch: vi.fn(),
		getClientAddress: () => '127.0.0.1',
		locals: { user: null, session: null },
		params: {},
		platform: undefined,
		request: new Request(url),
		route: { id: '/' },
		setHeaders: vi.fn(),
		url,
		isDataRequest: false,
		isSubRequest: false,
		...overrides
	};
	return event as unknown as RequestEvent;
}

/** A POST Request whose `formData()` yields the given fields. */
export function formRequest(fields: Record<string, string>, url = 'http://localhost/'): Request {
	return new Request(url, {
		method: 'POST',
		body: new URLSearchParams(fields),
		headers: { 'content-type': 'application/x-www-form-urlencoded' }
	});
}

/** Assert that a load/action rejects with a redirect to the expected location. */
export async function expectRedirect(
	promise: Promise<unknown>,
	expected: { status: number; location: string }
): Promise<void> {
	try {
		await promise;
	} catch (error) {
		if (!isRedirect(error)) throw error;
		expect(error.status).toBe(expected.status);
		expect(error.location).toBe(expected.location);
		return;
	}
	throw new Error('Expected a redirect, but the promise resolved');
}
