<!-- src/routes/offline/+page.svelte -->
<script lang="ts">
	import FluentCloudOffline24Regular from '~icons/fluent/cloud-offline-24-regular';
	import FluentArrowClockwise24Regular from '~icons/fluent/arrow-clockwise-24-regular';
	import FluentHeart24Regular from '~icons/fluent/heart-24-regular';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import { favorites } from '#lib/features/favorites/state.svelte';
	import { network } from '#lib/features/network/online.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	$effect(() => {
		favorites.load();
		network.start();
	});

	// This page is prerendered, so reloading it would only show it again. Retry
	// the page that actually failed instead.
	function retry() {
		if (history.length > 1) history.back();
		else goto(resolve('/'));
	}
</script>

<svelte:head>
	<title>Offline · Station Atlas</title>
	<meta name="description" content="Saved stations are still available offline." />
</svelte:head>

<div class="animate-fade-up mx-auto flex w-full max-w-2xl flex-col justify-center py-4 sm:py-8">
	<Card padding="none" class="overflow-hidden">
		<div class="relative overflow-hidden px-6 pt-10 pb-8 text-center sm:px-10 sm:pt-12">
			<div
				class="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(22rem_13rem_at_50%_0%,rgba(251,191,36,0.13),transparent_70%)]"
				aria-hidden="true"
			></div>

			<div class="relative">
				<p class="eyebrow mb-3 flex items-center justify-center gap-2">
					<span class="bg-amber-400/70 h-1 w-5 rounded-full" aria-hidden="true"></span>
					Station Atlas
				</p>

				<div
					class="animate-pop mx-auto mb-5 grid size-20 place-items-center rounded-3xl border border-amber-400/25 bg-amber-400/10 text-amber-300 shadow-xl shadow-black/20"
				>
					<FluentCloudOffline24Regular class="size-9" />
				</div>

				<h1 class="text-3xl font-bold tracking-tight text-white sm:text-4xl">You're offline</h1>
				<p class="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/60">
					New searches need a connection. Your saved stations are still here.
				</p>
			</div>
		</div>

		<div class="space-y-4 border-t border-white/8 bg-white/[0.02] p-5 sm:p-6">
			<Card variant="inset" padding="sm" class="flex items-center gap-3">
				<span
					class="text-signal-300 grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04]"
				>
					<FluentHeart24Regular class="size-5" />
				</span>
				<div class="min-w-0 flex-1">
					{#if favorites.count > 0}
						<p class="text-sm font-semibold text-white">
							{favorites.count} saved {favorites.count === 1 ? 'station' : 'stations'} available
						</p>
						<p class="mt-0.5 text-xs text-white/50">
							Stored on this device and ready to open offline.
						</p>
					{:else}
						<p class="text-sm font-semibold text-white">No saved stations yet</p>
						<p class="mt-0.5 text-xs text-white/50">
							Save stations while online to keep them here.
						</p>
					{/if}
				</div>
			</Card>

			<p class="text-sm leading-relaxed text-white/65">
				<a
					href={resolve('/favorites')}
					class="text-signal-300 decoration-signal-300/40 hover:text-signal-200 font-semibold underline underline-offset-2 transition-colors"
				>
					Favorites
				</a>
				are stored on this device. Pages you opened earlier may still work from the cache.
			</p>

			<div class="flex flex-col gap-3 pt-1 sm:flex-row sm:justify-center">
				<Button onclick={retry} icon={FluentArrowClockwise24Regular}>Try again</Button>
				<Button variant="secondary" href={resolve('/favorites')} icon={FluentHeart24Regular}>
					View favorites
				</Button>
			</div>
		</div>
	</Card>
</div>
