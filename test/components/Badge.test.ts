import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import Badge from '#lib/components/ui/Badge.svelte';

const text = (value: string) => createRawSnippet(() => ({ render: () => value }));

describe('Badge', () => {
	it('renders its content with the daisyUI badge class', () => {
		render(Badge, { props: { children: text('ICE'), tone: 'violet' } });
		const badge = screen.getByText('ICE');
		expect(badge).toHaveClass('badge');
		expect(badge.className).toContain('violet');
	});

	it('works without a tone', () => {
		render(Badge, { props: { children: text('Custom'), class: 'border-white/20' } });
		expect(screen.getByText('Custom')).toHaveClass('border-white/20');
	});
});
