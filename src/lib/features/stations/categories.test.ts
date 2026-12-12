import { describe, expect, it } from 'vitest';
import { STATION_CATEGORY_DESCRIPTIONS, getCategoryStyles } from './categories';

describe('getCategoryStyles', () => {
	it('resolves every category 1-7', () => {
		const labels = [1, 2, 3, 4, 5, 6, 7].map((category) => getCategoryStyles(category).label);
		expect(labels).toEqual([
			'Major hub',
			'Important',
			'Regional hub',
			'Medium',
			'Small',
			'Very small',
			'Minimal'
		]);
	});

	it('falls back to the lowest tier for invalid values', () => {
		for (const value of [null, undefined, 0, 8, -1, 'nope']) {
			expect(getCategoryStyles(value).label).toBe('Minimal');
		}
	});

	it('accepts numeric strings from imports', () => {
		expect(getCategoryStyles('3').label).toBe('Regional hub');
	});

	it('gives every category a unique colour and complete style set', () => {
		const styles = [1, 2, 3, 4, 5, 6, 7].map((category) => getCategoryStyles(category));
		expect(new Set(styles.map((style) => style.color)).size).toBe(7);
		for (const style of styles) {
			expect(style.color).toMatch(/^#[0-9a-f]{6}$/i);
			for (const key of ['accent', 'badge', 'surface', 'tint'] as const) {
				expect(style[key].length).toBeGreaterThan(0);
			}
		}
	});

	it('keeps descriptions in sync with the styles', () => {
		for (const category of [1, 2, 3, 4, 5, 6, 7] as const) {
			expect(STATION_CATEGORY_DESCRIPTIONS[category]).toBe(getCategoryStyles(category).description);
		}
	});
});
