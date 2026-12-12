// src/lib/features/consent/consent.ts
// Cookie consent is a single local choice; the app sets no non-essential
// cookies, so the banner only records what the visitor decided.
export type ConsentChoice = 'all' | 'essential';

export const CONSENT_KEY = 'station_cookie_consent';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export function readConsent(storage: StorageLike | null | undefined): ConsentChoice | null {
	if (!storage) return null;
	try {
		const value = storage.getItem(CONSENT_KEY);
		return value === 'all' || value === 'essential' ? value : null;
	} catch {
		return null;
	}
}

export function writeConsent(storage: StorageLike | null | undefined, choice: ConsentChoice): void {
	if (!storage) return;
	try {
		storage.setItem(CONSENT_KEY, choice);
	} catch {
		// Storage can be disabled; the banner simply reappears next visit.
	}
}
