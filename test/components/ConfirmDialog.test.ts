import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import ConfirmDialog from '#lib/components/ui/ConfirmDialog.svelte';

describe('ConfirmDialog', () => {
	it('renders nothing while closed', () => {
		render(ConfirmDialog, {
			props: { open: false, title: 'Sure?', message: 'Really.', onconfirm: () => {} }
		});
		expect(screen.queryByRole('dialog')).toBeNull();
	});

	it('renders title, message and labels when open', () => {
		render(ConfirmDialog, {
			props: {
				open: true,
				title: 'Remove all favorites?',
				message: 'This cannot be undone.',
				confirmLabel: 'Clear all',
				cancelLabel: 'Keep them',
				onconfirm: () => {}
			}
		});
		expect(screen.getByText('Remove all favorites?')).toBeInTheDocument();
		expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Keep them' })).toBeInTheDocument();
	});

	it('calls onconfirm', async () => {
		const onconfirm = vi.fn();
		render(ConfirmDialog, {
			props: { open: true, title: 'Go?', message: 'Now.', confirmLabel: 'Go', onconfirm }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Go' }));
		expect(onconfirm).toHaveBeenCalledOnce();
	});

	it('calls oncancel from the cancel button', async () => {
		const oncancel = vi.fn();
		render(ConfirmDialog, {
			props: { open: true, title: 'Go?', message: 'Now.', oncancel, onconfirm: () => {} }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
		expect(oncancel).toHaveBeenCalledOnce();
	});

	it('cancels on Escape', async () => {
		const oncancel = vi.fn();
		render(ConfirmDialog, {
			props: { open: true, title: 'Go?', message: 'Now.', oncancel, onconfirm: () => {} }
		});
		await fireEvent.keyDown(window, { key: 'Escape' });
		expect(oncancel).toHaveBeenCalledOnce();
	});

	it('cancels from the backdrop', async () => {
		const oncancel = vi.fn();
		render(ConfirmDialog, {
			props: { open: true, title: 'Go?', message: 'Now.', oncancel, onconfirm: () => {} }
		});
		await fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
		expect(oncancel).toHaveBeenCalledOnce();
	});
});
