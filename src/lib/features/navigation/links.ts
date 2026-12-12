// src/lib/features/navigation/links.ts
// One definition of the main navigation, shared by the desktop sidebar, the
// mobile header and the bottom dock.
import type { IconComponent } from '#lib/design/tokens';
import FluentSearch24Regular from '~icons/fluent/search-24-regular';
import FluentHeart24Regular from '~icons/fluent/heart-24-regular';
import FluentHistory24Regular from '~icons/fluent/history-24-regular';
import FluentInfo24Regular from '~icons/fluent/info-24-regular';

export interface NavLink {
	/** Literal route id so resolve() can check it against the generated routes. */
	href: '/' | '/favorites' | '/changelog' | '/about';
	label: string;
	icon: IconComponent;
}

export const primaryLinks: NavLink[] = [
	{ href: '/', label: 'Search', icon: FluentSearch24Regular },
	{ href: '/favorites', label: 'Favorites', icon: FluentHeart24Regular },
	{ href: '/changelog', label: 'Changelog', icon: FluentHistory24Regular },
	{ href: '/about', label: 'About', icon: FluentInfo24Regular }
];

/** True for the exact route or one of its children; "/" only matches itself. */
export function isActivePath(pathname: string, href: string): boolean {
	if (href === '/') return pathname === '/';
	return pathname === href || pathname.startsWith(`${href}/`);
}
