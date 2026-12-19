import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import StationMap from '#lib/components/station/StationMap.svelte';
import { getCategoryStyles } from '#lib/features/stations/categories';
import { mockStationWithoutCoordinates, mockStations } from '#lib/mocks';
import { goto } from '$app/navigation';

describe('StationMap', () => {
	it('selecting a dot shows its details and opens the station', async () => {
		const berlin = mockStations.find((station) => station.name === 'Berlin Hbf');
		if (!berlin) throw new Error('fixture missing');
		render(StationMap, { stations: mockStations });

		const dot = screen.getByRole('button', { name: 'Select Berlin Hbf' });
		await fireEvent.click(dot);

		expect(screen.getByText('Berlin Hbf')).toBeInTheDocument();
		expect(
			screen.getByText(`${getCategoryStyles(berlin.category).label} · ${berlin.country}`)
		).toBeInTheDocument();

		await fireEvent.click(screen.getByRole('button', { name: 'Open station' }));
		expect(goto).toHaveBeenCalledWith(`/station/${berlin.eva}`);
	});

	it('selects a dot with the keyboard', async () => {
		render(StationMap, { stations: mockStations });

		const dot = screen.getByRole('button', { name: 'Select Berlin Hbf' });
		await fireEvent.keyDown(dot, { key: 'Enter' });

		expect(screen.getByRole('button', { name: 'Open station' })).toBeInTheDocument();
	});

	it('explains when no station has coordinates', () => {
		render(StationMap, { stations: [mockStationWithoutCoordinates] });

		expect(screen.getByText('No coordinates available for these stations.')).toBeInTheDocument();
	});
});
