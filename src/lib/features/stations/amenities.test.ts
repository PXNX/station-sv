import { describe, expect, it } from 'vitest';
import {
	AMENITIES,
	AMENITY_FILTER_KEYS,
	FEATURE_AMENITIES,
	OPENING_HOURS_AMENITY
} from './amenities';
import { BADGE_TONE } from '#lib/design/tokens';

describe('AMENITIES', () => {
	it('has one entry per filter with unique keys', () => {
		expect(AMENITIES).toHaveLength(6);
		expect(new Set(AMENITIES.map((amenity) => amenity.key)).size).toBe(6);
	});

	it('labels every amenity for filters and cards', () => {
		for (const amenity of AMENITIES) {
			expect(amenity.label.length).toBeGreaterThan(0);
			expect(amenity.badgeLabel.length).toBeGreaterThan(0);
		}
	});

	it('uses existing badge tones', () => {
		for (const amenity of AMENITIES) {
			expect(Object.keys(BADGE_TONE)).toContain(amenity.tone);
		}
	});

	it('maps to fields that exist on a station result', () => {
		const fields = AMENITIES.map((amenity) => amenity.field);
		expect(fields).toEqual([
			'is_open_24h',
			'has_warm_sleep',
			'has_outlets',
			'has_toilets',
			'toilets_open_at_night',
			'has_wifi'
		]);
	});

	it('exposes filter keys in display order', () => {
		expect(AMENITY_FILTER_KEYS).toEqual(AMENITIES.map((amenity) => amenity.key));
	});

	it('splits opening hours from the feature amenities', () => {
		expect(OPENING_HOURS_AMENITY).toBe(AMENITIES[0]);
		expect(FEATURE_AMENITIES).toEqual(AMENITIES.slice(1));
	});
});
