import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import TextField from '#lib/components/ui/TextField.svelte';

describe('TextField', () => {
	it('renders a single-line input by default', () => {
		render(TextField, { props: { label: 'Opening hours', name: 'hours', value: '' } });
		expect(screen.getByLabelText('Opening hours').tagName).toBe('INPUT');
	});

	it('renders a textarea with rows', () => {
		render(TextField, {
			props: { label: 'Notes', name: 'notes', value: '', rows: 4 }
		});
		const field = screen.getByLabelText('Notes');
		expect(field.tagName).toBe('TEXTAREA');
		expect(field).toHaveAttribute('rows', '4');
	});

	it('shows the hint and updates its value', async () => {
		render(TextField, {
			props: { label: 'Notes', name: 'notes', value: '', hint: 'Be specific' }
		});
		expect(screen.getByText('Be specific')).toBeInTheDocument();
		const field = screen.getByLabelText('Notes');
		await fireEvent.input(field, { target: { value: 'Quiet corner' } });
		expect(field).toHaveValue('Quiet corner');
	});

	it('passes placeholder and disabled through', () => {
		render(TextField, {
			props: {
				label: 'Notes',
				name: 'notes',
				value: '',
				placeholder: 'Anything else?',
				disabled: true
			}
		});
		const field = screen.getByLabelText('Notes');
		expect(field).toHaveAttribute('placeholder', 'Anything else?');
		expect(field).toBeDisabled();
	});
});
