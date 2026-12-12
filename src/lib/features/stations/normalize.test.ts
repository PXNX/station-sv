import { describe, expect, it } from 'vitest';
import { displayCity, normalizeCategory, normalizeCountry, photoUrl } from './normalize';

describe('normalizeCategory', () => {
	it('keeps valid 1–7 categories', () => {
		for (const value of [1, 2, 3, 4, 5, 6, 7]) {
			expect(normalizeCategory(value)).toBe(value);
		}
	});

	it('accepts numeric strings from imports', () => {
		expect(normalizeCategory('3')).toBe(3);
	});

	it('falls back to the lowest tier for missing or invalid values', () => {
		expect(normalizeCategory(null)).toBe(7);
		expect(normalizeCategory(undefined)).toBe(7);
		expect(normalizeCategory(0)).toBe(7);
		expect(normalizeCategory(99)).toBe(7);
		expect(normalizeCategory('n/a')).toBe(7);
	});
});

describe('displayCity', () => {
	it('drops a city that repeats the station name', () => {
		expect(displayCity('Abensberg', 'Abensberg')).toBeNull();
		expect(displayCity('München Hbf', 'münchen hbf')).toBeNull();
	});

	it('keeps a genuinely different city', () => {
		expect(displayCity('München Hbf', 'München')).toBe('München');
	});

	it('handles missing values', () => {
		expect(displayCity('Station', null)).toBeNull();
		expect(displayCity('Station', '   ')).toBeNull();
	});
});

describe('normalizeCountry', () => {
	it('uppercases and pads country codes', () => {
		expect(normalizeCountry('de')).toBe('DE');
		expect(normalizeCountry(' DE ')).toBe('DE');
	});

	it('defaults to DE', () => {
		expect(normalizeCountry(null)).toBe('DE');
		expect(normalizeCountry('')).toBe('DE');
	});
});

describe('photoUrl', () => {
	it('joins base and path with exactly one slash', () => {
		expect(photoUrl('https://x/photos/', '/a/b.jpg')).toBe('https://x/photos/a/b.jpg');
		expect(photoUrl('https://x/photos', 'a/b.jpg')).toBe('https://x/photos/a/b.jpg');
	});

	it('collapses repeated trailing and leading slashes', () => {
		expect(photoUrl('https://x//', '//a.jpg')).toBe('https://x/a.jpg');
	});

	it('falls back to the default photo host', () => {
		expect(photoUrl(null, 'a.jpg')).toBe('https://api.railway-stations.org/photos/a.jpg');
		expect(photoUrl(undefined, 'a.jpg')).toBe('https://api.railway-stations.org/photos/a.jpg');
		expect(photoUrl('', 'a.jpg')).toBe('https://api.railway-stations.org/photos/a.jpg');
	});

	it('returns null without a path', () => {
		expect(photoUrl('https://x', null)).toBeNull();
		expect(photoUrl('https://x', undefined)).toBeNull();
		expect(photoUrl('https://x', '')).toBeNull();
		expect(photoUrl(null, null)).toBeNull();
	});

	it('turns a root base into an absolute local path', () => {
		expect(photoUrl('/', 'icon.png')).toBe('/icon.png');
	});
});

describe('normalizeCategory quirks', () => {
	it('coerces booleans through Number', () => {
		expect(normalizeCategory(true)).toBe(1);
		expect(normalizeCategory(false)).toBe(7);
	});

	it('trims numeric strings but rejects fractions and infinity', () => {
		expect(normalizeCategory(' 3 ')).toBe(3);
		expect(normalizeCategory('3.5')).toBe(7);
		expect(normalizeCategory(Infinity)).toBe(7);
		expect(normalizeCategory('-1')).toBe(7);
		expect(normalizeCategory('0x7')).toBe(7);
	});
});

describe('displayCity edges', () => {
	it('treats accents as different names', () => {
		expect(displayCity('München Hbf', 'Munchen Hbf')).toBe('Munchen Hbf');
	});

	it('ignores surrounding whitespace when comparing', () => {
		expect(displayCity('Berlin Hbf', '  Berlin Hbf  ')).toBeNull();
	});

	it('returns the trimmed city when it differs', () => {
		expect(displayCity('München Hbf', '  München  ')).toBe('München');
	});
});

describe('normalizeCountry edges', () => {
	it('keeps only the first two letters, uppercased', () => {
		expect(normalizeCountry('deutschland')).toBe('DE');
		expect(normalizeCountry(' at ')).toBe('AT');
		expect(normalizeCountry('CHE')).toBe('CH');
		expect(normalizeCountry('d')).toBe('D');
	});
});
