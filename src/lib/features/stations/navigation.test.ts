import { describe, expect, it } from 'vitest';
import { shouldAnimateStationNavigation } from './navigation';

const plainClick = {
	defaultPrevented: false,
	button: 0,
	metaKey: false,
	ctrlKey: false,
	shiftKey: false,
	altKey: false
};

describe('shouldAnimateStationNavigation', () => {
	it('animates a plain primary click', () => {
		expect(shouldAnimateStationNavigation(plainClick)).toBe(true);
	});

	it('preserves modified or browser-managed link actions', () => {
		expect(shouldAnimateStationNavigation({ ...plainClick, ctrlKey: true })).toBe(false);
		expect(shouldAnimateStationNavigation({ ...plainClick, button: 1 })).toBe(false);
		expect(shouldAnimateStationNavigation({ ...plainClick, defaultPrevented: true })).toBe(false);
	});
});

describe('shouldAnimateStationNavigation modifiers', () => {
	const base = {
		defaultPrevented: false,
		button: 0,
		metaKey: false,
		ctrlKey: false,
		shiftKey: false,
		altKey: false
	};

	it.each(['metaKey', 'ctrlKey', 'shiftKey', 'altKey'] as const)(
		'leaves %s clicks to the browser',
		(modifier) => {
			expect(shouldAnimateStationNavigation({ ...base, [modifier]: true })).toBe(false);
		}
	);

	it('ignores non-primary buttons', () => {
		expect(shouldAnimateStationNavigation({ ...base, button: 1 })).toBe(false);
		expect(shouldAnimateStationNavigation({ ...base, button: 2 })).toBe(false);
	});

	it('does nothing when another handler already prevented the event', () => {
		expect(shouldAnimateStationNavigation({ ...base, defaultPrevented: true })).toBe(false);
	});
});
