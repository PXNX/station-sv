import { describe, expect, it } from 'vitest';
import {
	mockOperations,
	mockPendingEdits,
	mockSessions,
	mockStationRows,
	mockStations,
	mockStationWithoutCoordinates,
	mockUsers,
	toStationResult
} from './index';

const AMENITY_FIELDS = [
	'hasWarmSleep',
	'hasOutlets',
	'hasToilets',
	'toiletsOpenAtNight',
	'isOpen24h',
	'hasWifi'
] as const;

describe('station fixtures', () => {
	it('have unique EVA numbers', () => {
		const evas = mockStationRows.map((row) => row.eva);
		expect(new Set(evas).size).toBe(evas.length);
	});

	it('cover all seven categories', () => {
		const categories = new Set(mockStationRows.map((row) => row.category));
		expect([...categories].sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
	});

	it('cover every amenity state', () => {
		for (const field of AMENITY_FIELDS) {
			const values = new Set(mockStationRows.map((row) => row[field]));
			expect(values).toContain(true);
			expect(values).toContain(false);
			expect(values).toContain(null);
		}
	});

	it('cover stations with and without a photo', () => {
		expect(mockStationRows.some((row) => row.photoUrl)).toBe(true);
		expect(mockStationRows.some((row) => !row.photoUrl)).toBe(true);
	});

	it('use two-letter country codes', () => {
		for (const row of mockStationRows) expect(row.country).toMatch(/^[A-Z]{2}$/);
	});

	it('include a very long name', () => {
		expect(Math.max(...mockStationRows.map((row) => row.name.length))).toBeGreaterThan(60);
	});

	it('map to client results one to one', () => {
		expect(mockStations).toHaveLength(mockStationRows.length);
		expect(mockStations[0]).toMatchObject({
			eva: mockStationRows[0].eva,
			name: mockStationRows[0].name
		});
	});

	it('map database fields to the client shape', () => {
		const row = mockStationRows[0];
		const result = toStationResult(row);
		expect(result.has_warm_sleep).toBe(row.hasWarmSleep);
		expect(result.is_open_24h).toBe(row.isOpen24h);
		expect(result.toilets_open_at_night).toBe(row.toiletsOpenAtNight);
		expect(result.category).toBe(row.category);
	});

	it('provide a station without coordinates for the map empty state', () => {
		expect(mockStationWithoutCoordinates.latitude).toBeNull();
		expect(mockStationWithoutCoordinates.longitude).toBeNull();
	});
});

describe('related fixtures', () => {
	it('attach operations to existing stations', () => {
		const evas = new Set(mockStationRows.map((row) => row.eva));
		for (const operation of mockOperations) expect(evas).toContain(operation.stationEva);
	});

	it('attach pending edits to existing stations and users', () => {
		const evas = new Set(mockStationRows.map((row) => row.eva));
		const userIds = new Set(mockUsers.map((user) => user.id));
		for (const edit of mockPendingEdits) {
			expect(evas).toContain(edit.stationEva);
			expect(userIds).toContain(edit.userId);
		}
	});

	it('attach sessions to existing users', () => {
		const userIds = new Set(mockUsers.map((user) => user.id));
		for (const session of mockSessions) expect(userIds).toContain(session.userId);
	});

	it('have one admin and one regular user', () => {
		expect(mockUsers.filter((user) => user.isAdmin)).toHaveLength(1);
		expect(mockUsers.filter((user) => !user.isAdmin)).toHaveLength(1);
	});
});
