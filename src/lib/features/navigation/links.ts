// src/lib/features/navigation/links.ts
// One definition of the main navigation, shared by the desktop sidebar, the
// mobile dock and the footer.
import type { IconComponent } from '#lib/design/tokens';
import FluentSearch24Regular from '~icons/fluent/search-24-regular';
import FluentHeart24Regular from '~icons/fluent/heart-24-regular';
import FluentHistory24Regular from '~icons/fluent/history-24-regular';
import FluentInfo24Regular from '~icons/fluent/info-24-regular';
import FluentStar24Regular from '~icons/fluent/star-24-regular';
import FluentDataBar24Regular from '~icons/fluent/data-bar-vertical-24-regular';

export interface NavLink {
	/** Literal route id so resolve() can check it against the generated routes. */
	href: '/' | '/favorites' | '/changelog' | '/about';
	label: string;
	description: string;
	icon: IconComponent;
}

export const primaryLinks: NavLink[] = [
	{ href: '/', label: 'Search', description: 'Find stations', icon: FluentSearch24Regular },
	{
		href: '/favorites',
		label: 'Favorites',
		description: 'Saved stations',
		icon: FluentHeart24Regular
	},
	{
		href: '/changelog',
		label: 'Changelog',
		description: 'What is new',
		icon: FluentHistory24Regular
	},
	{ href: '/about', label: 'About', description: 'Data and project', icon: FluentInfo24Regular }
];

export const exploreLinks = primaryLinks.slice(0, 2);
export const infoLinks = primaryLinks.slice(2);

export interface AdminLink {
	href: '/(admin)/pending' | '/(admin)/insights';
	match: string;
	label: string;
	description: string;
	icon: IconComponent;
}

export const adminLinks: AdminLink[] = [
	{
		href: '/(admin)/pending',
		match: '/pending',
		label: 'Pending edits',
		description: 'Review contributions',
		icon: FluentStar24Regular
	},
	{
		href: '/(admin)/insights',
		match: '/insights',
		label: 'Insights',
		description: 'Data quality',
		icon: FluentDataBar24Regular
	}
];

/** True for the exact route or one of its children; "/" only matches itself. */
export function isActivePath(pathname: string, href: string): boolean {
	if (href === '/') return pathname === '/';
	return pathname === href || pathname.startsWith(`${href}/`);
}
