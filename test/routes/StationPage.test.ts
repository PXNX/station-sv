import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import StationPage from '../../src/routes/station/[eva]/+page.svelte';

const data = {
	station: {
		eva: 8011160,
		station_id_ger: 105,
		name: 'Berlin Hbf',
		city: 'Berlin',
		country: 'DE',
		has_warm_sleep: true,
		sleep_notes: 'Quiet corner behind platform 7',
		has_outlets: true,
		outlet_notes: null,
		has_toilets: true,
		toilet_notes: null,
		toilets_open_at_night: true,
		is_open_24h: true,
		opening_hours: 'Mon–Sun 0–24',
		has_wifi: true,
		wifi_has_limit: false,
		wifi_notes: null,
		latitude: 52.525,
		longitude: 13.369,
		category: 1,
		additional_info: 'Food options on the ground floor.'
	},
	operations: {
		ds100: 'BHF',
		isActiveRis: true,
		isActiveIris: true,
		metaEvas: [8011160],
		availableTransports: ['INTERCITY_TRAIN'],
		sourceName: 'Open data',
		importedAt: new Date()
	},
	photoData: Promise.resolve({
		photoBaseUrl: '/',
		photos: [
			{ path: '/a.jpg', photographer: 'Ada' },
			{ path: '/b.jpg', photographer: 'Bob' },
			{ path: '/c.jpg', photographer: 'Cleo' }
		]
	}),
	pdfUrl: null,
	user: null
};

const counter = () =>
	[...document.querySelectorAll('.badge')]
		.map((element) => element.textContent?.replace(/\s+/g, ' ').trim() ?? '')
		.find((text) => text.includes('/')) ?? '';

describe('station page', () => {
	it('wraps the photo gallery and toggles the favorite heart', async () => {
		render(StationPage, { data: data as never });

		const photo = await screen.findByAltText('Station photo by Ada');
		expect(photo).toHaveAttribute('src', '/a.jpg');
		expect(counter()).toBe('1 / 3');

		await fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
		expect(screen.getByAltText('Station photo by Bob')).toHaveAttribute('src', '/b.jpg');

		await fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
		expect(screen.getByAltText('Station photo by Cleo')).toBeInTheDocument();

		await fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
		expect(screen.getByAltText('Station photo by Ada')).toBeInTheDocument();
		expect(counter()).toBe('1 / 3');

		await fireEvent.click(screen.getByRole('button', { name: 'Previous photo' }));
		expect(screen.getByAltText('Station photo by Cleo')).toBeInTheDocument();
		expect(counter()).toBe('3 / 3');

		await fireEvent.click(screen.getByRole('button', { name: 'Add to favorites' }));
		expect(screen.getByRole('button', { name: 'Remove from favorites' })).toBeInTheDocument();
	});
});
