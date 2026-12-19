import type { RequestEvent } from '@sveltejs/kit';
import { isActionFailure } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { expectRedirect, formRequest, requestEvent } from '../../../../../../test/helpers/event';
import { withRollback } from '../../../../../../test/helpers/db';

vi.mock('#lib/server/db', async () => ({ db: (await import('#lib/server/db.mock')).db }));

import { actions, load } from './+page.server';
import { db } from '#lib/server/db';
import { pendingEdits, stations } from '#lib/server/schema';
import { and, eq } from 'drizzle-orm';

type LoadEvent = Parameters<typeof load>[0];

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

function submit(eva: string, fields: Record<string, string>, viewer: typeof admin | typeof user) {
	const event = requestEvent({
		params: { eva },
		request: formRequest(fields),
		locals: { user: viewer, session: { id: 'sid' } }
	});
	return (actions.default as unknown as (event: RequestEvent) => Promise<unknown>)(event);
}

describe('edit page load', () => {
	it('redirects anonymous visitors and pre-fills the form from a pending edit', async () => {
		await expectRedirect(
			load(
				requestEvent({
					params: { eva: '8011160' },
					url: new URL('http://localhost/station/8011160/edit')
				}) as unknown as LoadEvent
			),
			{ status: 302, location: '/auth/login?next=%2Fstation%2F8011160%2Fedit' }
		);

		const data = await load(
			requestEvent({
				params: { eva: '8011160' },
				locals: { user, session: { id: 'sid' } }
			}) as unknown as LoadEvent
		);

		const [station] = await db.select().from(stations).where(eq(stations.eva, 8011160));
		expect(data.hasPendingEdit).toBe(true);
		expect(data.pendingEditId).not.toBeNull();
		expect(data.station.has_warm_sleep).toBe(true);
		expect(data.originalStation.has_warm_sleep).toBe(station.hasWarmSleep ?? false);
	});

	it('rejects a non-numeric EVA and an unknown station', async () => {
		const event = (eva: string) =>
			requestEvent({
				params: { eva },
				locals: { user, session: { id: 'sid' } }
			}) as unknown as LoadEvent;

		await expect(load(event('abc'))).rejects.toMatchObject({ status: 400 });
		await expect(load(event('1'))).rejects.toMatchObject({ status: 404 });
	});
});

describe('edit page action', () => {
	it('an admin saves directly while a user creates and then updates a pending edit', async () => {
		await withRollback(async () => {
			await expectRedirect(
				submit('8011160', { has_warm_sleep: 'on', sleep_notes: 'Quiet corner' }, admin),
				{ status: 303, location: '/station/8011160' }
			);
			const [saved] = await db.select().from(stations).where(eq(stations.eva, 8011160));
			expect(saved.hasWarmSleep).toBe(true);
			expect(saved.sleepNotes).toBe('Quiet corner');
		});

		await withRollback(async () => {
			await expectRedirect(
				submit('8000207', { has_outlets: 'on', outlet_notes: 'By the kiosk' }, user),
				{ status: 303, location: '/station/8000207?submitted=true' }
			);
			const [created] = await db
				.select()
				.from(pendingEdits)
				.where(and(eq(pendingEdits.stationEva, 8000207), eq(pendingEdits.userId, 'mock-user')));
			expect(created.hasOutlets).toBe(true);
			expect(created.outletNotes).toBe('By the kiosk');

			await expectRedirect(
				submit('8000207', { has_outlets: 'on', outlet_notes: 'Moved to platform 3' }, user),
				{ status: 303, location: '/station/8000207?submitted=true' }
			);
			const rows = await db
				.select()
				.from(pendingEdits)
				.where(and(eq(pendingEdits.stationEva, 8000207), eq(pendingEdits.userId, 'mock-user')));
			expect(rows).toHaveLength(1);
			expect(rows[0].outletNotes).toBe('Moved to platform 3');
		});
	});

	it('turns a database failure into a 500 form failure instead of a redirect', async () => {
		const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.spyOn(db, 'update').mockImplementationOnce(() => {
			throw new Error('down');
		});

		const result = await submit('8011160', { wifi_notes: 'Fast' }, admin);

		expect(isActionFailure(result)).toBe(true);
		if (isActionFailure(result)) {
			expect(result.status).toBe(500);
			expect(result.data.error).toMatch(/Failed to submit edit/);
		}
		expect(consoleSpy).toHaveBeenCalledOnce();
	});
});
