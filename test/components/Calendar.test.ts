import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import Calendar from '#lib/components/ui/Calendar.svelte';

describe('Calendar', () => {
	it('shows the month of the selected day', () => {
		render(Calendar, { props: { value: '2026-12-12' } });
		expect(screen.getByText('December 2026')).toBeInTheDocument();
	});

	it('marks the selected day', () => {
		render(Calendar, { props: { value: '2026-12-12' } });
		const selected = screen.getByRole('button', { name: /^2026-12-12/ });
		expect(selected).toHaveAttribute('aria-pressed', 'true');
	});

	it('calls onchange when a day is picked', async () => {
		const onchange = vi.fn();
		render(Calendar, { props: { value: '2026-12-12', onchange } });
		await fireEvent.click(screen.getByRole('button', { name: /^2026-12-05/ }));
		expect(onchange).toHaveBeenCalledWith('2026-12-05');
	});

	it('clears the selection when the same day is clicked twice', async () => {
		const onchange = vi.fn();
		render(Calendar, { props: { value: '2026-12-12', onchange } });
		await fireEvent.click(screen.getByRole('button', { name: /^2026-12-12/ }));
		expect(onchange).toHaveBeenCalledWith(null);
	});

	it('navigates between months', async () => {
		render(Calendar, { props: { value: '2026-12-12' } });
		await fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
		expect(screen.getByText('January 2027')).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
		await fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
		expect(screen.getByText('November 2026')).toBeInTheDocument();
	});

	it('labels marked days', () => {
		render(Calendar, { props: { value: '2026-12-12', markers: ['2026-12-12'] } });
		expect(screen.getByRole('button', { name: '2026-12-12, has a release' })).toBeInTheDocument();
	});
});
