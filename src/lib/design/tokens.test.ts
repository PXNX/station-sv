import { describe, expect, it } from 'vitest';
import { AMENITY_STATE, BADGE_TONE, ALERT_TONE, TEXT_TONE, cx, type Tone } from './tokens';

const TONES: Tone[] = [
	'neutral',
	'brand',
	'info',
	'success',
	'warning',
	'danger',
	'violet',
	'cyan'
];

describe('cx', () => {
	it('joins truthy class names in order', () => {
		expect(cx('a', 'b')).toBe('a b');
	});

	it('drops false, null, undefined and empty values', () => {
		expect(cx('a', false, null, undefined, '', 'b')).toBe('a b');
	});

	it('returns an empty string when nothing is left', () => {
		expect(cx()).toBe('');
		expect(cx(false, undefined)).toBe('');
	});

	it('keeps duplicates and surrounding spaces as given', () => {
		expect(cx('a', 'a', ' b ')).toBe('a a  b ');
	});
});

describe('tone maps', () => {
	it.each([
		['BADGE_TONE', BADGE_TONE],
		['ALERT_TONE', ALERT_TONE],
		['TEXT_TONE', TEXT_TONE]
	] as const)('%s covers every tone with a non-empty class', (_name, map) => {
		for (const tone of TONES) {
			expect(map[tone]).toBeTruthy();
			expect(map[tone].length).toBeGreaterThan(0);
		}
		expect(Object.keys(map).sort()).toEqual([...TONES].sort());
	});
});

describe('AMENITY_STATE', () => {
	it('distinguishes yes, no and unknown', () => {
		expect(AMENITY_STATE.yes.label).toBe('Available');
		expect(AMENITY_STATE.no.label).toBe('Unavailable');
		expect(AMENITY_STATE.unknown.label).toBe('Unknown');
		expect(new Set(Object.values(AMENITY_STATE).map((state) => state.dot)).size).toBe(3);
	});
});
