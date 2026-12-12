import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import StationAmenities from '#lib/components/station/StationAmenities.svelte';
import { mockStationDetail, mockStationDetailUnknown } from '#lib/mocks';

describe('StationAmenities', () => {
	it('renders every group', () => {
		render(StationAmenities, { props: { station: mockStationDetail } });
		for (const title of ['Sleeping', 'Power', 'Toilets', 'Access', 'WiFi']) {
			expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
		}
	});

	it('shows yes for known amenities', () => {
		render(StationAmenities, { props: { station: mockStationDetail } });
		expect(screen.getAllByText('Yes').length).toBeGreaterThanOrEqual(4);
	});

	it('shows unknown when nobody filled a field in', () => {
		render(StationAmenities, { props: { station: mockStationDetailUnknown } });
		expect(screen.getAllByText('Unknown').length).toBeGreaterThanOrEqual(4);
	});

	it('renders the WiFi data limit only when WiFi exists', () => {
		const { unmount } = render(StationAmenities, { props: { station: mockStationDetail } });
		expect(screen.getByText('Data limit')).toBeInTheDocument();
		unmount();

		render(StationAmenities, {
			props: { station: { ...mockStationDetail, has_wifi: false } }
		});
		expect(screen.queryByText('Data limit')).toBeNull();
	});

	it('uses Limited/Unlimited wording for the data limit', () => {
		render(StationAmenities, {
			props: { station: { ...mockStationDetail, has_wifi: true, wifi_has_limit: true } }
		});
		expect(screen.getByText('Limited')).toBeInTheDocument();
	});

	it('renders notes when present', () => {
		render(StationAmenities, {
			props: { station: { ...mockStationDetail, sleep_notes: 'Upper level is warmest.' } }
		});
		expect(screen.getByText('Upper level is warmest.')).toBeInTheDocument();
	});
});
