// src/lib/server/db.mock.ts
// A real (WASM) Postgres for development and tests: PGlite runs the actual
// Drizzle migrations and seeds the shared mock fixtures. Only imported when
// MOCK_DB=1 in dev, so production never loads it.
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { sha256 } from '@oslojs/crypto/sha2';
import { encodeHexLowerCase } from '@oslojs/encoding';
import migration0000 from '../../../drizzle/0000_empty_puppet_master.sql?raw';
import migration0001 from '../../../drizzle/0001_station_operations.sql?raw';
import migration0002 from '../../../drizzle/0002_admin_queue_indexes.sql?raw';
import {
	mockOperations,
	mockPendingEdits,
	mockSessions,
	mockStationRows,
	mockUsers
} from '#lib/mocks';
import * as schema from './schema';

const client = new PGlite();
await client.exec(migration0000);
await client.exec(migration0001);
await client.exec(migration0002);

// The checked-in migrations predate the category columns in schema.ts.
await client.exec(`
	ALTER TABLE stations ADD COLUMN IF NOT EXISTS category integer NOT NULL DEFAULT 7;
	ALTER TABLE stations ADD COLUMN IF NOT EXISTS price_category integer;
`);

// PGlite does not ship pg_trgm. Emulate the pieces the fuzzy search query uses
// so the real query runs instead of always falling back to LIKE.
await client.exec(`
	CREATE OR REPLACE FUNCTION similarity(a text, b text) RETURNS real AS $$
		SELECT CASE
			WHEN a IS NULL OR b IS NULL THEN 0
			WHEN lower(a) = lower(b) THEN 1
			WHEN lower(a) LIKE lower(b) || '%' THEN 0.8
			WHEN lower(a) LIKE '%' || lower(b) || '%' THEN 0.6
			ELSE 0.2
		END
	$$ LANGUAGE sql IMMUTABLE;

	CREATE OR REPLACE FUNCTION mock_similar(a text, b text) RETURNS boolean AS $$
		SELECT similarity(a, b) > 0.3
	$$ LANGUAGE sql IMMUTABLE;

	CREATE OPERATOR % (
		LEFTARG = text,
		RIGHTARG = text,
		PROCEDURE = mock_similar
	);
`);

export const db = drizzle(client, { schema });

/** The raw PGlite client, for transaction control in tests (see test/helpers/db.ts). */
export const pgClient = client;

function sessionId(token: string) {
	return encodeHexLowerCase(sha256(new TextEncoder().encode(token)));
}

const thirtyDays = 30 * 24 * 60 * 60 * 1000;
const expiresAt = new Date(Date.now() + thirtyDays);

await db.insert(schema.stations).values(
	mockStationRows.map(({ photoUrl, ...row }) => {
		// photoUrl is presentation-only and has no database column.
		void photoUrl;
		return row;
	})
);
await db.insert(schema.stationOperations).values(mockOperations);
await db.insert(schema.users).values(mockUsers);
await db.insert(schema.sessions).values(
	mockSessions.map(({ token, userId }) => ({
		id: sessionId(token),
		userId,
		expiresAt
	}))
);
await db.insert(schema.pendingEdits).values(mockPendingEdits);

/** Session cookie value for the seeded admin / regular user. */
export const mockSessionTokens = {
	admin: 'mock-admin-session',
	user: 'mock-user-session'
} as const;
