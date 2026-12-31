<!-- src/routes/station/[eva]/+page.svelte -->
<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { resolve } from '$app/paths';
	import DetailImage from '#lib/components/station/DetailImage.svelte';
	import StationAmenities from '#lib/components/station/StationAmenities.svelte';
	import BackButton from '#lib/components/shell/BackButton.svelte';
	import FluentEdit24Regular from '~icons/fluent/edit-24-regular';
	import FluentShare24Regular from '~icons/fluent/share-24-regular';
	import FluentHeart24Regular from '~icons/fluent/heart-24-regular';
	import FluentHeart24Filled from '~icons/fluent/heart-24-filled';
	import FluentChevronRight24Regular from '~icons/fluent/chevron-right-24-regular';
	import FluentChevronLeft24Regular from '~icons/fluent/chevron-left-24-regular';
	import FluentCamera24Regular from '~icons/fluent/camera-24-regular';
	import FluentDriveTrain24Regular from '~icons/fluent/drive-train-24-regular';
	import FluentLocation24Regular from '~icons/fluent/location-24-regular';
	import FluentMap24Regular from '~icons/fluent/map-24-regular';
	import FluentInfo24Regular from '~icons/fluent/info-24-regular';
	import Alert from '#lib/components/ui/Alert.svelte';
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import { favorites } from '#lib/features/favorites/state.svelte';
	import { getCategoryStyles } from '#lib/features/stations/categories';
	import { getTransportStyle } from '#lib/features/stations/transports';
	import { photoUrl } from '#lib/features/stations/normalize';
	import { formatDate } from '#lib/utils/format';
	import { rememberStations } from '#lib/features/stations/station-cache';
	import { recentlyViewed } from '#lib/features/stations/recent.svelte';
	import type { StationPhoto, StationResult } from '#lib/types';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	const station = $derived(data.station);
	const pdfUrl = $derived(data.pdfUrl);
	const operations = $derived(data.operations);

	// The photo lookup is streamed, not awaited by the load: the page shows
	// immediately and the photo box fills in when the promise settles.
	let photos = $state<StationPhoto[]>([]);
	let photoBaseUrl = $state('https://api.railway-stations.org/photos/');
	let photosPending = $state(true);

	$effect(() => {
		let cancelled = false;
		photosPending = true;
		data.photoData.then((photoData) => {
			if (cancelled) return;
			photos = photoData?.photos ?? [];
			if (photoData?.photoBaseUrl) photoBaseUrl = photoData.photoBaseUrl;
			photosPending = false;
		});
		return () => {
			cancelled = true;
		};
	});

	let selectedPhotoIndex = $state(0);
	let toast = $state('');
	let toastTimer: ReturnType<typeof setTimeout> | undefined;

	const isFavorite = $derived(favorites.has(station.eva));
	const category = $derived(getCategoryStyles(station.category));
	const currentPhotoUrl = $derived(photoUrl(photoBaseUrl, photos?.[selectedPhotoIndex]?.path));
	const photoDate = $derived(photos?.[selectedPhotoIndex]?.createdAt);
	const uploadUrl = $derived(
		station.station_id_ger
			? `https://map.railway-stations.org/upload.php?countryCode=${station.country.toLowerCase()}&stationId=${station.station_id_ger}`
			: null
	);
	const transports = $derived(operations?.availableTransports ?? []);
	const unknownFields = $derived(
		[
			station.has_warm_sleep,
			station.has_outlets,
			station.has_toilets,
			station.toilets_open_at_night,
			station.is_open_24h,
			station.has_wifi
		].filter((value) => value === null || value === undefined).length
	);

	function transportName(value: string) {
		const style = getTransportStyle(value);
		return style.short && style.short !== style.label
			? `${style.label} · ${style.short}`
			: style.label;
	}

	$effect(() => {
		favorites.load();
		recentlyViewed.load();
	});

	// SvelteKit reuses this component between stations, so a photo index from
	// the previous station could point past the new station's photos.
	$effect(() => {
		station.eva;
		selectedPhotoIndex = 0;
	});

	$effect(() => {
		const summary: StationResult = {
			...station,
			city: station.city ?? null,
			category: station.category as StationResult['category'],
			photoUrl: photoUrl(photoBaseUrl, photos?.[0]?.path)
		};
		// These helpers read and write module state; keep them out of the
		// reactive graph so the effect cannot re-trigger itself.
		untrack(() => {
			rememberStations([summary]);
			recentlyViewed.visit(summary);
		});
	});

	function notify(message: string) {
		toast = message;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (toast = ''), 2400);
	}

	async function shareStation() {
		if (!browser) return;
		try {
			if (navigator.share) {
				await navigator.share({
					title: `${station.name} · Station Atlas`,
					url: window.location.href
				});
			} else {
				await navigator.clipboard.writeText(window.location.href);
				notify('Link copied');
			}
		} catch (error) {
			if (error instanceof Error && error.name !== 'AbortError') notify('Could not share');
		}
	}

	function nextPhoto() {
		if (photos?.length) selectedPhotoIndex = (selectedPhotoIndex + 1) % photos.length;
	}

	function prevPhoto() {
		if (photos?.length)
			selectedPhotoIndex = (selectedPhotoIndex - 1 + photos.length) % photos.length;
	}

	onDestroy(() => clearTimeout(toastTimer));
