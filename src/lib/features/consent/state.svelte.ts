// src/lib/features/consent/state.svelte.ts
// Shared consent state. `decided` is false until the visitor answered the
// banner, which other floating hints use to avoid stacking on top of it.
import { browser } from '$app/env';
import { readConsent, writeConsent, type ConsentChoice } from './consent';

let choice = $state<ConsentChoice | null>(null);
let loaded = $state(false);

export const consent = {
	get choice() {
		return choice;
	},

	get decided() {
		return choice !== null;
	},

	load() {
		if (!browser || loaded) return;
		loaded = true;
		choice = readConsent(localStorage);
	},

	choose(next: ConsentChoice) {
		choice = next;
		if (browser) writeConsent(localStorage, next);
	}
};
