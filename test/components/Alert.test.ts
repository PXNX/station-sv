import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import Alert from '#lib/components/ui/Alert.svelte';

const text = (value: string) => createRawSnippet(() => ({ render: () => value }));

describe('Alert', () => {
	it('renders as a note with title and content', () => {
		render(Alert, {
			props: { title: 'Heads up', children: text('Some details are unknown.') }
		});
		const alert = screen.getByRole('note');
		expect(alert).toHaveClass('alert');
		expect(screen.getByRole('heading', { name: 'Heads up' })).toBeInTheDocument();
		expect(screen.getByText('Some details are unknown.')).toBeInTheDocument();
	});

	it('announces danger messages as an alert', () => {
		render(Alert, { props: { tone: 'danger', children: text('Something broke.') } });
		expect(screen.getByRole('alert')).toBeInTheDocument();
	});

	it('renders without a title', () => {
		render(Alert, { props: { children: text('Only content') } });
		expect(screen.getByText('Only content')).toBeInTheDocument();
	});

	it('can hide the icon', () => {
		const { container } = render(Alert, {
			props: { icon: null, children: text('No icon here') }
		});
		expect(container.querySelector('svg')).toBeNull();
	});

	it('accepts a custom class', () => {
		render(Alert, { props: { class: 'mb-5', children: text('Spaced') } });
		expect(screen.getByRole('note')).toHaveClass('mb-5');
	});
});
