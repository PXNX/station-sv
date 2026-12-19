import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/svelte';
import { afterEach, beforeEach } from 'vitest';
import { resetAppState } from './mocks/app-state';
import { setBrowser } from './mocks/app-env';

// happy-dom does not implement matchMedia; components use it for reduced motion.
function matchMedia(query: string): MediaQueryList {
	return {
		matches: false,
		media: query,
		onchange: null,
		addListener: () => {},
		removeListener: () => {},
		addEventListener: () => {},
		removeEventListener: () => {},
		dispatchEvent: () => false
	} as MediaQueryList;
}

beforeEach(() => {
	if (!window.matchMedia) window.matchMedia = matchMedia;
	window.localStorage.clear();
	resetAppState();
	setBrowser(true);
});

afterEach(() => {
	cleanup();
});
