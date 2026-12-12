import { describe, expect, it } from 'vitest';
import { addMonths, isoDate, monthLabel, monthMatrix, parseIsoDate } from './calendar';

describe('isoDate', () => {
	it('pads month and day', () => {
		expect(isoDate(2026, 0, 5)).toBe('2026-01-05');
		expect(isoDate(2026, 11, 31)).toBe('2026-12-31');
	});
});

describe('addMonths', () => {
	it('moves forward across a year boundary', () => {
		expect(addMonths(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
	});

	it('moves backward across a year boundary', () => {
		expect(addMonths(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
	});

	it('handles larger jumps', () => {
		expect(addMonths(2026, 5, 14)).toEqual({ year: 2027, month: 7 });
	});
});

describe('monthMatrix', () => {
	it('always returns six full weeks', () => {
		const days = monthMatrix(2026, 11);
		expect(days).toHaveLength(42);
		expect(new Set(days.map((day) => day.iso)).size).toBe(42);
	});

	it('starts on Monday and contains the first of the month', () => {
		// 1 December 2026 is a Tuesday, so the grid starts on 30 November.
		const days = monthMatrix(2026, 11);
		expect(days[0]).toEqual({ iso: '2026-11-30', day: 30, inMonth: false });
		expect(days[1]).toEqual({ iso: '2026-12-01', day: 1, inMonth: true });
	});

	it('marks exactly the days of the month', () => {
		const days = monthMatrix(2026, 11);
		expect(days.filter((day) => day.inMonth)).toHaveLength(31);
	});

	it('counts the leap day in February', () => {
		const days = monthMatrix(2028, 1);
		expect(days.filter((day) => day.inMonth)).toHaveLength(29);
		expect(days.some((day) => day.iso === '2028-02-29')).toBe(true);
	});

	it('returns consecutive days', () => {
		const days = monthMatrix(2026, 0);
		for (let index = 1; index < days.length; index += 1) {
			const previous = new Date(`${days[index - 1].iso}T00:00:00Z`).getTime();
			const current = new Date(`${days[index].iso}T00:00:00Z`).getTime();
			expect(current - previous).toBe(86_400_000);
		}
	});
});

describe('monthLabel', () => {
	it('names the month and year', () => {
		expect(monthLabel(2026, 11)).toBe('December 2026');
		expect(monthLabel(2026, 0)).toBe('January 2026');
	});
});

describe('parseIsoDate', () => {
	it('parses a valid ISO day in UTC', () => {
		const date = parseIsoDate('2026-12-12');
		expect(date?.toISOString()).toBe('2026-12-12T00:00:00.000Z');
	});

	it('rejects missing or malformed values', () => {
		expect(parseIsoDate(null)).toBeNull();
		expect(parseIsoDate(undefined)).toBeNull();
		expect(parseIsoDate('')).toBeNull();
		expect(parseIsoDate('12.12.2026')).toBeNull();
		expect(parseIsoDate('2026-13-40')).toBeNull();
	});
});
