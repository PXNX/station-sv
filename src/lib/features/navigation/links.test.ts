import { describe, expect, it } from 'vitest';
import { isActivePath } from './links';

describe('isActivePath', () => {
	it('matches the home route only exactly', () => {
		expect(isActivePath('/', '/')).toBe(true);
		expect(isActivePath('/favorites', '/')).toBe(false);
		expect(isActivePath('/station/8011160', '/')).toBe(false);
	});

	it('matches a route and its children', () => {
		expect(isActivePath('/favorites', '/favorites')).toBe(true);
		expect(isActivePath('/favorites/123', '/favorites')).toBe(true);
		expect(isActivePath('/changelog', '/changelog')).toBe(true);
	});

	it('does not match a route that only shares a prefix', () => {
		expect(isActivePath('/about-us', '/about')).toBe(false);
		expect(isActivePath('/favorites', '/favorite')).toBe(false);
	});

	it('ignores the query string because it receives a pathname', () => {
		expect(isActivePath('/', '/')).toBe(true);
	});
});
