import { describe, expect, it } from 'vitest';
import { CONSENT_KEY, readConsent, writeConsent } from './consent';

function memoryStorage(initial: Record<string, string> = {}) {
	const data = new Map(Object.entries(initial));
	return {
		data,
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => {
			data.set(key, value);
		}
	};
}

describe('readConsent', () => {
	it('returns a stored choice', () => {
		expect(readConsent(memoryStorage({ [CONSENT_KEY]: 'all' }))).toBe('all');
		expect(readConsent(memoryStorage({ [CONSENT_KEY]: 'essential' }))).toBe('essential');
	});

	it('ignores unknown or missing values', () => {
		expect(readConsent(memoryStorage({ [CONSENT_KEY]: 'maybe' }))).toBeNull();
		expect(readConsent(memoryStorage())).toBeNull();
		expect(readConsent(null)).toBeNull();
	});

	it('survives blocked storage', () => {
		const storage = {
			getItem: () => {
				throw new Error('blocked');
			},
			setItem: () => {}
		};
		expect(readConsent(storage)).toBeNull();
	});
});

describe('writeConsent', () => {
	it('stores the choice', () => {
		const storage = memoryStorage();
		writeConsent(storage, 'essential');
		expect(storage.data.get(CONSENT_KEY)).toBe('essential');
	});

	it('survives blocked storage', () => {
		const storage = {
			getItem: () => null,
			setItem: () => {
				throw new Error('blocked');
			}
		};
		expect(() => writeConsent(storage, 'all')).not.toThrow();
	});

	it('does nothing without storage', () => {
		expect(() => writeConsent(null, 'all')).not.toThrow();
	});
});
