import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';
import Icons from 'unplugin-icons/vite';
import { fileURLToPath } from 'node:url';

/**
 * `vite --mode mock` swaps the Postgres client for the in-memory mock database.
 * Keeping this out of application code means production never bundles PGlite.
 */
function mockDatabase(): Plugin {
	const dbPath = fileURLToPath(new URL('./src/lib/server/db.ts', import.meta.url));
	const mockPath = fileURLToPath(new URL('./src/lib/server/db.mock.ts', import.meta.url));

	return {
		name: 'station-mock-database',
		enforce: 'pre',
		resolveId(id) {
			if (id === '$lib/server/db' || id === dbPath) return mockPath;
		}
	};
}

export default defineConfig(({ mode }) => ({
	plugins: [
		mode === 'mock' && mockDatabase(),
		sveltekit(),
		tailwindcss(),
		Icons({
			compiler: 'svelte',
			autoInstall: true,
			iconCustomizer(collection, icon, props) {
				props.mode = 'url';
			}
		})
	],

	server: {
		allowedHosts: true,
		port: 3021
	}
}));
