import type { RequestEvent } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { expectRedirect, formRequest, requestEvent } from '../../../../test/helpers/event';
import { withRollback } from '../../../../test/helpers/db';

vi.mock('#lib/server/db', async () => ({ db: (await import('#lib/server/db.mock')).db }));

import { actions, load } from './+page.server';
import { db } from '#lib/server/db';
import { pendingEdits, stations } from '#lib/server/schema';
import { and, eq } from 'drizzle-orm';

type LoadEvent = Parameters<typeof load>[0];
type ActionResult = { success: boolean; error?: string };

const admin = {
	id: 'mock-admin',
	email: 'admin@example.com',
	name: 'Ada Admin',
	picture: null,
	isAdmin: true
};
const user = {
	id: 'mock-user',
	email: 'traveler@example.com',
	name: 'Mira Traveler',
	picture: null,
	isAdmin: false
};

function runAction(name: keyof typeof actions, event: RequestEvent): Promise<ActionResult> {
	return (actions[name] as unknown as (event: RequestEvent) => Promise<ActionResult>)(event);
}

const actionEvent = (editId: number, viewer: typeof admin | typeof user) =>
	requestEvent({
		request: formRequest({ editId: String(editId) }),
		locals: { user: viewer, session: { id: 'sid' } }
	});

async function firstPendingEdit() {
	const rows = await db
		.select()
		.from(pendingEdits)
		.where(eq(pendingEdits.status, 'pending'))
		.limit(1);
	return rows[0];
}

describe('pending page load', () => {
	it('redirects anonymous visitors to sign-in with the current path', async () => {
		await expectRedirect(
			load(requestEvent({ url: new URL('http://localhost/pending') }) as unknown as LoadEvent),
			{ status: 302, location: '/auth/login?next=%2Fpending' }
		);
	});

	it('scopes the list to the viewer: admins see every edit, users only their own', async () => {
		await withRollback(async () => {
			await db.insert(pendingEdits).values({ stationEva: 8011160, userId: 'mock-admin' });

			const asAdmin = await load(
				requestEvent({ locals: { user: admin, session: { id: 'sid' } } }) as unknown as LoadEvent
			);
			expect(asAdmin.isAdmin).toBe(true);
			expect(asAdmin.pendingEdits).toHaveLength(3);

			const asUser = await load(
				requestEvent({ locals: { user, session: { id: 'sid' } } }) as unknown as LoadEvent
			);
			expect(asUser.isAdmin).toBe(false);
			expect(asUser.pendingEdits).toHaveLength(2);
			expect(asUser.pendingEdits.every((row) => row.edit.userId === 'mock-user')).toBe(true);
		});
	});
});

describe('pending page actions', () => {
	it('approve applies the edit to the station and marks it approved, and refuses non-admins', async () => {
		await withRollback(async () => {
			const edit = await firstPendingEdit();

			const refused = await runAction('approve', actionEvent(edit.id, user));
			expect(refused).toEqual({ success: false, error: 'Admin access required' });

			const result = await runAction('approve', actionEvent(edit.id, admin));
			expect(result).toEqual({ success: true });

			const [reviewed] = await db.select().from(pendingEdits).where(eq(pendingEdits.id, edit.id));
			expect(reviewed.status).toBe('approved');
			expect(reviewed.reviewedBy).toBe('mock-admin');
			expect(reviewed.reviewedAt).toBeInstanceOf(Date);

			const [station] = await db.select().from(stations).where(eq(stations.eva, edit.stationEva));
			expect(station.hasWarmSleep).toBe(edit.hasWarmSleep);
			expect(station.sleepNotes).toBe(edit.sleepNotes);
			expect(station.hasOutlets).toBe(edit.hasOutlets);
			expect(station.hasToilets).toBe(edit.hasToilets);
			expect(station.toiletsOpenAtNight).toBe(edit.toiletsOpenAtNight);
			expect(station.isOpen24h).toBe(edit.isOpen24h);
			expect(station.openingHours).toBe(edit.openingHours);
			expect(station.hasWifi).toBe(edit.hasWifi);
			expect(station.wifiHasLimit).toBe(edit.wifiHasLimit);
			expect(station.additionalInfo).toBe(edit.additionalInfo);

			expect(await runAction('approve', actionEvent(999999, admin))).toEqual({
				success: false,
				error: 'Edit not found'
			});
		});
	});

	it('reject marks an edit rejected and remove deletes only the caller own edit', async () => {
		await withRollback(async () => {
			const edit = await firstPendingEdit();

			const rejected = await runAction('reject', actionEvent(edit.id, admin));
			expect(rejected).toEqual({ success: true });
			const [afterReject] = await db
				.select()
				.from(pendingEdits)
				.where(eq(pendingEdits.id, edit.id));
			expect(afterReject.status).toBe('rejected');

			await db.insert(pendingEdits).values({ stationEva: 8011160, userId: 'mock-admin' });
			const [adminEdit] = await db
				.select()
				.from(pendingEdits)
				.where(and(eq(pendingEdits.userId, 'mock-admin'), eq(pendingEdits.status, 'pending')))
				.limit(1);

			const foreign = await runAction('remove', actionEvent(adminEdit.id, user));
			expect(foreign.success).toBe(false);
			expect(foreign.error).toMatch(/only remove your own/);
			expect(
				await db.select().from(pendingEdits).where(eq(pendingEdits.id, adminEdit.id))
			).toHaveLength(1);

			const own = await runAction('remove', actionEvent(adminEdit.id, admin));
			expect(own).toEqual({ success: true });
			expect(
				await db.select().from(pendingEdits).where(eq(pendingEdits.id, adminEdit.id))
			).toHaveLength(0);
		});
	});
});
