<!-- src/lib/components/shell/AppFooter.svelte -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import FluentBranchFork24Regular from '~icons/fluent/branch-fork-24-regular';
	import { infoLinks } from '#lib/features/navigation/links';

	const year = new Date().getFullYear();
</script>

<footer class="mt-12 border-t border-white/8 pt-8 pb-4 lg:mt-16">
	<div class="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
		<div class="max-w-sm">
			<p class="text-sm font-bold tracking-tight text-white">
				Station<span class="text-signal-400">Atlas</span>
			</p>
			<p class="mt-2 text-xs leading-relaxed text-white/50">
				A community-maintained guide to the amenities that matter when travelling by train — open
				data, offline-friendly, no account needed.
			</p>
		</div>

		<nav aria-label="Footer" class="grid grid-cols-2 gap-x-10 gap-y-2 text-xs sm:text-right">
			<div class="space-y-2">
				<p class="eyebrow">Explore</p>
				<a
					href={resolve('/favorites')}
					class="flex min-h-7 items-center text-white/60 transition-colors hover:text-white sm:justify-end"
				>
					Favorites
				</a>
				{#each infoLinks as link (link.href)}
					<a
						href={resolve(link.href)}
						class="flex min-h-7 items-center text-white/60 transition-colors hover:text-white sm:justify-end"
					>
						{link.label}
					</a>
				{/each}
			</div>
			<div class="space-y-2">
				<p class="eyebrow">Legal</p>
				<a
					href={resolve('/privacy-policy')}
					class="flex min-h-7 items-center text-white/60 transition-colors hover:text-white sm:justify-end"
				>
					Privacy
				</a>
				<a
					href="https://github.com/PXNX/station-sv"
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex min-h-7 w-full items-center gap-1.5 text-white/60 transition-colors hover:text-white sm:justify-end"
				>
					<FluentBranchFork24Regular class="size-3.5" />
					GitHub
				</a>
			</div>
		</nav>
	</div>

	<div
		class="mt-8 flex flex-col gap-2 border-t border-white/6 pt-4 text-[11px] text-white/40 sm:flex-row sm:items-center sm:justify-between"
	>
		<p>© {year} Station Atlas · Community-maintained station data</p>
		<p>Data from DB StaDa, Bahn-Vorhersage and Railway-Stations.org</p>
	</div>
</footer>