</script>

<svelte:head>
	<title>{station.name} · Station Atlas</title>
	<meta
		name="description"
		content="Amenities, train types and practical information for {station.name}."
	/>
</svelte:head>

<div class="animate-fade-up">
	<div class="mb-5 flex items-center justify-between gap-3">
		<BackButton href={resolve('/')} label="All stations" />
		<div class="flex gap-2">
			<IconButton icon={FluentShare24Regular} label="Share station" onclick={shareStation} />
			<IconButton
				icon={isFavorite ? FluentHeart24Filled : FluentHeart24Regular}
				label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
				active={isFavorite}
				onclick={() => favorites.toggle(station.eva)}
			/>
			{#if data.user}
				<IconButton
					icon={FluentEdit24Regular}
					label="Edit station details"
					href={resolve('/(authorized)/station/[eva]/edit', { eva: String(station.eva) })}
				/>
			{/if}
		</div>
	</div>

	<section
		class="bg-ink-900/65 relative overflow-hidden rounded-3xl border border-white/10 p-5 shadow-2xl shadow-black/25 sm:p-6 lg:p-8"
	>
		<div
			class="pointer-events-none absolute inset-0 bg-[radial-gradient(36rem_20rem_at_100%_0%,rgba(45,212,191,0.10),transparent_65%)]"
			aria-hidden="true"
		></div>
		<div
			class="relative grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start"
		>
			<div class="min-w-0" style="view-transition-name: station-{station.eva}">
				<div class="flex flex-wrap items-center gap-3">
					<Badge class="animate-pop {category.badge}">{category.label}</Badge>
					{#if operations?.ds100}
						<span class="font-mono text-xs text-white/55">DS100 {operations.ds100}</span>
					{/if}
				</div>
				<h1
					class="mt-4 text-3xl font-bold tracking-tight break-words text-white sm:text-4xl lg:text-5xl"
				>
					{station.name}
				</h1>
				<p class="mt-3 text-base text-white/55">
					{#if station.city}{station.city},
					{/if}{station.country.toUpperCase()} · EVA {station.eva}
				</p>
				<p class="mt-1 text-sm text-white/45">{category.description}</p>

				{#if unknownFields > 0}
					<Alert tone="info" class="mt-5">
						<strong
							>{unknownFields} amenity {unknownFields === 1 ? 'detail is' : 'details are'} unknown.</strong
						>
						Help fill them in if you know.
					</Alert>
				{/if}

				<div class="mt-6 flex flex-wrap gap-2">
					{#if data.user}
						<Button
							variant="secondary"
							size="sm"
							href={resolve('/(authorized)/station/[eva]/edit', { eva: String(station.eva) })}
						>
							<FluentEdit24Regular class="size-4" />
							Suggest an edit
						</Button>
					{/if}
					{#if transports.length > 0}
						<span
							class="inline-flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-xs text-white/55"
						>
							<FluentDriveTrain24Regular class="size-4 text-white/45" />
							{transports.length} transport {transports.length === 1 ? 'type' : 'types'} listed
						</span>
					{/if}
				</div>
			</div>

			<!-- Photo -->
			<div
				class="bg-ink-950/60 relative overflow-hidden rounded-2xl border border-white/10 shadow-xl shadow-black/25"
			>
				{#if photosPending}
					<div class="h-64 w-full animate-pulse bg-white/5 sm:h-72 lg:h-80"></div>
				{:else if currentPhotoUrl}
					<DetailImage
						src={currentPhotoUrl}
						alt="Station photo by {photos[selectedPhotoIndex].photographer}"
						loading="eager"
						fetchpriority="high"
						class="h-64 w-full object-cover sm:h-72 lg:h-80"
					/>

					{#if photos.length > 1}
						<IconButton
							icon={FluentChevronLeft24Regular}
							label="Previous photo"
							class="absolute top-1/2 left-3 -translate-y-1/2 border-0 bg-black/50! hover:bg-black/70!"
							onclick={prevPhoto}
						/>
						<IconButton
							icon={FluentChevronRight24Regular}
							label="Next photo"
							class="absolute top-1/2 right-3 -translate-y-1/2 border-0 bg-black/50! hover:bg-black/70!"
							onclick={nextPhoto}
						/>
						<span class="badge absolute top-3 right-3 border-0 bg-black/60 text-xs text-white">
							{selectedPhotoIndex + 1} / {photos.length}
						</span>
					{/if}

					<div
						class="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-linear-to-t from-black/90 via-black/45 to-transparent p-4 pt-10"
					>
						<a
							href="https://map.railway-stations.org/station.php?countryCode={station.country.toLowerCase()}&stationId={station.station_id_ger}"
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex items-center gap-2 text-sm text-white/90 transition-colors hover:text-white"
						>
							<FluentCamera24Regular class="size-4" />
							<span class="underline decoration-white/40 underline-offset-2">
								Photo by {photos[selectedPhotoIndex].photographer}
							</span>
						</a>
						{#if photoDate}
							<span class="text-xs text-white/50">{formatDate(photoDate)}</span>
						{/if}
					</div>
				{:else}
					<div
						class="flex h-64 flex-col items-center justify-center gap-2 text-center sm:h-72 lg:h-80"
					>
						<FluentCamera24Regular class="size-10 text-white/30" />
						<p class="text-sm text-white/50">No photo for this station yet.</p>
						{#if uploadUrl}
							<a
								href={uploadUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="text-signal-300 decoration-signal-300/40 hover:text-signal-200 text-sm font-semibold underline underline-offset-2"
							>
								Add one
							</a>
						{/if}
					</div>
				{/if}
			</div>
		</div>
	</section>

	<section class="mt-8">
		<div class="mb-4 flex flex-wrap items-end justify-between gap-3">
			<div>
				<p class="eyebrow mb-1">Facilities & status</p>
				<h2 class="text-xl font-bold text-white">At a glance</h2>
			</div>
			<p class="max-w-sm text-xs leading-relaxed text-white/45 sm:text-right">
				Community reports and open data. Unknown stays unknown until someone confirms it.
			</p>
		</div>
		<StationAmenities {station} />
	</section>

	<div class="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:items-start">
		<div class="min-w-0 space-y-4">
			<Card title="Trains & services" icon={FluentDriveTrain24Regular}>
				{#if transports.length > 0}
					<div class="flex flex-wrap gap-2">
						{#each transports as transport (transport)}
							{@const style = getTransportStyle(transport)}
							<Badge tone={style.tone}>{transportName(transport)}</Badge>
						{/each}
					</div>
				{:else}
					<p class="text-sm text-white/55">No service data available.</p>
				{/if}

				{#if operations}
					<div class="mt-4 flex flex-wrap gap-2 border-t border-white/8 pt-4">
						<Badge tone={operations.isActiveRis ? 'success' : 'neutral'}>
							RIS {operations.isActiveRis ? 'active' : 'inactive'}
						</Badge>
						<Badge tone={operations.isActiveIris ? 'success' : 'neutral'}>
							IRIS {operations.isActiveIris ? 'active' : 'inactive'}
						</Badge>
					</div>
					<p class="mt-2 text-xs text-white/55">Operational data from {operations.sourceName}.</p>
				{/if}
			</Card>

			{#if station.additional_info}
				<Card title="Good to know" icon={FluentInfo24Regular}>
					<p class="text-sm leading-relaxed whitespace-pre-wrap text-white/65">
						{station.additional_info}
					</p>
				</Card>
			{/if}

			<Card title="Find it on a map" icon={FluentLocation24Regular}>
				<div class="flex flex-wrap gap-2">
					{#if pdfUrl}
						<Button variant="secondary" href={pdfUrl} external>
							<FluentMap24Regular class="size-4" />
							Platform plan
						</Button>
					{/if}
					{#if station.latitude != null && station.longitude != null}
						<Button
							variant="secondary"
							href="https://www.google.com/maps/search/?api=1&query={station.latitude},{station.longitude}"
							external
						>
							<FluentLocation24Regular class="size-4" />
							Google Maps
						</Button>
						<Button
							variant="secondary"
							href="https://www.openstreetmap.org/?mlat={station.latitude}&mlon={station.longitude}&zoom=17"
							external
						>
							<FluentMap24Regular class="size-4" />
							OpenStreetMap
						</Button>
					{/if}
				</div>
			</Card>
		</div>

		<aside class="space-y-4 lg:sticky lg:top-6">
			<Card title="Station identifiers" icon={FluentInfo24Regular}>
				<dl class="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-1">
					<div>
						<dt class="eyebrow">EVA number</dt>
						<dd class="mt-1 font-mono text-white/90">{station.eva}</dd>
					</div>
					{#if station.station_id_ger}
						<div>
							<dt class="eyebrow">Station ID</dt>
							<dd class="mt-1 font-mono text-white/90">{station.station_id_ger}</dd>
						</div>
					{/if}
					{#if operations?.ds100}
						<div>
							<dt class="eyebrow">DS100</dt>
							<dd class="mt-1 font-mono text-white/90">{operations.ds100}</dd>
						</div>
					{/if}
					{#if operations?.metaEvas?.length}
						<div class="min-w-0">
							<dt class="eyebrow">Related EVAs</dt>
							<dd class="mt-1 font-mono break-words text-white/90">
								{operations.metaEvas.join(' · ')}
							</dd>
						</div>
					{/if}
				</dl>
			</Card>

			<div class="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
				<p class="eyebrow mb-2">Know this station?</p>
				<p class="text-sm leading-relaxed text-white/55">
					Missing a socket, a warm corner or a late-night toilet? Add what you know and help the
					next traveller.
				</p>
				{#if data.user}
					<Button
						variant="secondary"
						size="sm"
						href={resolve('/(authorized)/station/[eva]/edit', { eva: String(station.eva) })}
						class="mt-4"
					>
						<FluentEdit24Regular class="size-4" />
						Suggest an edit
					</Button>
				{:else}
					<Button variant="secondary" size="sm" href={resolve('/auth/login')} class="mt-4">
						Sign in to contribute
					</Button>
				{/if}
			</div>
		</aside>
	</div>
</div>

{#if toast}
	<div
		class="animate-pop bg-ink-800/95 fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-white shadow-2xl backdrop-blur-xl lg:bottom-6"
		role="status"
	>
		{toast}
	</div>
{/if}
