import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import Spinner from '#lib/components/ui/Spinner.svelte';

describe('Spinner', () => {
	it('is decorative for assistive tech', () => {
		const { container } = render(Spinner, {});
		const spinner = container.querySelector('.loading');
		expect(spinner).toHaveAttribute('aria-hidden', 'true');
		expect(spinner).toHaveClass('loading-spinner', 'loading-md');
	});

	it.each([
		['xs', 'loading-xs'],
		['sm', 'loading-sm'],
		['lg', 'loading-lg']
	] as const)('maps %s to %s', (size, className) => {
		const { container } = render(Spinner, { props: { size } });
		expect(container.querySelector('.loading')).toHaveClass(className);
	});

	it('accepts extra classes', () => {
		const { container } = render(Spinner, { props: { class: 'absolute right-4' } });
		expect(container.querySelector('.loading')).toHaveClass('absolute', 'right-4');
	});
});
