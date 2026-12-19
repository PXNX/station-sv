import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import FavoritesPage from '../../src/routes/favorites/+page.svelte';
import { favorites } from '#lib/features/favorites/state.svelte';
import { mockStations } from '#lib/mocks';

// One scenario: the favorites singleton stays hydrated for this module graph.
describe('favorites page', () => {
	it('renders cached favorites, marks them stale on a failed refresh and clears all after confirmation', async () => {
		const berlin = mockStations[0];
		localStorage.setItem('station_favorites', JSON.stringify([berlin.eva]));
		localStorage.setItem(
			'station_cache_v1',
			JSON.stringify({ [berlin.eva]: { station: berlin, savedAt: Date.now() } })
		);
		const fetchMock = vi.fn(async () => {
			throw new Error('offline');
		});
		vi.stubGlobal('fetch', fetchMock);

		render(FavoritesPage);

		expect(await screen.findByRole('heading', { name: 'Berlin Hbf' })).toBeInTheDocument();
		expect(await screen.findByText(/Showing saved copies/)).toBeInTheDocument();

		await fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
		await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

		await fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
		const dialog = screen.getByRole('dialog');
		await fireEvent.click(within(dialog).getByRole('button', { name: 'Clear all' }));

		expect(screen.queryByRole('heading', { name: 'Berlin Hbf' })).not.toBeInTheDocument();
		expect(screen.getByText('No favorites yet')).toBeInTheDocument();
		expect(favorites.count).toBe(0);
	});
});
