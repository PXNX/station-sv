import { validateSessionToken } from '#lib/server/auth';
import type { Handle } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';
import { DEV_AUTH, MOCK_DB } from '$app/env/private';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get('session');

	if (token) {
		const result = await validateSessionToken(token);
		if (result) {
			event.locals.user = result.user;
			event.locals.session = result.session;
		}
	}

	// `DEV_AUTH=admin|user bun run dev:mock` fakes a signed-in viewer so every
	// screen can be tested against the in-memory database. Never runs in a
	// production build.
	if (dev && MOCK_DB && DEV_AUTH && !event.locals.user) {
		event.locals.user = {
			id: DEV_AUTH === 'admin' ? 'mock-admin' : 'mock-user',
			email: DEV_AUTH === 'admin' ? 'admin@example.com' : 'traveler@example.com',
			name: DEV_AUTH === 'admin' ? 'Ada Admin' : 'Mira Traveler',
			picture: null,
			isAdmin: DEV_AUTH === 'admin'
		};
		event.locals.session = {
			id: 'mock-session',
			expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
		};
	}

	if (!event.locals.user) {
		event.locals.user = null;
		event.locals.session = null;
	}

	return resolve(event);
};
