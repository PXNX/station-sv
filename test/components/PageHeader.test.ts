import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import PageHeader from '#lib/components/ui/PageHeader.svelte';
import { createRawSnippet } from 'svelte';

describe('PageHeader', () => {
	it('renders the title as the page heading', () => {
		render(PageHeader, { props: { title: 'Saved stations' } });
		expect(screen.getByRole('heading', { level: 1, name: 'Saved stations' })).toBeInTheDocument();
	});

	it('renders eyebrow and description', () => {
		render(PageHeader, {
			props: { title: 'Favorites', eyebrow: 'Your shortlist', description: 'Saved for later.' }
		});
		expect(screen.getByText('Your shortlist')).toBeInTheDocument();
		expect(screen.getByText('Saved for later.')).toBeInTheDocument();
	});

	it('prefers rich children over the description', () => {
		render(PageHeader, {
			props: {
				title: 'Favorites',
				description: 'Plain',
				children: createRawSnippet(() => ({ render: () => '<strong>Rich</strong>' }))
			}
		});
		expect(screen.getByText('Rich')).toBeInTheDocument();
		expect(screen.queryByText('Plain')).toBeNull();
	});

	it('renders actions', () => {
		render(PageHeader, {
			props: {
				title: 'Favorites',
				actions: createRawSnippet(() => ({ render: () => '<button type="button">Clear</button>' }))
			}
		});
		expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
	});

	it('accepts a custom class', () => {
		const { container } = render(PageHeader, { props: { title: 'Hi', class: 'mb-0' } });
		expect(container.querySelector('header')).toHaveClass('mb-0');
	});
});
