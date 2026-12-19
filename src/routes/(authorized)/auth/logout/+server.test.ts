import { describe, expect, it, vi } from 'vitest';
import { expectRedirect, requestEvent } from '../../../../../test/helpers/event';

vi.mock('#lib/server/auth', () => ({ invalidateSession: vi.fn() }));

import { POST } from './+server';
import { invalidateSession } from '#lib/server/auth';

describe('logout endpoint', () => {
	it('invalidates the session, clears the cookie and redirects home', async () => {
		const event = requestEvent({ locals: { session: { id: 'sid' } } });

		await expectRedirect(POST(event as never), { status: 302, location: '/' });

		expect(invalidateSession).toHaveBeenCalledWith('sid');
		expect(event.cookies.delete).toHaveBeenCalledWith('session', { path: '/' });
	});

	it('still clears the cookie and redirects without a session', async () => {
		const event = requestEvent();

		await expectRedirect(POST(event as never), { status: 302, location: '/' });

		expect(invalidateSession).not.toHaveBeenCalled();
		expect(event.cookies.delete).toHaveBeenCalledWith('session', { path: '/' });
	});
});
