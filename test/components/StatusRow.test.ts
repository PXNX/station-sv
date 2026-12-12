import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import StatusRow from '#lib/components/ui/StatusRow.svelte';

describe('StatusRow', () => {
	it('renders a known yes', () => {
		render(StatusRow, { props: { label: 'WiFi', value: true } });
		expect(screen.getByText('WiFi')).toBeInTheDocument();
		expect(screen.getByText('Yes')).toBeInTheDocument();
	});

	it('renders a known no', () => {
		render(StatusRow, { props: { label: 'WiFi', value: false } });
		expect(screen.getByText('No')).toBeInTheDocument();
	});

	it.each([null, undefined])('renders unknown for %s', (value) => {
		render(StatusRow, { props: { label: 'WiFi', value } });
		expect(screen.getByText('Unknown')).toBeInTheDocument();
	});
});
