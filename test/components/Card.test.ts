import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Card from '#lib/components/ui/Card.svelte';
import { createRawSnippet } from 'svelte';

const text = (value: string) => createRawSnippet(() => ({ render: () => value }));

describe('Card', () => {
	it('renders children', () => {
		render(Card, { props: { children: text('Body') } });
		expect(screen.getByText('Body')).toBeInTheDocument();
	});

	it('renders a titled heading', () => {
		render(Card, { props: { title: 'Trains & services', children: text('Body') } });
		expect(screen.getByRole('heading', { name: 'Trains & services' })).toBeInTheDocument();
	});

	it('can render as a section', () => {
		const { container } = render(Card, { props: { as: 'section', children: text('Body') } });
		expect(container.querySelector('section')).not.toBeNull();
	});

	it('renders actions next to the title', () => {
		render(Card, {
			props: {
				title: 'Saved',
				children: text('Body'),
				actions: createRawSnippet(() => ({ render: () => '<button type="button">Clear</button>' }))
			}
		});
		expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
	});
});
