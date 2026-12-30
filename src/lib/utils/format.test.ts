import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatLongDate } from './format';

describe('formatDate', () => {
	it('pads day and month', () => {
		expect(formatDate(new Date(2024, 0, 5))).toBe('05.01.2024');
	});

	it('formats the last day of the year', () => {
		expect(formatDate(new Date(2024, 11, 31))).toBe('31.12.2024');
	});

	it('accepts strings without a timezone shift', () => {
		expect(formatDate('2024-06-15T12:00:00')).toBe('15.06.2024');
	});

	it('renders a dash for invalid input instead of NaN', () => {
		expect(formatDate('not-a-date')).toBe('–');
	});
});

describe('formatDateTime', () => {
	it('includes the year so old timestamps stay unambiguous', () => {
		expect(formatDateTime('2026-12-12T14:30:00')).toBe('12 Dec 2026, 14:30');
	});

	it('renders a dash for invalid input instead of throwing', () => {
		expect(formatDateTime('not-a-date')).toBe('–');
	});
});

describe('formatLongDate', () => {
	it('formats an ISO day in UTC', () => {
		expect(formatLongDate('2026-12-12')).toBe('12 December 2026');
	});

	it('does not pad the day', () => {
		expect(formatLongDate('2026-01-01')).toBe('1 January 2026');
	});

	it('never shifts the day across timezones', () => {
		expect(formatLongDate('2026-03-01')).toBe('1 March 2026');
	});
});
