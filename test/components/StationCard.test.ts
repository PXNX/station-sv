import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StationCard from '#lib/components/station/StationCard.svelte';
import { favorites } from '#lib/features/favorites/state.svelte';
import { mockStations } from '#lib/mocks';

const station = mockStations[0];

beforeEach(() => favorites.clear());

describe('StationCard', () => {
	it('renders the station identity', () => {
		render(StationCard, { props: { station } });
		expect(screen.getByRole('heading', { name: station.name })).toBeInTheDocument();
		expect(screen.getByText(`#${station.eva}`)).toBeInTheDocument();
		expect(screen.getByText(new RegExp(`· ${station.city}`))).toBeInTheDocument();
	});

	it('links the whole card to the station page', () => {
		render(StationCard, { props: { station } });
		expect(screen.getByRole('link', { name: `Open ${station.name}` })).toHaveAttribute(
			'href',
			`/station/${station.eva}`
		);
	});

	it('omits the city when it is null', () => {
		render(StationCard, { props: { station: { ...station, city: null } } });
		expect(screen.queryByText(/· null/)).toBeNull();
	});

	it('describes amenity chips', () => {
		const { unmount } = render(StationCard, { props: { station } });
		expect(screen.getAllByTitle(/available$/)).toHaveLength(6);
		unmount();

		const sparse = mockStations.find((entry) => entry.eva === 8002553)!;
		render(StationCard, { props: { station: sparse } });
		expect(screen.getAllByTitle(/not reported$/)).toHaveLength(6);
	});

	it('adds and removes a favorite', async () => {
		render(StationCard, { props: { station } });
		await fireEvent.click(screen.getByRole('button', { name: `Add ${station.name} to favorites` }));
		expect(favorites.has(station.eva)).toBe(true);
		await fireEvent.click(
			screen.getByRole('button', { name: `Remove ${station.name} from favorites` })
		);
		expect(favorites.has(station.eva)).toBe(false);
	});

	it('shows the category label', () => {
		render(StationCard, { props: { station } });
		expect(screen.getAllByText('Major hub').length).toBeGreaterThan(0);
	});

	it('renders before a streamed photo arrives, then shows it', async () => {
		let resolvePhoto!: (url: string | null) => void;
		const photo = new Promise<string | null>((resolve) => (resolvePhoto = resolve));
		render(StationCard, { props: { station: { ...station, photoUrl: null, photo } } });

		expect(screen.getByRole('heading', { name: station.name })).toBeInTheDocument();

		resolvePhoto('https://photos.example/new.jpg');
		await vi.waitFor(() =>
			expect(screen.getByRole('img', { name: station.name })).toHaveAttribute(
				'src',
				'https://photos.example/new.jpg'
			)
		);
	});
});
