import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sha256 } from '@oslojs/crypto/sha2';
import { encodeHexLowerCase } from '@oslojs/encoding';

// The real app stores the hash of the cookie token as the session id.
const sessionId = encodeHexLowerCase(sha256(new TextEncoder().encode('abc')));
const future = new Date(Date.now() + 60 * 60 * 1000);
const rows = [
	{
		user: {
			id: 'user-1',
			email: 'traveler@example.com',
			name: 'Mira',
			picture: null,
			isAdmin: false
		},
		session: { id: sessionId, userId: 'user-1', expiresAt: future }
	}
];

const selectMock = vi.fn(() => ({
	from: () => ({
		innerJoin: () => ({
			where: () => Promise.resolve(rows)
		})
	})
}));
const deleteMock = vi.fn(() => ({
	where: () => Promise.resolve()
}));

vi.mock('#lib/server/db', () => ({
	db: { select: selectMock, delete: deleteMock }
}));

const { clearSessionCache, invalidateSession, validateSessionToken } = await import('./auth');

beforeEach(() => {
	clearSessionCache();
	selectMock.mockClear();
	deleteMock.mockClear();
});

describe('validateSessionToken', () => {
	it('validates the same token once per short window instead of on every request', async () => {
		const first = await validateSessionToken('abc');
		const second = await validateSessionToken('abc');

		expect(first?.user.id).toBe('user-1');
		expect(second).toBe(first);
		expect(selectMock).toHaveBeenCalledOnce();
	});

	it('asks the database again after logout', async () => {
		const first = await validateSessionToken('abc');
		await invalidateSession(first!.session.id);
		await validateSessionToken('abc');

		expect(selectMock).toHaveBeenCalledTimes(2);
	});
});
