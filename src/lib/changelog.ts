// src/lib/changelog.ts
// User-facing release notes. One entry per UTC day: merge changes into the
// day's existing entry instead of adding a second entry with the same date.
// Only list what people notice on the site - no internals, tests or tooling.

export type ChangeKind = 'added' | 'changed' | 'fixed' | 'performance' | 'removed';

export interface ChangelogChange {
	kind: ChangeKind;
	text: string;
}

export interface ChangelogEntry {
	/** UTC day, YYYY-MM-DD. Also used as the anchor and calendar key. */
	date: string;
	title: string;
	changes: ChangelogChange[];
}

export const CHANGE_KIND_LABELS: Record<ChangeKind, string> = {
	added: 'New',
	changed: 'Changed',
	fixed: 'Fixed',
	performance: 'Faster',
	removed: 'Removed'
};

export const changelog: ChangelogEntry[] = [
	{
		date: '2027-01-01',
		title: 'Less filler, clearer pages',
		changes: [
			{
				kind: 'changed',
				text: 'The search start page gets straight to the search box; placeholder onboarding and repeated filter descriptions are gone.'
			},
			{
				kind: 'changed',
				text: 'Station pages no longer repeat edit actions or transport counts, and the favorites and changelog pages drop redundant helper notes.'
			}
		]
	},
	{
		date: '2026-12-31',
		title: 'A clearer layout across the atlas',
		changes: [
			{
				kind: 'changed',
				text: 'Every page has been reorganized: a focused search workspace, station pages built around facilities, and cleaner guides, favorites and account screens.'
			},
			{
				kind: 'added',
				text: 'Phones and tablets get a proper bottom navigation bar, while the sidebar and footer have a clearer structure.'
			},
			{
				kind: 'changed',
				text: 'The admin dashboard now leads with key numbers, section links and easier-to-read tables and review cards.'
			},
			{
				kind: 'fixed',
				text: 'The About page now credits the data sources actually used by the atlas.'
			}
		]
	},
	{
		date: '2026-12-19',
		title: 'Faster pages and a clearer queue',
		changes: [
			{
				kind: 'performance',
				text: 'Station pages open immediately; photos and details fill in as they arrive.'
			},
			{
				kind: 'performance',
				text: 'Repeat visits reuse cached photos and sessions, so pages feel quicker.'
			},
			{
				kind: 'added',
				text: 'Admins get an insights page with data-quality, queue and contributor numbers.'
			},
			{
				kind: 'fixed',
				text: 'The search box on a results page no longer resets while you type.'
			}
		]
	},
	{
		date: '2026-12-15',
		title: 'Search without the wait',
		changes: [
			{
				kind: 'performance',
				text: 'Search results appear right away; station photos fill in as they load.'
			},
			{
				kind: 'performance',
				text: 'Station photos are reused, so repeat searches and station pages open faster.'
			},
			{
				kind: 'changed',
				text: 'Small labels and secondary text are easier to read, and links and buttons are easier to tap.'
			},
			{
				kind: 'fixed',
				text: 'Opening the sign-in page while already signed in takes you back to where you were going.'
			}
		]
	},
	{
		date: '2026-12-12',
		title: 'More room on desktop and a changelog',
		changes: [
			{
				kind: 'added',
				text: "A changelog page (the one you're reading) with a calendar of release days."
			},
			{
				kind: 'added',
				text: 'A sidebar on desktop keeps navigation at hand; on phones the important links sit right on the home page.'
			},
			{
				kind: 'changed',
				text: 'Sorting, account actions and the release calendar now use proper dropdown and calendar controls.'
			},
			{
				kind: 'changed',
				text: 'Wide screens use the extra room: results, saved stations and station pages sit in two columns.'
			},
			{
				kind: 'performance',
				text: 'The station map loads only when you open it, and the stylesheet only ships the components in use.'
			}
		]
	},
	{
		date: '2026-11-16',
		title: 'Clearer station pages',
		changes: [
			{
				kind: 'added',
				text: 'A themed error page that explains what happened - offline, not found or sign-in needed.'
			},
			{
				kind: 'changed',
				text: 'Station pages group amenities, identifiers and train types into clear sections.'
			},
			{
				kind: 'changed',
				text: 'Search results and the offline page are simpler; browsing by station size is gone.'
			},
			{
				kind: 'fixed',
				text: 'Train types are readable, photo links are stable and slow photo hosts no longer block a page.'
			},
			{
				kind: 'fixed',
				text: 'A proper favicon, and photo lookups fail quietly when a host is unreachable.'
			}
		]
	},
	{
		date: '2026-08-25',
		title: 'Station metadata returns',
		changes: [
			{ kind: 'added', text: 'The about page and station metadata are back.' },
			{ kind: 'fixed', text: 'Opening a station shows a spinner instead of looking stuck.' },
			{ kind: 'changed', text: 'Search feedback is simpler and less noisy.' }
		]
	},
	{
		date: '2026-08-22',
		title: 'Richer station data',
		changes: [{ kind: 'changed', text: 'Station data is richer and navigation is clearer.' }]
	},
	{
		date: '2026-08-20',
		title: 'Interface cleanup',
		changes: [
			{
				kind: 'changed',
				text: 'A general pass over the interface: smaller details, fewer rough edges.'
			}
		]
	}
];
