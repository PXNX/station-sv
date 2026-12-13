// src/lib/utils/format.ts
export function formatDate(dateInput: string | Date) {
	const date = new Date(dateInput);
	const day = String(date.getDate()).padStart(2, '0');
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const year = date.getFullYear();
	return `${day}.${month}.${year}`;
}

/** Long, readable date for an ISO day (UTC, no timezone shift). */
export function formatLongDate(iso: string) {
	const [year, month, day] = iso.split('-').map(Number);
	return new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	}).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Short date and time for timestamps, e.g. "12 Dec, 14:30". */
export function formatDateTime(dateInput: string | Date) {
	return new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit'
	}).format(new Date(dateInput));
}
