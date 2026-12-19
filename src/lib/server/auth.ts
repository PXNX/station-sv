// src/lib/server/auth.ts
import { Google } from 'arctic';
import { encodeBase32LowerCaseNoPadding, encodeHexLowerCase } from '@oslojs/encoding';
import { sha256 } from '@oslojs/crypto/sha2';
import { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } from '$app/env/private';
import { db } from './db';
import { eq } from 'drizzle-orm';
import { sessions, users } from './schema';

export const google = new Google(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI);

/** Post-login redirects may only point inside this site (no open redirect). */
export function safeRedirectPath(value: string | null | undefined, fallback = '/'): string {
	if (!value) return fallback;
	return value.startsWith('/') && !value.startsWith('//') ? value : fallback;
}

export function generateSessionToken(): string {
	const bytes = new Uint8Array(20);
	crypto.getRandomValues(bytes);
	return encodeBase32LowerCaseNoPadding(bytes);
}

export async function createSession(token: string, userId: string) {
	const sessionId = encodeHexLowerCase(sha256(new TextEncoder().encode(token)));
	const session = {
		id: sessionId,
		userId,
		expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30) // 30 days
	};
	await db.insert(sessions).values(session);
	return session;
}

type SessionResult = {
	session: typeof sessions.$inferSelect;
	user: typeof users.$inferSelect;
} | null;

/**
 * Checking the cookie on every request would otherwise mean one database
 * roundtrip per request. A 30 second memo keeps that to one per window: user
 * data changes rarely, and any change converges within the TTL.
 */
const SESSION_CACHE_TTL_MS = 30 * 1000;
const MAX_CACHED_SESSIONS = 500;
const sessionCache = new Map<string, { result: SessionResult; expiresAt: number }>();

function cacheSession(sessionId: string, result: SessionResult) {
	if (sessionCache.size >= MAX_CACHED_SESSIONS) {
		const oldest = sessionCache.keys().next().value;
		if (oldest !== undefined) sessionCache.delete(oldest);
	}
	sessionCache.set(sessionId, { result, expiresAt: Date.now() + SESSION_CACHE_TTL_MS });
}

export async function validateSessionToken(token: string) {
	const sessionId = encodeHexLowerCase(sha256(new TextEncoder().encode(token)));

	const cached = sessionCache.get(sessionId);
	if (cached && cached.expiresAt > Date.now()) return cached.result;

	const result = await db
		.select({ user: users, session: sessions })
		.from(sessions)
		.innerJoin(users, eq(sessions.userId, users.id))
		.where(eq(sessions.id, sessionId));

	if (result.length === 0) {
		cacheSession(sessionId, null);
		return null;
	}

	const { user, session } = result[0];

	if (Date.now() >= session.expiresAt.getTime()) {
		await db.delete(sessions).where(eq(sessions.id, session.id));
		return null;
	}

	const validated = { session, user };
	cacheSession(sessionId, validated);
	return validated;
}

export async function invalidateSession(sessionId: string) {
	sessionCache.delete(sessionId);
	await db.delete(sessions).where(eq(sessions.id, sessionId));
}

/** Drop memoized sessions; used by tests so cases cannot see each other's entries. */
export function clearSessionCache() {
	sessionCache.clear();
}
