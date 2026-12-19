import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { loadInsights } from '#lib/server/insights';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, `/auth/login?next=${encodeURIComponent(url.pathname)}`);
	}
	// Unlike /pending (which degrades to "my edits" for normal users), this
	// dashboard is aggregate-only and has no meaning for non-admins.
	if (!locals.user.isAdmin) {
		throw error(403, 'Admin access required');
	}

	return loadInsights();
};
