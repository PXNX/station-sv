import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import CookieBanner from '#lib/components/shell/CookieBanner.svelte';

// One scenario per file: the consent singleton stays decided for the rest of
// this module graph, so a second test could not see a fresh banner.
describe('CookieBanner', () => {
	it('shows once, records the choice and stays hidden afterwards', async () => {
		render(CookieBanner);

		await screen.findByRole('region', { name: 'Cookie settings' });
		await fireEvent.click(screen.getByRole('button', { name: 'Essential only' }));

		expect(screen.queryByRole('region', { name: 'Cookie settings' })).not.toBeInTheDocument();
		expect(localStorage.getItem('station_cookie_consent')).toBe('essential');

		render(CookieBanner);
		await Promise.resolve();
		expect(screen.queryByRole('region', { name: 'Cookie settings' })).not.toBeInTheDocument();
	});
});
