import { describe, expect, it } from 'vitest';
import { getTransportStyle } from './transports';
import { BADGE_TONE } from '#lib/design/tokens';

describe('getTransportStyle', () => {
	it('maps known enum values to readable names', () => {
		expect(getTransportStyle('REGIONAL_TRAIN').label).toBe('Regional train');
		expect(getTransportStyle('CITY_TRAIN').label).toBe('City train · S-Bahn');
		expect(getTransportStyle('HIGH_SPEED_TRAIN').short).toBe('ICE');
	});

	it('accepts lowercase values', () => {
		expect(getTransportStyle('bus').label).toBe('Bus');
	});

	it('formats unknown values readably', () => {
		expect(getTransportStyle('NIGHT_BUS').label).toBe('Night Bus');
	});
});

describe('getTransportStyle table', () => {
	const known: [string, string, string][] = [
		['HIGH_SPEED_TRAIN', 'High-speed train', 'ICE'],
		['INTERCITY_TRAIN', 'Intercity train', 'IC'],
		['INTER_REGIONAL_TRAIN', 'Inter-regional train', 'IR'],
		['REGIONAL_TRAIN', 'Regional train', 'RB'],
		['CITY_TRAIN', 'City train · S-Bahn', 'S'],
		['SUBWAY', 'Subway', 'U'],
		['TRAM', 'Tram', 'Tram'],
		['BUS', 'Bus', 'Bus'],
		['FERRY', 'Ferry', 'Ferry'],
		['SHUTTLE', 'Shuttle', 'Shuttle']
	];

	it.each(known)('%s maps to %s', (value, label, short) => {
		expect(getTransportStyle(value)).toMatchObject({ label, short });
	});

	it('is case-insensitive', () => {
		expect(getTransportStyle('city_train').short).toBe('S');
		expect(getTransportStyle('High_Speed_Train').short).toBe('ICE');
	});

	it('always returns a badge tone that exists', () => {
		for (const [value] of known) {
			expect(Object.keys(BADGE_TONE)).toContain(getTransportStyle(value).tone);
		}
	});

	it('documents the empty value', () => {
		expect(getTransportStyle('')).toEqual({ label: '', short: '', tone: 'neutral' });
	});

	it('keeps double spaces from double underscores', () => {
		expect(getTransportStyle('foo__bar').label).toBe('Foo  Bar');
	});
});
