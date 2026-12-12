// src/lib/utils/calendar.ts
// Pure date helpers for the daisyUI calendar. Months are 0-based like Date,
// dates are ISO strings (YYYY-MM-DD) so they can be used as map keys.

export interface CalendarDay {
	iso: string;
	day: number;
	/** False for the leading/trailing days that belong to the neighbouring month. */
	inMonth: boolean;
}

const pad = (value: number) => String(value).padStart(2, '0');

export function isoDate(year: number, month: number, day: number): string {
	return `${year}-${pad(month + 1)}-${pad(day)}`;
}

export function addMonths(
	year: number,
	month: number,
	delta: number
): { year: number; month: number } {
	const date = new Date(Date.UTC(year, month + delta, 1));
	return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}

/**
 * Six weeks (42 days) starting on Monday, so the grid height never jumps
 * between months.
 */
export function monthMatrix(year: number, month: number): CalendarDay[] {
	const first = new Date(Date.UTC(year, month, 1));
	// getUTCDay: 0 = Sunday. Shift so Monday is the first column.
	const offset = (first.getUTCDay() + 6) % 7;
	const start = new Date(Date.UTC(year, month, 1 - offset));

	return Array.from({ length: 42 }, (_, index) => {
		const date = new Date(start.getTime() + index * 86_400_000);
		return {
			iso: isoDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
			day: date.getUTCDate(),
			inMonth: date.getUTCMonth() === month && date.getUTCFullYear() === year
		};
	});
}

export function monthLabel(year: number, month: number): string {
	return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
		new Date(Date.UTC(year, month, 1))
	);
}

/** Parse an ISO date without the timezone shifts of `new Date('YYYY-MM-DD')`. */
export function parseIsoDate(iso: string | null | undefined): Date | null {
	if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
	const [year, month, day] = iso.split('-').map(Number);
	const date = new Date(Date.UTC(year, month - 1, day));
	if (Number.isNaN(date.getTime())) return null;
	// Date.UTC rolls invalid values over (month 13 becomes next January), so
	// require the components to round-trip.
	const valid =
		date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
	return valid ? date : null;
}
