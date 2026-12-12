import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import CheckboxField from '#lib/components/ui/CheckboxField.svelte';

describe('CheckboxField', () => {
	it('associates the label with the checkbox', () => {
		render(CheckboxField, { props: { label: 'Warm sleeping area', name: 'warm' } });
		expect(screen.getByLabelText('Warm sleeping area')).toBeInstanceOf(HTMLInputElement);
	});

	it('treats null as unchecked', () => {
		render(CheckboxField, { props: { label: 'Outlets', name: 'outlets', checked: null } });
		expect(screen.getByRole('checkbox')).not.toBeChecked();
	});

	it('toggles on click', async () => {
		render(CheckboxField, { props: { label: 'Toilets', name: 'toilets', checked: false } });
		const checkbox = screen.getByRole('checkbox');
		await fireEvent.click(checkbox);
		expect(checkbox).toBeChecked();
	});

	it('respects disabled', async () => {
		render(CheckboxField, {
			props: { label: 'WiFi', name: 'wifi', checked: false, disabled: true }
		});
		const checkbox = screen.getByRole('checkbox');
		expect(checkbox).toBeDisabled();
		await fireEvent.click(checkbox);
		expect(checkbox).not.toBeChecked();
	});
});
