import tailwindcss from '@tailwindcss/vite';
import adapterVercel from '@sveltejs/adapter-vercel';
import adapterBun from '@sveltejs/adapter-bun';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';
import Icons from 'unplugin-icons/vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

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
		load(id) {
			if (id.split('?')[0] === dbPath) return readFileSync(mockPath, 'utf8');
		}
	};
}

export default defineConfig(({ mode }) => ({
	plugins: [
		mode === 'mock' && mockDatabase(),
		sveltekit({
			adapter: process.env.VERCEL ? adapterVercel({ runtime: 'bun1.x' }) : adapterBun({ buildOptions: { compile: { aot: true } } }),
			preprocess: vitePreprocess()
		}),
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
		port: 3021,
		watch: {
			ignored: (path) =>
				/[\\/](node_modules|\.git|build|dist|\.vercel)[\\/]/.test(path) ||
				(path.includes('.svelte-kit') && !path.includes('paraglide'))
		}
	}
}));
