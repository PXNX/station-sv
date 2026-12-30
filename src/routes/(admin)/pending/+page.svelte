<!-- src/routes/(admin)/pending/+page.svelte -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import FluentEmojiCheckMark from '~icons/fluent-emoji/check-mark';
	import FluentEmojiCrossMark from '~icons/fluent-emoji/cross-mark';
	import FluentEmojiHourglass from '~icons/fluent-emoji/hourglass-not-done';
	import { formatDateTime } from '#lib/utils/format';
	import Alert from '#lib/components/ui/Alert.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import PageHeader from '#lib/components/ui/PageHeader.svelte';
	import { resolve } from '$app/paths';

	let { data, form } = $props();

	function formatValue(value: unknown): string {
		if (value === null || value === undefined || value === '') return 'Not set';
		if (typeof value === 'boolean') return value ? 'Yes' : 'No';
		return String(value);
	}

	interface DiffField {
		label: string;
		oldValue: unknown;
		newValue: unknown;
		hasChanged: boolean;
	}

	function getChanges(
		edit: Record<string, unknown>,
		station: Record<string, unknown>
	): DiffField[] {
		// Both the edit and the station row come from Drizzle, so they share the
		// same camelCase property names.
		const fields: DiffField[] = (
			[
				['Warm sleeping area', 'hasWarmSleep'],
				['Sleep notes', 'sleepNotes'],
				['Power outlets', 'hasOutlets'],
				['Outlet notes', 'outletNotes'],
				['Toilets', 'hasToilets'],
				['Toilet notes', 'toiletNotes'],
				['Night toilets', 'toiletsOpenAtNight'],
				['Open 24/7', 'isOpen24h'],
				['Opening hours', 'openingHours'],
				['WiFi', 'hasWifi'],
				['WiFi data limit', 'wifiHasLimit'],
				['WiFi notes', 'wifiNotes'],
				['Additional info', 'additionalInfo']
			] as const
		).map(([label, key]) => {
			const oldValue = station[key];
			const newValue = edit[key];
			// An empty string and null both mean "not set", so clearing a field
			// shows up as a change instead of being filtered out.
			const normalize = (value: unknown) => (value === '' || value === undefined ? null : value);
			return {
				label,
				oldValue,
				newValue,
				hasChanged: newValue !== undefined && normalize(newValue) !== normalize(oldValue)
			};
		});

		return fields.filter((f) => f.hasChanged);
	}
</script>

<svelte:head>
	<title>Pending edits · Station Atlas</title>
	<meta name="description" content="Review community submissions." />
</svelte:head>

<div class="animate-fade-up">
	<PageHeader
		title={data.isAdmin ? 'Pending edits' : 'My pending edits'}
		icon={FluentEmojiHourglass}
		eyebrow="Contributions"
		description={data.isAdmin
			? 'Community submissions waiting for your review.'
			: 'Your submissions are waiting for an administrator to review them.'}
	/>

	{#if form?.error}
		<Alert tone="danger" class="mb-5">{form.error}</Alert>
	{/if}

	{#if data.pendingEdits.length === 0}
		<EmptyState
			icon={FluentEmojiCheckMark}
			title="All caught up"
			description={data.isAdmin
				? 'No submissions are waiting for review.'
				: 'You have no pending edits.'}
		>
			<Button href={resolve('/')}>Find a station</Button>
		</EmptyState>
	{:else}
		<div class="grid gap-5 xl:grid-cols-2">
			{#each data.pendingEdits as { edit, station, user } (edit.id)}
				{@const changes = getChanges(edit, station)}
				<Card>
					{#snippet actions()}
						<a
							href={resolve('/station/[eva]', { eva: String(station.eva) })}
							class="text-signal-300 decoration-signal-300/40 hover:text-signal-200 inline-flex min-h-6 items-center text-xs font-semibold underline underline-offset-2"
						>
							View station
						</a>
					{/snippet}

					<div class="flex flex-wrap items-start justify-between gap-3">
						<div>
							<h2 class="text-xl font-bold break-words text-white">{station.name}</h2>
							<p class="mt-1 text-xs text-white/55">
								{#if data.isAdmin}Submitted by {user.name} ·
								{/if}
								{formatDateTime(edit.createdAt)}
							</p>
						</div>
						<Badge tone="warning"
							>{changes.length} {changes.length === 1 ? 'change' : 'changes'}</Badge
						>
					</div>

					{#if !data.isAdmin}
						<Badge tone="warning" class="mt-3">Awaiting admin review</Badge>
					{/if}

					<div class="mt-5 space-y-2">
						{#each changes as change (change.label)}
							<div class="rounded-xl border border-white/8 bg-white/[0.03] p-3">
								<h3 class="mb-2 text-xs font-bold text-white/80">{change.label}</h3>
								<div class="grid gap-1.5 text-xs sm:grid-cols-2">
									<div class="rounded-lg border-l-2 border-rose-400/70 bg-rose-500/8 px-3 py-2">
										<span class="mr-2 font-mono text-rose-300">−</span>
										<span class="min-w-0 break-words text-white/60"
											>{formatValue(change.oldValue)}</span
										>
									</div>
									<div
										class="rounded-lg border-l-2 border-emerald-400/70 bg-emerald-500/8 px-3 py-2"
									>
										<span class="mr-2 font-mono text-emerald-300">+</span>
										<span class="min-w-0 break-words text-white/85"
											>{formatValue(change.newValue)}</span
										>
									</div>
								</div>
							</div>
						{/each}
					</div>

					<div class="mt-5 flex flex-wrap gap-2">
						{#if data.isAdmin}
							<form method="POST" action="?/approve" use:enhance>
								<input type="hidden" name="editId" value={edit.id} />
								<Button type="submit" variant="success" size="sm">
									<FluentEmojiCheckMark class="size-4" />
									Approve
								</Button>
							</form>
							<form method="POST" action="?/reject" use:enhance>
								<input type="hidden" name="editId" value={edit.id} />
								<Button type="submit" variant="danger" size="sm">
									<FluentEmojiCrossMark class="size-4" />
									Reject
								</Button>
							</form>
						{:else}
							<form method="POST" action="?/remove" use:enhance>
								<input type="hidden" name="editId" value={edit.id} />
								<Button type="submit" variant="danger" size="sm">
									<FluentEmojiCrossMark class="size-4" />
									Cancel submission
								</Button>
							</form>
						{/if}
					</div>
				</Card>
			{/each}
		</div>
	{/if}
</div>
