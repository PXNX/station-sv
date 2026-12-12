import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import IconButton from '#lib/components/ui/IconButton.svelte';
import FluentHeart24Regular from '~icons/fluent/heart-24-regular';

describe('IconButton', () => {
	it('requires and renders an accessible label', () => {
		render(IconButton, { props: { icon: FluentHeart24Regular, label: 'Add to favorites' } });
		expect(screen.getByRole('button', { name: 'Add to favorites' })).toBeInTheDocument();
	});

	it('fires onclick', async () => {
		const onclick = vi.fn();
		render(IconButton, {
			props: { icon: FluentHeart24Regular, label: 'Favorite', onclick }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Favorite' }));
		expect(onclick).toHaveBeenCalledOnce();
	});

	it('renders a link when href is given', () => {
		render(IconButton, {
			props: { icon: FluentHeart24Regular, label: 'Edit', href: '/station/1/edit' }
		});
		expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/station/1/edit');
	});

	it('marks an active icon', () => {
		render(IconButton, {
			props: { icon: FluentHeart24Regular, label: 'Favorite', active: true }
		});
		expect(screen.getByRole('button', { name: 'Favorite' }).className).toContain('rose');
	});
});
