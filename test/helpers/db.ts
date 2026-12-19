// Database helpers for handler tests. Mock the db module at the top of a test
// file with:
//   vi.mock('#lib/server/db', async () => ({ db: (await import('#lib/server/db.mock')).db }));
// Each test file then gets its own in-memory PGlite instance.
import { pgClient } from '#lib/server/db.mock';

/** Run `fn` inside a transaction and always roll it back, so mutations never leak. */
export async function withRollback(fn: () => Promise<void>): Promise<void> {
	await pgClient.exec('BEGIN');
	try {
		await fn();
	} finally {
		await pgClient.exec('ROLLBACK');
	}
}
