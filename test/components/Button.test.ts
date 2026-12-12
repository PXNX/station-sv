import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import Button from '#lib/components/ui/Button.svelte';

const text = (value: string) => createRawSnippet(() => ({ render: () => value }));

describe('Button', () => {
	it('renders a button with its label', () => {
		render(Button, { props: { children: text('Search') } });
		expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
	});

	it('uses daisyUI button classes', () => {
		render(Button, { props: { children: text('Go') } });
		const button = screen.getByRole('button', { name: 'Go' });
		expect(button).toHaveClass('btn');
	});

	it('fires onclick', async () => {
		const onclick = vi.fn();
		render(Button, { props: { children: text('Go'), onclick } });
		await fireEvent.click(screen.getByRole('button', { name: 'Go' }));
		expect(onclick).toHaveBeenCalledOnce();
	});

	it('is disabled while loading and shows a spinner', () => {
		const { container } = render(Button, { props: { children: text('Go'), loading: true } });
		expect(screen.getByRole('button')).toBeDisabled();
		expect(container.querySelector('.loading')).not.toBeNull();
	});

	it('renders an anchor when href is set', () => {
		render(Button, { props: { children: text('Open'), href: '/station/1' } });
		const link = screen.getByRole('link', { name: 'Open' });
		expect(link).toHaveAttribute('href', '/station/1');
	});

	it('keeps href off a disabled link and marks it', () => {
		render(Button, { props: { children: text('Open'), href: '/station/1', disabled: true } });
		expect(screen.queryByRole('link')).toBeNull();
		const link = screen.getByText('Open');
		expect(link.tagName).toBe('A');
		expect(link).not.toHaveAttribute('href');
		expect(link).toHaveAttribute('aria-disabled', 'true');
	});

	it('adds safe rel attributes for external links', () => {
		render(Button, {
			props: { children: text('GitHub'), href: 'https://example.com', external: true }
		});
		const link = screen.getByRole('link', { name: 'GitHub' });
		expect(link).toHaveAttribute('target', '_blank');
		expect(link).toHaveAttribute('rel', 'noopener noreferrer');
	});
});
