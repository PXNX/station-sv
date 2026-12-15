// src/routes/auth/login/+page.server.ts
// Signing in again is confusing when a session already exists; go where the
// sign-in would have gone instead.
import { redirect } from '@sveltejs/kit';
import { safeRedirectPath } from '#lib/server/auth';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user) redirect(303, safeRedirectPath(url.searchParams.get('next')));
};
