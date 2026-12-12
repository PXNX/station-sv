<!-- src/routes/changelog/+page.svelte -->
<script lang="ts">
	import { changelog, CHANGE_KIND_LABELS, type ChangeKind } from '#lib/changelog';
	import { Badge, Button, Calendar, Card, PageHeader } from '#lib/components/ui';
	import type { Tone } from '#lib/design/tokens';
	import { formatLongDate } from '#lib/utils/format';
	import FluentEmojiSparkles from '~icons/fluent-emoji/sparkles';
	import FluentArrowSync24Regular from '~icons/fluent/arrow-sync-24-regular';

	let selected = $state<string | null>(null);

	const dates = changelog.map((entry) => entry.date);
	const entries = $derived(
		selected ? changelog.filter((entry) => entry.date === selected) : changelog
	);

	const tones: Record<ChangeKind, Tone> = {
		added: 'success',
		changed: 'info',
		fixed: 'warning',
		performance: 'brand',
		removed: 'danger'
	};
</script>

<svelte:head>
	<title>Changelog · Station Atlas</title>
	<meta name="description" content="What changed recently in Station Atlas." />
</svelte:head>

<div class="animate-fade-up">
	<PageHeader
		title="What's new"
		icon={FluentEmojiSparkles}
		eyebrow="Changelog"
		description="What changed in Station Atlas, newest first."
	/>

	<div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
		<div class="min-w-0 space-y-5">
			{#each entries as entry (entry.date)}
				<article id={entry.date} class="card border border-white/10 bg-slate-900/60">
					<div class="card-body gap-4 p-5 sm:p-6">
						<header class="flex flex-wrap items-start justify-between gap-3">
							<div>
								<p class="eyebrow mb-1">
									<time datetime={entry.date}>{formatLongDate(entry.date)}</time>
								</p>
								<h2 class="text-xl font-bold text-white">{entry.title}</h2>
							</div>
							<Badge class="badge-outline text-white/50">
								{entry.changes.length}
								{entry.changes.length === 1 ? 'change' : 'changes'}
							</Badge>
						</header>

						<ul class="space-y-2.5">
							{#each entry.changes as change (change.text)}
								<li class="flex items-start gap-3 text-sm leading-relaxed text-white/70">
									<Badge tone={tones[change.kind]} class="mt-0.5 shrink-0">
										{CHANGE_KIND_LABELS[change.kind]}
									</Badge>
									<span class="min-w-0">{change.text}</span>
								</li>
							{/each}
						</ul>
					</div>
				</article>
			{/each}
		</div>

		<aside class="space-y-4 lg:sticky lg:top-6 lg:self-start">
			<Card title="Release calendar">
				<Calendar bind:value={selected} markers={dates} label="Release calendar" />
				{#if selected}
					<Button variant="ghost" size="sm" block class="mt-2" onclick={() => (selected = null)}>
						<FluentArrowSync24Regular class="size-4" />
						Show all releases
					</Button>
				{/if}
			</Card>

			<Card title="How to read this">
				<p class="text-xs leading-relaxed text-white/50">
					Only changes you can notice in the app. Entries are grouped by day, newest first, and the
					calendar marks every day with a release.
				</p>
			</Card>
		</aside>
	</div>
</div>
