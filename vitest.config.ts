import { svelte } from '@sveltejs/vite-plugin-svelte';
import Icons from 'unplugin-icons/vite';
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const path = (value: string) => fileURLToPath(new URL(value, import.meta.url));

export default defineConfig({
	plugins: [svelte(), Icons({ compiler: 'svelte', autoInstall: false })],
	resolve: {
		// Test components against the browser build of Svelte.
		conditions: ['browser'],
		alias: [
			{ find: /^#lib$/, replacement: path('./src/lib') },
			{ find: /^#lib\//, replacement: path('./src/lib') + '/' },
			{ find: /^\$app\/env$/, replacement: path('./test/mocks/app-env.ts') },
			{ find: /^\$app\/env\/private$/, replacement: path('./test/mocks/app-env-private.ts') },
			{ find: /^\$app\/state$/, replacement: path('./test/mocks/app-state.ts') },
			{ find: /^\$app\/paths$/, replacement: path('./test/mocks/app-paths.ts') },
			{ find: /^\$app\/navigation$/, replacement: path('./test/mocks/app-navigation.ts') },
			{ find: /^\$app\/forms$/, replacement: path('./test/mocks/app-forms.ts') },
			{ find: /^\$app\/manifest$/, replacement: path('./test/mocks/app-manifest.ts') },
			{ find: /^\$app\/service-worker$/, replacement: path('./test/mocks/app-service-worker.ts') }
		]
	},
	test: {
		environment: 'happy-dom',
		setupFiles: ['./test/setup.ts'],
		include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
		restoreMocks: true,
		clearMocks: true,
		unstubGlobals: true
	}
});
