import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Home from '../../src/routes/+page.svelte';
import type { StationWithPhoto } from '#lib/types';
import { jsonResponse } from '../helpers/http';

const station = (overrides: Partial<StationWithPhoto>): StationWithPhoto => ({
	eva: 1,
	name: 'Alpha',
	city: 'A-Stadt',
	country: 'DE',
	category: 1,
	has_warm_sleep: false,
	has_outlets: false,
	has_toilets: false,
	toilets_open_at_night: false,
	is_open_24h: false,
	has_wifi: false,
	photoUrl: null,
	latitude: null,
	longitude: null,
	...overrides
});

const pageData = (overrides: Record<string, unknown> = {}) =>
	({
		query: 'Al',
		filters: {
			open24h: false,
			warmSleep: false,
			outlets: false,
			toilets: false,
			toiletsAtNight: false,
			wifi: false
		},
		searchFailed: false,
		stations: [],
		...overrides
	}) as never;

beforeEach(() => {
	vi.useRealTimers();
});

describe('home page', () => {
	it('filters results instantly by amenity and sorts them by name', async () => {
		const stations = [
			station({ eva: 1, name: 'Beta', has_warm_sleep: true }),
			station({ eva: 2, name: 'Alpha', has_wifi: true })
		];
		render(Home, { data: pageData({ stations }) });

		expect(screen.getByRole('heading', { name: 'Alpha' })).toBeInTheDocument();
		expect(screen.getByRole('heading', { name: 'Beta' })).toBeInTheDocument();

		await fireEvent.click(screen.getByRole('checkbox', { name: 'WiFi' }));

		expect(screen.getByRole('heading', { name: 'Alpha' })).toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: 'Beta' })).not.toBeInTheDocument();

		await fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

		expect(screen.getByRole('heading', { name: 'Beta' })).toBeInTheDocument();

		await fireEvent.click(screen.getByRole('button', { name: 'Name A–Z' }));

		const names = screen
			.getAllByRole('heading', { level: 2 })
			.map((heading) => heading.textContent);
		expect(names).toEqual(['Alpha', 'Beta']);
	});

	it('debounces suggestions, supports keyboard selection and drops stale responses', async () => {
		vi.useFakeTimers();
		let resolveFirst: (value: Response) => void = () => {};
		const fetchMock = vi
			.fn()
			.mockImplementationOnce(
				() =>
					new Promise<Response>((resolve) => {
						resolveFirst = resolve;
					})
			)
			.mockImplementation(async () => jsonResponse([{ id: '2', name: 'München Hbf' }]));
		vi.stubGlobal('fetch', fetchMock);

		render(Home, { data: pageData() });
		const input = screen.getByRole('combobox');

		await fireEvent.input(input, { target: { value: 'Berl' } });
		await vi.advanceTimersByTimeAsync(249);
		expect(fetchMock).not.toHaveBeenCalled();

		await vi.advanceTimersByTimeAsync(1);
		expect(fetchMock).toHaveBeenCalledOnce();

		// The user keeps typing before the first answer arrives: its result is stale.
		await fireEvent.input(input, { target: { value: 'Münc' } });
		resolveFirst(jsonResponse([{ id: '1', name: 'Berlin Hbf' }]));
		await vi.advanceTimersByTimeAsync(250);
		await vi.advanceTimersByTimeAsync(0);

		expect(screen.queryByText('Berlin Hbf')).not.toBeInTheDocument();
		expect(screen.getByText('München Hbf')).toBeInTheDocument();

		await fireEvent.keyDown(input, { key: 'ArrowDown' });
		await fireEvent.keyDown(input, { key: 'Enter' });

		const { goto } = await import('$app/navigation');
		expect(goto).toHaveBeenCalledWith('/?name=M%C3%BCnchen+Hbf', { reset: false });

		await fireEvent.input(input, { target: { value: 'Ham' } });
		await vi.advanceTimersByTimeAsync(250);
		await vi.advanceTimersByTimeAsync(0);
		expect(screen.getByRole('listbox')).toBeInTheDocument();

		await fireEvent.keyDown(input, { key: 'Escape' });
		expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
	});
});
