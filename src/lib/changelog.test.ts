import { describe, expect, it } from 'vitest';
import { CHANGE_KIND_LABELS, changelog, type ChangeKind } from './changelog';

const KINDS = Object.keys(CHANGE_KIND_LABELS) as ChangeKind[];

describe('changelog data', () => {
	it('is newest first', () => {
		const dates = changelog.map((entry) => entry.date);
		expect([...dates].sort().reverse()).toEqual(dates);
	});

	it('has one entry per UTC day', () => {
		const dates = changelog.map((entry) => entry.date);
		expect(new Set(dates).size).toBe(dates.length);
	});

	it('uses valid ISO dates as keys', () => {
		for (const entry of changelog) {
			expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(Number.isNaN(new Date(`${entry.date}T00:00:00Z`).getTime())).toBe(false);
		}
	});

	it('gives every entry a title and at least one change', () => {
		for (const entry of changelog) {
			expect(entry.title.trim().length).toBeGreaterThan(0);
			expect(entry.changes.length).toBeGreaterThan(0);
		}
	});

	it('only uses known change kinds with non-empty text', () => {
		for (const entry of changelog) {
			for (const change of entry.changes) {
				expect(KINDS).toContain(change.kind);
				expect(change.text.trim().length).toBeGreaterThan(0);
			}
		}
	});

	it('labels every change kind', () => {
		for (const kind of KINDS) {
			expect(CHANGE_KIND_LABELS[kind].length).toBeGreaterThan(0);
		}
	});
});
