<!-- src/routes/(admin)/pending/+page.svelte -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import FluentArrowRight24Regular from '~icons/fluent/arrow-right-24-regular';
	import FluentBuilding24Regular from '~icons/fluent/building-24-regular';
	import FluentCalendar24Regular from '~icons/fluent/calendar-24-regular';
	import FluentClipboardTask24Regular from '~icons/fluent/clipboard-task-24-regular';
	import FluentClock24Regular from '~icons/fluent/clock-24-regular';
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

	let { data, form } = $props();

	const formatNumber = (value: number) => value.toLocaleString('en-US');

	const summary = $derived.by(() => {
		const edits = data.pendingEdits;
		const times = edits
			.map(({ edit }: { edit: { createdAt: string | Date } }) => new Date(edit.createdAt).getTime())
			.filter((time: number) => Number.isFinite(time));
		return {
			pending: edits.length,
			stations: new Set(edits.map(({ station }: { station: { eva: number } }) => station.eva)).size,
			oldest: times.length > 0 ? new Date(times.reduce((a, b) => (a < b ? a : b))) : null,
			newest: times.length > 0 ? new Date(times.reduce((a, b) => (a > b ? a : b))) : null
		};
	});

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
		<section aria-label="Queue summary" class="mb-6">
			<Card>
				<p class="text-sm leading-relaxed text-white/65">
					{data.isAdmin
						? 'Each card below shows only the fields a contributor changed. Compare the before and after values, then approve the edit to apply it to the station or reject it to discard it.'
						: 'These submissions are waiting for an administrator to review. You can cancel a submission while it is still pending.'}
				</p>
				<dl class="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] p-3.5 sm:p-4">
						<dt class="flex items-center gap-2.5">
							<span
								class="text-signal-300 grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.05]"
							>
								<FluentClipboardTask24Regular class="size-4" />
							</span>
							<span class="eyebrow leading-snug">Pending edits</span>
						</dt>
						<dd class="mt-2.5 text-2xl font-bold tracking-tight text-white tabular-nums">
							{formatNumber(summary.pending)}
						</dd>
					</div>
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] p-3.5 sm:p-4">
						<dt class="flex items-center gap-2.5">
							<span
								class="grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-teal-300"
							>
								<FluentBuilding24Regular class="size-4" />
							</span>
							<span class="eyebrow leading-snug">Distinct stations</span>
						</dt>
						<dd class="mt-2.5 text-2xl font-bold tracking-tight text-white tabular-nums">
							{formatNumber(summary.stations)}
						</dd>
					</div>
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] p-3.5 sm:p-4">
						<dt class="flex items-center gap-2.5">
							<span
								class="grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-amber-300"
							>
								<FluentClock24Regular class="size-4" />
							</span>
							<span class="eyebrow leading-snug">Oldest submission</span>
						</dt>
						<dd
							class="mt-2.5 text-base leading-snug font-bold tracking-tight text-white sm:text-lg"
						>
							{summary.oldest ? formatDateTime(summary.oldest) : '–'}
						</dd>
					</div>
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] p-3.5 sm:p-4">
						<dt class="flex items-center gap-2.5">
							<span
								class="grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-sky-300"
							>
								<FluentCalendar24Regular class="size-4" />
							</span>
							<span class="eyebrow leading-snug">Newest submission</span>
						</dt>
						<dd
							class="mt-2.5 text-base leading-snug font-bold tracking-tight text-white sm:text-lg"
						>
							{summary.newest ? formatDateTime(summary.newest) : '–'}
						</dd>
					</div>
				</dl>
				<p class="mt-4 text-xs text-white/45">
					Oldest submissions are listed first.{#if data.isAdmin}
						Approving a submission overwrites the station fields shown in its diff.{/if}
				</p>
			</Card>
		</section>

		<section aria-label="Pending edit cards">
			<div class="grid gap-4 xl:grid-cols-2">
				{#each data.pendingEdits as { edit, station, user } (edit.id)}
					{@const changes = getChanges(edit, station)}
					<Card padding="none" class="flex min-w-0 flex-col">
						<div class="border-b border-white/8 p-4 sm:p-5">
							<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
								<div class="min-w-0">
									<div class="flex flex-wrap items-center gap-2">
										<h2
											class="min-w-0 text-lg font-bold break-words text-white [overflow-wrap:anywhere] sm:text-xl"
										>
											{station.name}
										</h2>
										<Badge tone={changes.length > 0 ? 'warning' : 'neutral'}>
											{changes.length}
											{changes.length === 1 ? 'change' : 'changes'}
										</Badge>
									</div>
									<p
										class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/50"
									>
										<span class="font-mono">#{station.eva}</span>
										{#if station.city}
											<span aria-hidden="true">·</span>
											<span class="min-w-0 break-words [overflow-wrap:anywhere]"
												>{station.city}</span
											>
										{/if}
										{#if station.country}
											<span aria-hidden="true">·</span>
											<span>{station.country.toUpperCase()}</span>
										{/if}
									</p>
									<p class="mt-2 text-xs leading-relaxed text-white/55">
										{#if data.isAdmin}
											Submitted by
											<span class="font-medium break-words text-white/75 [overflow-wrap:anywhere]"
												>{user.name}</span
											>
											<span aria-hidden="true"> · </span>
										{/if}
										{formatDateTime(edit.createdAt)}
									</p>
									{#if !data.isAdmin}
										<Badge tone="warning" class="mt-2.5">Awaiting admin review</Badge>
									{/if}
								</div>
								<Button
									href={resolve('/station/[eva]', { eva: String(station.eva) })}
									variant="secondary"
									size="sm"
									class="shrink-0 self-start"
								>
									View station
									<FluentArrowRight24Regular class="size-4" />
								</Button>
							</div>
						</div>

						<div class="flex-1 space-y-2.5 p-4 sm:p-5">
							{#if changes.length === 0}
								<p
									class="rounded-xl border border-dashed border-white/10 px-3.5 py-4 text-center text-sm text-white/50"
								>
									No field values differ from the station record.
								</p>
							{:else}
								{#each changes as change (change.label)}
									<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.03] p-3">
										<h3 class="mb-2 text-xs font-bold tracking-wide text-white/75 uppercase">
											{change.label}
										</h3>
										<div class="grid gap-1.5 sm:grid-cols-2">
											<div
												class="min-w-0 rounded-lg border border-white/8 border-l-2 border-l-rose-400/70 bg-rose-500/[0.07] px-3 py-2"
											>
												<p
													class="mb-1 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-rose-300/90 uppercase"
												>
													<span class="font-mono text-xs normal-case" aria-hidden="true">−</span>
													Before
												</p>
												<p
													class="min-w-0 text-xs leading-relaxed break-words text-white/60 [overflow-wrap:anywhere]"
												>
													{formatValue(change.oldValue)}
												</p>
											</div>
											<div
												class="min-w-0 rounded-lg border border-white/8 border-l-2 border-l-emerald-400/70 bg-emerald-500/[0.07] px-3 py-2"
											>
												<p
													class="mb-1 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-emerald-300/90 uppercase"
												>
													<span class="font-mono text-xs normal-case" aria-hidden="true">+</span>
													After
												</p>
												<p
													class="min-w-0 text-xs leading-relaxed break-words text-white/85 [overflow-wrap:anywhere]"
												>
													{formatValue(change.newValue)}
												</p>
											</div>
										</div>
									</div>
								{/each}
							{/if}
						</div>

						<div
							class="bg-ink-900/95 flex flex-col gap-2 rounded-b-2xl border-t border-white/8 p-4 backdrop-blur-md sm:sticky sm:bottom-0 sm:z-10 sm:flex-row sm:items-center sm:justify-end sm:px-5 sm:py-3.5"
						>
							{#if data.isAdmin}
								<form method="POST" action="?/approve" use:enhance class="w-full sm:w-auto">
									<input type="hidden" name="editId" value={edit.id} />
									<Button type="submit" variant="success" class="w-full sm:w-auto">
										<FluentEmojiCheckMark class="size-4" />
										Approve
									</Button>
								</form>
								<form method="POST" action="?/reject" use:enhance class="w-full sm:w-auto">
									<input type="hidden" name="editId" value={edit.id} />
									<Button type="submit" variant="danger" class="w-full sm:w-auto">
										<FluentEmojiCrossMark class="size-4" />
										Reject
									</Button>
								</form>
							{:else}
								<form method="POST" action="?/remove" use:enhance class="w-full sm:w-auto">
									<input type="hidden" name="editId" value={edit.id} />
									<Button type="submit" variant="danger" class="w-full sm:w-auto">
										<FluentEmojiCrossMark class="size-4" />
										Cancel submission
									</Button>
								</form>
							{/if}
						</div>
					</Card>
				{/each}
			</div>
		</section>
	{/if}
</div>
