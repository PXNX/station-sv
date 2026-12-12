import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import EmptyState from '#lib/components/ui/EmptyState.svelte';

const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

describe('EmptyState', () => {
	it('renders a title and description', () => {
		render(EmptyState, {
			props: { title: 'No favorites yet', description: 'Tap the heart on a station.' }
		});
		expect(screen.getByRole('heading', { name: 'No favorites yet' })).toBeInTheDocument();
		expect(screen.getByText('Tap the heart on a station.')).toBeInTheDocument();
	});

	it('renders a call to action snippet', () => {
		render(EmptyState, {
			props: {
				title: 'Nothing here',
				children: snippet('<button type="button">Find a station</button>')
			}
		});
		expect(screen.getByRole('button', { name: 'Find a station' })).toBeInTheDocument();
	});

	it('accepts a custom class', () => {
		const { container } = render(EmptyState, { props: { title: 'Empty', class: 'max-w-md' } });
		expect(container.firstElementChild).toHaveClass('max-w-md');
	});

	it('renders no description when omitted', () => {
		render(EmptyState, { props: { title: 'Just a title' } });
		expect(screen.getByRole('heading', { name: 'Just a title' })).toBeInTheDocument();
		expect(screen.queryByText(/undefined/)).toBeNull();
	});
});
