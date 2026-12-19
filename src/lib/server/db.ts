// src/lib/server/db.ts
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { DATABASE_URL } from '$app/env/private';
import * as schema from './schema';

// For query purposes. Pool settings are sized for serverless: every instance
// runs several concurrently, so a small per-instance pool avoids exhausting
// the database's connection limit under load.
const queryClient = postgres(DATABASE_URL, {
	max: 3,
	idle_timeout: 20,
	connect_timeout: 10
});
export const db = drizzle(queryClient, { schema });

// Optional: For migrations (use only when running migrations)
// const migrationClient = postgres(DATABASE_URL, { max: 1 });
// export const migrationDb = drizzle(migrationClient, { schema });
