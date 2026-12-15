<!-- src/lib/components/AppFooter.svelte -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import FluentBranchFork24Regular from '~icons/fluent/branch-fork-24-regular';
</script>

<footer class="mt-16 border-t border-white/8 py-8">
	<div
		class="flex flex-col gap-4 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between"
	>
		<p>
			<span class="font-semibold text-white/70">Station Atlas</span>
			· Community-maintained station amenities across Europe.
		</p>
		<!-- min-h-6 keeps every link a full-size touch target, including on phones. -->
		<div class="flex flex-wrap items-center gap-x-5 gap-y-1">
			<a
				href={resolve('/favorites')}
				class="inline-flex min-h-6 items-center transition-colors hover:text-white/80"
			>
				Favorites
			</a>
			<a
				href={resolve('/about')}
				class="inline-flex min-h-6 items-center transition-colors hover:text-white/80"
			>
				About
			</a>
			<a
				href={resolve('/changelog')}
				class="inline-flex min-h-6 items-center transition-colors hover:text-white/80"
			>
				Changelog
			</a>
			<a
				href={resolve('/privacy-policy')}
				class="inline-flex min-h-6 items-center transition-colors hover:text-white/80"
			>
				Privacy
			</a>
			<a
				href="https://github.com/PXNX/station-sv"
				target="_blank"
				rel="noopener noreferrer"
				class="inline-flex min-h-6 items-center gap-1.5 transition-colors hover:text-white/80"
			>
				<FluentBranchFork24Regular class="size-3.5" />
				GitHub
			</a>
		</div>
	</div>
</footer>
