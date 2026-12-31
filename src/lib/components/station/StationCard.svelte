<!-- src/lib/components/station/StationCard.svelte -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import FluentChevronRight24Regular from '~icons/fluent/chevron-right-24-regular';
	import FluentHeart24Regular from '~icons/fluent/heart-24-regular';
	import FluentHeart24Filled from '~icons/fluent/heart-24-filled';
	import { getCategoryStyles } from '#lib/features/stations/categories';
	import { shouldAnimateStationNavigation } from '#lib/features/stations/navigation';
	import { AMENITIES } from '#lib/features/stations/amenities';
	import PreviewImage from '#lib/components/station/PreviewImage.svelte';
	import { favorites } from '#lib/features/favorites/state.svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import type { StationWithPhoto } from '#lib/types';

	interface Props {
		station: StationWithPhoto;
		eager?: boolean;
	}

	let { station, eager = false }: Props = $props();

	const loading = $derived(eager ? ('eager' as const) : ('lazy' as const));

	const category = $derived(getCategoryStyles(station.category));
	const isFavorite = $derived(favorites.has(station.eva));
	let opening = $state(false);

	async function openStation(event: MouseEvent) {
		if (!shouldAnimateStationNavigation(event)) return;
		event.preventDefault();
		if (opening) return;
		opening = true;
		await goto(`/station/${station.eva}`);
	}
</script>

<article
	class="sheen-card group relative flex items-center gap-3.5 overflow-hidden rounded-2xl border p-3.5 shadow-lg shadow-black/15 transition duration-[250ms] hover:-translate-y-0.5 hover:shadow-xl sm:gap-4 sm:p-4 {category.surface}"
	style="view-transition-name: station-{station.eva}"
>
	<span class="absolute inset-y-0 left-0 w-1 {category.accent}" aria-hidden="true"></span>

	<!-- Whole card opens the station; the favorite button sits above it. -->
	<a
		href={`/station/${station.eva}`}
		onclick={openStation}
		aria-busy={opening}
		aria-label="Open {station.name}"
		class="absolute inset-0 z-0"
	></a>

	<div class="pointer-events-none relative z-[1] flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
		<div class="shrink-0" style="view-transition-name: icon-{station.eva}">
			{#if station.photo}
				<!-- Streamed from the server: the card is already usable while this loads. -->
				{#await station.photo}
					<PreviewImage
						src={null}
						alt={station.name}
						class="size-16 rounded-xl sm:size-20"
						{loading}
					/>
				{:then url}
					<PreviewImage
						src={url}
						alt={station.name}
						class="size-16 rounded-xl sm:size-20"
						{loading}
					/>
				{:catch}
					<PreviewImage
						src={null}
						alt={station.name}
						class="size-16 rounded-xl sm:size-20"
						{loading}
					/>
				{/await}
			{:else}
				<PreviewImage
					src={station.photoUrl}
					alt={station.name}
					class="size-16 rounded-xl sm:size-20"
					{loading}
				/>
			{/if}
		</div>

		<div class="min-w-0 flex-1">
			<div class="flex items-center gap-2">
				<h2 class="truncate text-base font-bold text-white sm:text-lg">{station.name}</h2>
				<span class="badge shrink-0 border px-2 py-0.5 text-[10px] font-semibold {category.badge}">
					{category.label}
				</span>
			</div>
			<p class="mt-1 truncate text-xs text-white/55">
				<span class="font-mono">#{station.eva}</span>
				{#if station.city}<span> · {station.city}</span>{/if}
				<span> · {station.country.toUpperCase()}</span>
			</p>

			<div class="mt-2.5 flex flex-wrap gap-1.5">
				{#each AMENITIES as amenity (amenity.key)}
					{@const available = station[amenity.field] === true}
					<span
						class="badge badge-xs inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold {available
							? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'
							: 'border-white/8 bg-white/[0.035] text-white/50'}"
						title={available ? `${amenity.label}: available` : `${amenity.label}: not reported`}
					>
						<amenity.icon class="size-3" />
						<span class="hidden sm:inline">{amenity.badgeLabel}</span>
					</span>
				{/each}
			</div>
		</div>
	</div>

	<button
		type="button"
		onclick={() => favorites.toggle(station.eva)}
		aria-label={isFavorite
			? `Remove ${station.name} from favorites`
			: `Add ${station.name} to favorites`}
		title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
		class="btn btn-square btn-sm relative z-10 size-10 shrink-0 rounded-xl border transition-all duration-200 {isFavorite
			? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
			: 'border-white/10 bg-white/[0.04] text-white/60 hover:border-rose-400/40 hover:text-rose-300'}"
	>
		{#if isFavorite}
			<FluentHeart24Filled class="animate-heart-pop size-5" />
		{:else}
			<FluentHeart24Regular class="size-5" />
		{/if}
	</button>

	{#if opening}
		<span
			class="relative z-[1] grid size-5 shrink-0 place-items-center text-white"
			role="status"
			aria-label="Loading station"
		>
			<Spinner size="xs" />
		</span>
	{:else}
		<FluentChevronRight24Regular
			class="pointer-events-none relative z-[1] hidden size-5 shrink-0 text-white/25 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-white sm:block"
		/>
	{/if}
</article>
