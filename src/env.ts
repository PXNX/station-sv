// src/env.ts
// SvelteKit 3 environment variables. Private values are imported from
// `$app/env/private`; `static: true` inlines them at build time (the previous
// `$env/static/private` behaviour).
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: {
		static: true,
		description: 'PostgreSQL connection string'
	},
	GOOGLE_CLIENT_ID: {
		static: true,
		description: 'Google OAuth client id'
	},
	GOOGLE_CLIENT_SECRET: {
		static: true,
		description: 'Google OAuth client secret'
	},
	GOOGLE_REDIRECT_URI: {
		static: true,
		description: 'Google OAuth callback URL'
	},
	MOCK_DB: {
		static: true,
		description: 'Serve the app from the in-memory mock database (development only)',
		schema: (value) => value === '1'
	},
	DEV_AUTH: {
		static: true,
		description: 'Fake a signed-in viewer in mock mode: "admin" or "user" (development only)',
		schema: (value) => (value === 'admin' || value === 'user' ? value : null)
	}
});
