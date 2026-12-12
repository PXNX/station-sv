import { describe, expect, it } from 'vitest';
import { projectStations } from './map';
import { mockStations, mockStationWithoutCoordinates } from '#lib/mocks';

describe('projectStations', () => {
	it('returns nothing for an empty list', () => {
		expect(projectStations([])).toEqual([]);
	});

	it('drops stations without coordinates', () => {
		const points = projectStations([mockStationWithoutCoordinates]);
		expect(points).toEqual([]);
	});

	it('centres a single station (regression: used to land in the corner)', () => {
		const station = mockStations[0];
		const [point] = projectStations([{ ...station, latitude: 52, longitude: 13 }]);
		expect(point.x).toBe(50);
		expect(point.y).toBe(50);
	});

	it('centres several stations at the same spot', () => {
		const station = mockStations[0];
		const points = projectStations([
			{ ...station, eva: 1, latitude: 52, longitude: 13 },
			{ ...station, eva: 2, latitude: 52, longitude: 13 }
		]);
		expect(points.map((point) => [point.x, point.y])).toEqual([
			[50, 50],
			[50, 50]
		]);
	});

	it('keeps padding around the extremes', () => {
		const station = mockStations[0];
		const points = projectStations([
			{ ...station, eva: 1, latitude: 50, longitude: 8 },
			{ ...station, eva: 2, latitude: 53, longitude: 14 }
		]);
		expect(points[0]).toMatchObject({ x: 12, y: 88 });
		expect(points[1]).toMatchObject({ x: 88, y: 12 });
	});

	it('inverts latitude so north is up', () => {
		const station = mockStations[0];
		const [south, north] = projectStations([
			{ ...station, eva: 1, latitude: 48, longitude: 11 },
			{ ...station, eva: 2, latitude: 52, longitude: 11 }
		]);
		expect(north.y).toBeLessThan(south.y);
	});

	it('keeps the input order and all stations', () => {
		const points = projectStations(mockStations);
		expect(points.map((point) => point.station.eva)).toEqual(
			mockStations.map((station) => station.eva)
		);
	});
});
