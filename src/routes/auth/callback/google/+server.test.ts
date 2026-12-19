import type { RequestEvent } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { jsonResponse } from '../../../../../test/helpers/http';
import { requestEvent } from '../../../../../test/helpers/event';

vi.mock('#lib/server/db', async () => ({ db: (await import('#lib/server/db.mock')).db }));

vi.mock('#lib/server/auth', async (importOriginal) => {
	const original = await importOriginal<typeof import('#lib/server/auth')>();
	return {
		...original,
		google: {
			validateAuthorizationCode: vi.fn(async () => ({ accessToken: () => 'access-token' }))
		},
		generateSessionToken: () => 'session-token',
		createSession: vi.fn(async () => ({ expiresAt: new Date() }))
	};
});

import { GET } from './+server';
import { createSession } from '#lib/server/auth';

function cookieJar(values: Record<string, string>) {
	const jar = { ...values };
	return {
		jar,
		cookies: {
			get: (name: string) => jar[name],
			getAll: () => Object.entries(jar).map(([name, value]) => ({ name, value })),
			set: vi.fn((name: string, value: string) => {
				jar[name] = value;
			}),
			delete: vi.fn((name: string) => {
				delete jar[name];
			}),
			serialize: vi.fn()
		}
	};
}

function callbackEvent(search: string, jarValues: Record<string, string>) {
	vi.spyOn(console, 'log').mockImplementation(() => {});
	vi.spyOn(console, 'error').mockImplementation(() => {});
	const { cookies, jar } = cookieJar(jarValues);
	const event = requestEvent({
		url: new URL(`http://localhost/auth/callback/google${search}`),
		cookies: cookies as unknown as RequestEvent['cookies']
	});
	return { event, cookies, jar };
}

describe('Google OAuth callback', () => {
	it('rejects a missing state cookie and a state mismatch', async () => {
		vi.stubGlobal('fetch', vi.fn());

		const missing = callbackEvent('?code=abc&state=random', {});
		const missingResponse = await GET(missing.event as never);
		expect(missingResponse.status).toBe(400);
		expect(await missingResponse.text()).toBe('Invalid request');

		const mismatch = callbackEvent('?code=abc&state=wrong', {
			google_oauth_state: 'random|%2Ffavorites',
			google_code_verifier: 'verifier'
		});
		const mismatchResponse = await GET(mismatch.event as never);
		expect(mismatchResponse.status).toBe(400);
		expect(await mismatchResponse.text()).toBe('Invalid state');
	});

	it('completes a valid login with a session cookie and clears the OAuth cookies', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				jsonResponse({
					email: 'traveler@example.com',
					sub: 'mock-user',
					name: 'Mira Traveler',
					picture: null
				})
			)
		);

		const { event, cookies, jar } = callbackEvent('?code=abc&state=random', {
			google_oauth_state: 'random|%2Ffavorites',
			google_code_verifier: 'verifier'
		});
		const response = await GET(event as never);

		expect(response.status).toBe(302);
		expect(response.headers.get('Location')).toBe('/favorites');
		expect(cookies.set).toHaveBeenCalledWith('session', 'session-token', expect.any(Object));
		expect(jar.google_oauth_state).toBeUndefined();
		expect(jar.google_code_verifier).toBeUndefined();
		expect(createSession).toHaveBeenCalledWith('session-token', 'mock-user');
	});

	it('never redirects off-site even when the stored redirect is hostile', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				jsonResponse({
					email: 'traveler@example.com',
					sub: 'mock-user',
					name: 'Mira Traveler',
					picture: null
				})
			)
		);

		const { event } = callbackEvent('?code=abc&state=random', {
			google_oauth_state: 'random|%2F%2Fevil.com',
			google_code_verifier: 'verifier'
		});
		const response = await GET(event as never);

		expect(response.status).toBe(302);
		expect(response.headers.get('Location')).toBe('/');
	});
});
