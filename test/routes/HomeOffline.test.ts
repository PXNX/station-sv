import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Home from '../../src/routes/+page.svelte';
import { mockStations } from '#lib/mocks';
import { goto } from '$app/navigation';

// One scenario: the network singleton latches onto the first navigator.onLine
// it reads, so offline has to be set before the first render in this file.
describe('home page while offline', () => {
	it('searches locally cached stations and labels them as offline results', async () => {
		Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
		const berlin = mockStations[0];
		localStorage.setItem(
			'station_cache_v1',
			JSON.stringify({ [berlin.eva]: { station: berlin, savedAt: Date.now() } })
		);

		const { container } = render(Home, {
			data: { query: '', filters: {}, searchFailed: false, stations: [] } as never
		});

		const input = screen.getByRole('combobox');
		await fireEvent.input(input, { target: { value: 'Berlin' } });
		await fireEvent.submit(container.querySelector('form')!);

		expect(screen.getByText('· offline results')).toBeInTheDocument();
		expect(screen.getByRole('heading', { name: 'Berlin Hbf' })).toBeInTheDocument();
		expect(goto).not.toHaveBeenCalled();
	});
});
