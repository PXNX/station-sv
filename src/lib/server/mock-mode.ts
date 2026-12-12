// src/lib/server/mock-mode.ts
// `MOCK_DB=1 bun run dev:mock` serves the whole app from an in-memory Postgres
// (PGlite) seeded with the shared fixtures, so every screen can be exercised
// without a real database. Production builds compile this to `false`.
import { dev } from '$app/environment';

export const mockMode = dev && process.env.MOCK_DB === '1';
