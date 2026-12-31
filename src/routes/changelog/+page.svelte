<!-- src/routes/changelog/+page.svelte -->
<script lang="ts">
	import { changelog, CHANGE_KIND_LABELS, type ChangeKind } from '#lib/changelog';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import PageHeader from '#lib/components/ui/PageHeader.svelte';
	import type { Tone } from '#lib/design/tokens';
	import { formatLongDate } from '#lib/utils/format';
	import FluentEmojiSparkles from '~icons/fluent-emoji/sparkles';
	import FluentBookOpen24Regular from '~icons/fluent/book-open-24-regular';
	import FluentHistory24Regular from '~icons/fluent/history-24-regular';

	const tones: Record<ChangeKind, Tone> = {
		added: 'success',
		changed: 'info',
		fixed: 'warning',
		performance: 'brand',
		removed: 'danger'
	};

	const shortDateFormatter = new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC'
	});

	function formatShortDate(iso: string) {
		const [year, month, day] = iso.split('-').map(Number);
		return shortDateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
	}
</script>

<svelte:head>
	<title>Changelog · Station Atlas</title>
	<meta name="description" content="What changed recently in Station Atlas." />
</svelte:head>

<div class="animate-fade-up mx-auto max-w-6xl">
	<PageHeader
		title="What's new"
		icon={FluentEmojiSparkles}
		eyebrow="Changelog"
		description="What changed in Station Atlas, newest first."
	/>

	<nav aria-label="Releases" class="mb-6 lg:hidden">
		<p class="eyebrow mb-2 flex items-center gap-2">
			<span class="bg-signal-400/70 h-1 w-5 rounded-full" aria-hidden="true"></span>
			Releases
		</p>
		<div class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
			{#each changelog as entry (entry.date)}
				<a
					href="#{entry.date}"
					class="hover:border-signal-400/40 hover:bg-signal-400/10 inline-flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/70 transition-colors hover:text-white"
				>
					<time datetime={entry.date}>{formatShortDate(entry.date)}</time>
					<span class="text-white/30" aria-hidden="true">·</span>
					<span class="text-white/45">{entry.changes.length}</span>
				</a>
			{/each}
		</div>
	</nav>

	<div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] xl:gap-10">
		<div class="relative min-w-0">
			<div
				class="from-signal-400/50 absolute top-2 bottom-2 left-2 w-px bg-gradient-to-b via-white/10 to-transparent sm:left-3"
				aria-hidden="true"
			></div>

			<div class="space-y-5">
				{#each changelog as entry, index (entry.date)}
					<article id={entry.date} class="relative scroll-mt-24 pl-8 sm:pl-11">
						<span
							class="bg-ink-950 border-signal-400/40 absolute top-6 left-0 grid size-4 place-items-center rounded-full border shadow-[0_0_0_4px_rgba(6,10,18,0.9)] sm:left-1"
							aria-hidden="true"
						>
							<span class="bg-signal-400 size-1.5 rounded-full"></span>
						</span>

						<Card padding="md" class="transition-colors hover:border-white/15">
							<header class="flex flex-wrap items-start justify-between gap-3">
								<div class="min-w-0">
									<p class="eyebrow mb-1.5">
										<time datetime={entry.date}>{formatLongDate(entry.date)}</time>
									</p>
									<h2 class="text-xl font-bold tracking-tight text-white">{entry.title}</h2>
								</div>
								<div class="flex shrink-0 flex-wrap items-center gap-2">
									{#if index === 0}
										<Badge tone="brand">Latest</Badge>
									{/if}
									<Badge tone="neutral">
										{entry.changes.length}
										{entry.changes.length === 1 ? 'change' : 'changes'}
									</Badge>
								</div>
							</header>

							<ul class="mt-4 space-y-2.5">
								{#each entry.changes as change (change.text)}
									<li class="flex items-start gap-3 text-sm leading-relaxed text-white/70">
										<Badge tone={tones[change.kind]} class="mt-0.5 shrink-0">
											{CHANGE_KIND_LABELS[change.kind]}
										</Badge>
										<span class="min-w-0">{change.text}</span>
									</li>
								{/each}
							</ul>
						</Card>
					</article>
				{/each}
			</div>
		</div>

		<aside class="hidden lg:block">
			<div class="sticky top-6 space-y-4">
				<Card title="Releases" icon={FluentHistory24Regular}>
					<nav aria-label="Release dates">
						<ol class="space-y-0.5">
							{#each changelog as entry (entry.date)}
								<li>
									<a
										href="#{entry.date}"
										class="group flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white"
									>
										<span class="flex min-w-0 items-center gap-2.5">
											<span
												class="bg-signal-400/60 size-1.5 shrink-0 rounded-full transition-transform group-hover:scale-125"
											></span>
											<time datetime={entry.date} class="truncate">
												{formatLongDate(entry.date)}
											</time>
										</span>
										<span
											class="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] font-semibold text-white/50"
										>
											{entry.changes.length}
										</span>
									</a>
								</li>
							{/each}
						</ol>
					</nav>
				</Card>

				<Card title="How to read this" icon={FluentBookOpen24Regular}>
					<p class="text-xs leading-relaxed text-white/50">
						Only changes you can notice in the app. Entries are grouped by day, newest first.
					</p>
				</Card>
			</div>
		</aside>
	</div>
</div>
