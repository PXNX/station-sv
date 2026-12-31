<!-- src/routes/+page.svelte -->
<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { goto, invalidateAll } from '$app/navigation';
	import { navigating } from '$app/state';
	import { resolve } from '$app/paths';
	import FluentArrowRight24Regular from '~icons/fluent/arrow-right-24-regular';
	import FluentArrowSort24Regular from '~icons/fluent/arrow-sort-24-regular';
	import FluentSearch24Regular from '~icons/fluent/search-24-regular';
	import FluentFilter24Regular from '~icons/fluent/filter-24-regular';
	import FluentLocation24Regular from '~icons/fluent/location-24-regular';
	import FluentList24Regular from '~icons/fluent/list-24-regular';
	import FluentMap24Regular from '~icons/fluent/map-24-regular';
	import FluentCloudOffline24Regular from '~icons/fluent/cloud-offline-24-regular';
	import FluentCheckmarkCircle24Regular from '~icons/fluent/checkmark-circle-24-regular';
	import FluentEmojiFaceWithRaisedEyebrow from '~icons/fluent-emoji/face-with-raised-eyebrow';
	import FluentEmojiStation from '~icons/fluent-emoji/station';
	import type { PageData } from './$types';
	import type { StationResult, StationWithPhoto } from '#lib/types';
	import StationCard from '#lib/components/station/StationCard.svelte';
	import type StationMapType from '#lib/components/station/StationMap.svelte';
	import { AMENITIES } from '#lib/features/stations/amenities';
	import { getAllCachedStations, rememberStations } from '#lib/features/stations/station-cache';
	import { recentlyViewed } from '#lib/features/stations/recent.svelte';
	import { network } from '#lib/features/network/online.svelte';
	import { INPUT_CLASS } from '#lib/design/tokens';
	import Button from '#lib/components/ui/Button.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const amenityNotes: Record<string, string> = {
		open24h: 'A place to stay when everything else closes.',
		warmSleep: 'A warm waiting room or sheltered corner.',
		outlets: 'Power for a phone, laptop or power bank.',
		toilets: 'A usable toilet before the next leg.',
		toiletsAtNight: 'Toilets that stay open through the night.',
		wifi: 'A reported hotspot for getting online.'
	};

	const RECENT_KEY = 'station_recent_searches';
	const FILTER_KEY = 'station_search_filters';
	// Constructing a collator per comparison is expensive; one shared instance
	// keeps repeated sorting of the result list cheap.
	const nameCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

	function readJson<T>(key: string, fallback: T): T {
		if (!browser) return fallback;
		try {
			const raw = localStorage.getItem(key);
			return raw ? (JSON.parse(raw) as T) : fallback;
		} catch {
			return fallback;
		}
	}

	function writeJson(key: string, value: unknown) {
		if (!browser) return;
		try {
			localStorage.setItem(key, JSON.stringify(value));
		} catch (error) {
			console.error('Failed to persist search preferences:', error);
		}
	}

	// Seed from the URL only; localStorage is read after mount so the server and
	// client render the same markup.
	let query = $state(untrack(() => data.query ?? ''));
	let filters = $state<Record<string, boolean>>(
		Object.fromEntries(
			AMENITIES.map(({ key }) => [
				key,
				untrack(() => data.filters?.[key as keyof typeof data.filters]) ?? false
			])
		)
	);
	let sort = $state<'relevance' | 'name'>('relevance');
	let view = $state<'list' | 'map'>('list');
	let recent = $state<string[]>([]);
	let suggestions = $state<{ id?: string; name: string }[]>([]);
	let showSuggestions = $state(false);
	let activeSuggestion = $state(-1);
	let sortMenu = $state<HTMLDetailsElement>();
	// The map is heavy (SVG projection + all markers), so it loads on demand.
	let MapView = $state<typeof StationMapType | null>(null);

	async function showMap() {
		view = 'map';
		if (!MapView) {
			const module = await import('#lib/components/station/StationMap.svelte');
			MapView = module.default;
		}
	}

	function chooseSort(next: 'relevance' | 'name') {
		sort = next;
		if (sortMenu) sortMenu.open = false;
	}

	// Offline searches run against the locally cached stations instead of the server.
	let localQuery = $state<string | null>(null);

	let debounceTimer: ReturnType<typeof setTimeout> | undefined;
	let request: AbortController | undefined;

	const searching = $derived(navigating.to !== null);

	const effectiveQuery = $derived((localQuery ?? data.query ?? '').trim());
	const offlineMode = $derived(!network.online && localQuery !== null);

	// Keep the input in sync with the URL (back/forward), but not while typing:
	// only react when the URL query itself changes, not when the input does.
	let lastUrlQuery = untrack(() => data.query ?? '');
	$effect(() => {
		const urlQuery = data.query ?? '';
		if (urlQuery === lastUrlQuery) return;
		lastUrlQuery = urlQuery;
		if (urlQuery && urlQuery !== query && navigating.to === null) query = urlQuery;
	});

	// A streamed photo promise cannot be stored; the cache keeps the station itself.
	function withoutPendingPhoto({ photo, ...station }: StationWithPhoto): StationResult {
		void photo;
		return station;
	}

	// Persist filters only after onMount has restored the saved ones; writing
	// earlier would overwrite them with the URL/default values before the read.
	let filtersHydrated = $state(false);
	$effect(() => {
		const current = { ...filters };
		if (filtersHydrated) writeJson(FILTER_KEY, current);
	});
	$effect(() => network.start());
	$effect(() => recentlyViewed.load());
	$effect(() => rememberStations((data.stations ?? []).map(withoutPendingPhoto)));

	onMount(() => {
		// Restore saved filters only when the URL carried none: an explicit
		// link (?wifi=on) always wins over what was saved last time.
		const savedFilters = readJson<Record<string, boolean>>(FILTER_KEY, {});
		const fromUrl = AMENITIES.some(({ key }) => data.filters?.[key as keyof typeof data.filters]);
		if (!fromUrl) {
			for (const { key } of AMENITIES) filters[key] = Boolean(savedFilters[key]);
		}
		recent = readJson<string[]>(RECENT_KEY, []);
		filtersHydrated = true;
	});

	// Reconnecting: drop the local override so server results take over again.
	$effect(() => {
		if (network.online && localQuery !== null) localQuery = null;
	});

	const sourceStations = $derived(offlineMode ? getAllCachedStations() : (data.stations ?? []));
	const activeFilters = $derived(AMENITIES.filter(({ key }) => filters[key]));
	const activeFilterCount = $derived(activeFilters.length);

	const results = $derived.by(() => {
		let list: StationResult[] = sourceStations;
		const term = effectiveQuery.toLowerCase();

		if (offlineMode && term.length >= 2) {
			list = list.filter(
				(s) => s.name.toLowerCase().includes(term) || (s.city ?? '').toLowerCase().includes(term)
			);
		}
		if (activeFilters.length > 0) {
			list = list.filter((s) => activeFilters.every((a) => s[a.field] === true));
		}
		if (sort === 'name') {
			list = [...list].sort((a, b) => nameCollator.compare(a.name, b.name));
		}
		return list;
	});

	const hasSearched = $derived(effectiveQuery.length >= 2);
	const recentStations = $derived(recentlyViewed.stations);

	function remember(term: string) {
		recent = [term, ...recent.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(
			0,
			5
		);
		writeJson(RECENT_KEY, recent);
	}

	function urlFor(term: string) {
		const params = new URLSearchParams({ name: term });
		return `${resolve('/')}?${params.toString()}`;
	}

	async function runSearch(term: string) {
		const trimmed = term.trim();
		if (trimmed.length < 2) return;
		remember(trimmed);
		showSuggestions = false;
		suggestions = [];

		if (!network.online) {
			localQuery = trimmed;
			return;
		}

		const target = urlFor(trimmed);
		if (browser && target === location.pathname + location.search) {
			await invalidateAll();
			return;
		}
		await goto(target, { reset: false });
	}

	function onSubmit(event: SubmitEvent) {
		event.preventDefault();
		const trimmed = query.trim();
		if (trimmed.length < 2) return;
		runSearch(trimmed);
	}

	const suggestionCache = new Map<string, { id?: string; name: string }[]>();

	function onInput() {
		clearTimeout(debounceTimer);
		request?.abort();
		activeSuggestion = -1;
		const term = query.trim();
		if (term.length < 2) {
			suggestions = [];
			showSuggestions = false;
			return;
		}
		if (!network.online) {
			suggestions = [];
			return;
		}
		const cached = suggestionCache.get(term);
		if (cached) {
			suggestions = cached;
			showSuggestions = cached.length > 0;
			return;
		}
		debounceTimer = setTimeout(async () => {
			request = new AbortController();
			try {
				const response = await fetch(
					`https://bahn.expert/api/hafas/v1/locations?query=${encodeURIComponent(term)}`,
					{ signal: request.signal }
				);
				const payload = await response.json();
				const next = Array.isArray(payload) ? payload.slice(0, 6) : [];
				suggestionCache.set(term, next);
				// The cache lives for the whole session; keep the newest 50 terms.
				if (suggestionCache.size > 50) {
					suggestionCache.delete(suggestionCache.keys().next().value!);
				}
				// The input may have changed while the request was in flight.
				if (query.trim() !== term) return;
				suggestions = next;
				showSuggestions = next.length > 0;
			} catch (error) {
				if (error instanceof DOMException && error.name === 'AbortError') return;
				suggestions = [];
			}
		}, 250);
	}

	function onSearchKeydown(event: KeyboardEvent) {
		if (!showSuggestions || suggestions.length === 0) return;
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			activeSuggestion = (activeSuggestion + 1) % suggestions.length;
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			activeSuggestion = (activeSuggestion - 1 + suggestions.length) % suggestions.length;
		} else if (event.key === 'Enter' && activeSuggestion >= 0) {
			event.preventDefault();
			selectSuggestion(suggestions[activeSuggestion]);
		} else if (event.key === 'Escape') {
			showSuggestions = false;
			activeSuggestion = -1;
		}
	}

	// Close the suggestions only when focus actually leaves the search box.
	function onFocusOut(event: FocusEvent) {
		const next = event.relatedTarget as Node | null;
		if (next && event.currentTarget instanceof HTMLElement && event.currentTarget.contains(next)) {
			return;
		}
		showSuggestions = false;
	}

	function selectSuggestion(station: { name: string }) {
		query = station.name;
		activeSuggestion = -1;
		runSearch(station.name);
	}

	function clearFilters() {
		for (const amenity of AMENITIES) filters[amenity.key] = false;
	}

	onDestroy(() => {
		clearTimeout(debounceTimer);
		request?.abort();
		suggestionCache.clear();
	});
</script>

<svelte:head>
	<title>Explore · Station Atlas</title>
	<meta
		name="description"
		content="Find train stations with the amenities that matter to you — community-maintained, open data, across Europe."
	/>
</svelte:head>

<div class="animate-fade-up">
	<section
		class="bg-ink-900/65 relative overflow-hidden rounded-3xl border border-white/10 p-5 shadow-2xl shadow-black/25 sm:p-8 lg:p-10"
	>
		<div
			class="pointer-events-none absolute inset-0 bg-[radial-gradient(45rem_22rem_at_85%_-10%,rgba(251,191,36,0.16),transparent_65%),radial-gradient(32rem_22rem_at_0%_100%,rgba(45,212,191,0.10),transparent_65%)]"
			aria-hidden="true"
		></div>
		<div
			class="pointer-events-none absolute -top-24 right-10 size-72 rounded-full border border-white/6"
			aria-hidden="true"
		></div>
		<div
			class="pointer-events-none absolute -top-14 right-24 size-44 rounded-full border border-white/8"
			aria-hidden="true"
		></div>
		<div class="relative max-w-3xl">
			<p
				class="bg-signal-400/10 border-signal-400/25 text-signal-300 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold tracking-[0.16em] uppercase"
			>
				<FluentEmojiStation class="size-4" />
				Station finder
			</p>
			<h1 class="mt-4 text-2xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
				Find the right station for the moment.
			</h1>
			<p class="mt-2 max-w-2xl text-sm leading-relaxed text-white/60 sm:mt-3 sm:text-base">
				Search by station or city, then narrow down with the things that matter: somewhere warm to
				wait, a power socket, a toilet, or a Wi-Fi signal.
			</p>
			<ul class="mt-4 hidden flex-wrap gap-x-5 gap-y-2 text-xs text-white/55 sm:flex">
				<li class="inline-flex items-center gap-1.5">
					<FluentCheckmarkCircle24Regular class="text-rail-300 size-4" />
					Community maintained
				</li>
				<li class="inline-flex items-center gap-1.5">
					<FluentCheckmarkCircle24Regular class="text-rail-300 size-4" />
					Built on open data
				</li>
				<li class="inline-flex items-center gap-1.5">
					<FluentCheckmarkCircle24Regular class="text-rail-300 size-4" />
					Favorites work offline
				</li>
			</ul>
		</div>
	</section>

	<div
		class="mt-6 grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[21rem_minmax(0,1fr)]"
	>
		<aside class="min-w-0 space-y-4 lg:sticky lg:top-6">
			<form
				method="GET"
				action={resolve('/')}
				onsubmit={onSubmit}
				class="bg-ink-900/70 space-y-5 rounded-2xl border border-white/10 p-4 shadow-xl shadow-black/20 sm:p-5"
			>
				<div class="relative" onfocusout={onFocusOut}>
					<label
						for="station-name"
						class="mb-2 flex items-center gap-2 text-sm font-semibold text-white/85"
					>
						<FluentSearch24Regular class="text-signal-300 size-4" />
						Station or city
					</label>
					<div class="relative">
						<input
							id="station-name"
							type="text"
							name="name"
							placeholder="Search a station, city or region…"
							class="{INPUT_CLASS} py-3.5 pr-11 pl-4 text-base"
							bind:value={query}
							oninput={onInput}
							onkeydown={onSearchKeydown}
							onfocus={() => suggestions.length > 0 && (showSuggestions = true)}
							autocomplete="off"
							aria-label="Station or city"
							role="combobox"
							aria-expanded={showSuggestions && suggestions.length > 0}
							aria-controls={showSuggestions && suggestions.length > 0
								? 'station-suggestions'
								: undefined}
							aria-autocomplete="list"
							aria-activedescendant={activeSuggestion >= 0
								? `station-suggestion-${activeSuggestion}`
								: undefined}
						/>
						{#if searching}
							<Spinner size="sm" class="absolute top-1/2 right-4 -translate-y-1/2" />
						{/if}
					</div>

					{#if showSuggestions && suggestions.length > 0}
						<ul
							id="station-suggestions"
							class="menu animate-pop bg-ink-800/95 absolute z-50 mt-2 max-h-64 w-full flex-nowrap overflow-y-auto rounded-2xl border border-white/12 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl"
							role="listbox"
							aria-label="Station suggestions"
						>
							{#each suggestions as suggestion, index (suggestion.id || suggestion.name)}
								<li role="none">
									<button
										id="station-suggestion-{index}"
										type="button"
										role="option"
										aria-selected={index === activeSuggestion}
										class={index === activeSuggestion ? 'menu-active' : ''}
										onclick={() => selectSuggestion(suggestion)}
									>
										<FluentLocation24Regular class="text-signal-300 size-4 shrink-0" />
										<span class="min-w-0 grow truncate text-sm font-medium">
											{suggestion.name}
										</span>
									</button>
								</li>
							{/each}
						</ul>
					{/if}
				</div>

				<fieldset class="min-w-0">
					<legend class="mb-3 flex items-center gap-2 text-sm font-semibold text-white/85">
						<FluentFilter24Regular class="text-signal-300 size-4" />
						Must have
						{#if activeFilterCount > 0}
							<span
								class="bg-signal-400/15 text-signal-300 rounded-full px-2 py-0.5 text-[11px] font-bold"
							>
								{activeFilterCount}
							</span>
						{/if}
					</legend>
					<div class="grid grid-cols-2 gap-2">
						{#each AMENITIES as amenity (amenity.key)}
							<label
								class="group inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-medium transition-all duration-200 select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-signal-400 active:scale-[0.98] {filters[
									amenity.key
								]
									? 'border-signal-400/50 bg-signal-400/15 text-signal-200 shadow-sm'
									: 'border-white/10 bg-white/[0.035] text-white/65 hover:border-white/25 hover:text-white'}"
							>
								<input
									type="checkbox"
									name={amenity.key}
									value="true"
									class="sr-only"
									bind:checked={filters[amenity.key]}
								/>
								<span
									class="grid size-7 shrink-0 place-items-center rounded-lg transition-colors {filters[
										amenity.key
									]
										? 'bg-signal-400/15'
										: 'bg-white/[0.05]'}"
								>
									<amenity.icon class="size-4" />
								</span>
								<span class="min-w-0 leading-tight">{amenity.label}</span>
							</label>
						{/each}
					</div>
					{#if activeFilterCount > 0}
						<button
							type="button"
							onclick={clearFilters}
							class="mt-3 inline-flex min-h-8 items-center rounded-lg px-2 text-xs font-semibold text-white/60 transition-colors hover:bg-white/[0.05] hover:text-white"
						>
							Clear filters
						</button>
					{/if}
				</fieldset>

				<div class="space-y-3 border-t border-white/8 pt-4">
					<p class="text-xs leading-relaxed text-white/45">
						Type 2+ characters. Filters apply to the results.
					</p>
					<Button type="submit" loading={searching} disabled={query.trim().length < 2} block>
						Search stations
						<FluentArrowRight24Regular class="size-4" />
					</Button>
				</div>
			</form>

			{#if recent.length > 0}
				<section class="bg-ink-900/55 rounded-2xl border border-white/10 p-4">
					<h2 class="eyebrow mb-3">Recent searches</h2>
					<div class="flex flex-wrap gap-2">
						{#each recent as term (term)}
							<button
								type="button"
								onclick={() => runSearch(term)}
								class="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/65 transition-colors hover:border-white/20 hover:text-white"
							>
								<FluentSearch24Regular class="size-3.5" />
								{term}
							</button>
						{/each}
					</div>
				</section>
			{/if}
		</aside>

		<section class="min-w-0" aria-label={hasSearched ? 'Search results' : 'Explore Station Atlas'}>
			{#if !hasSearched}
				<div class="space-y-6">
					{#if recentStations.length > 0}
						<section>
							<div class="mb-3">
								<p class="eyebrow mb-1">Pick up where you left off</p>
								<h2 class="text-xl font-bold text-white">Recently viewed</h2>
							</div>
							<div class="stagger grid gap-3 2xl:grid-cols-2">
								{#each recentStations.slice(0, 4) as station (station.eva)}
									<StationCard {station} />
								{/each}
							</div>
						</section>
					{:else}
						<section class="bg-ink-900/55 rounded-2xl border border-white/10 p-6 sm:p-7">
							<p class="eyebrow mb-2">A quick start</p>
							<h2 class="text-2xl font-bold tracking-tight text-white">
								Three steps to a calmer journey
							</h2>
							<div class="mt-6 grid gap-4 sm:grid-cols-3">
								<div class="rounded-xl border border-white/8 bg-white/[0.03] p-4">
									<span class="text-signal-300/80 font-mono text-xs font-bold">01</span>
									<h3 class="mt-2 text-sm font-bold text-white">Search a place</h3>
									<p class="mt-1 text-xs leading-relaxed text-white/50">
										Type a station, city or region in the search box.
									</p>
								</div>
								<div class="rounded-xl border border-white/8 bg-white/[0.03] p-4">
									<span class="text-signal-300/80 font-mono text-xs font-bold">02</span>
									<h3 class="mt-2 text-sm font-bold text-white">Filter the essentials</h3>
									<p class="mt-1 text-xs leading-relaxed text-white/50">
										Pick must-haves like warm sleep, outlets, toilets or Wi-Fi.
									</p>
								</div>
								<div class="rounded-xl border border-white/8 bg-white/[0.03] p-4">
									<span class="text-signal-300/80 font-mono text-xs font-bold">03</span>
									<h3 class="mt-2 text-sm font-bold text-white">Save the useful ones</h3>
									<p class="mt-1 text-xs leading-relaxed text-white/50">
										Tap the heart to keep stations in your offline shortlist.
									</p>
								</div>
							</div>
						</section>
					{/if}

					<section>
						<div class="mb-3">
							<p class="eyebrow mb-1">What you can filter for</p>
							<h2 class="text-xl font-bold text-white">Small things that change a trip</h2>
						</div>
						<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
							{#each AMENITIES as amenity (amenity.key)}
								<div class="bg-ink-900/50 rounded-2xl border border-white/10 p-4">
									<div class="flex items-center gap-3">
										<span
											class="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.05]"
										>
											<amenity.icon class="size-5" />
										</span>
										<h3 class="text-sm font-bold text-white">{amenity.label}</h3>
									</div>
									<p class="mt-2 text-xs leading-relaxed text-white/50">
										{amenityNotes[amenity.key]}
									</p>
								</div>
							{/each}
						</div>
					</section>
				</div>
			{:else if results.length > 0}
				<div
					class="bg-ink-900/60 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 px-4 py-3"
				>
					<p class="text-sm text-white/60">
						<span class="text-lg font-bold text-white">{results.length}</span>
						{results.length === 1 ? 'station' : 'stations'} for
						<span class="font-semibold text-white">“{effectiveQuery}”</span>
						{#if offlineMode}<span class="text-signal-300">· offline results</span>{/if}
					</p>

					<div class="flex items-center gap-2">
						<div class="join">
							<button
								type="button"
								onclick={() => (view = 'list')}
								aria-label="List view"
								aria-pressed={view === 'list'}
								class="btn btn-sm join-item {view === 'list' ? 'btn-active' : 'btn-ghost'}"
							>
								<FluentList24Regular class="size-4" />
							</button>
							<button
								type="button"
								onclick={showMap}
								aria-label="Map view"
								aria-pressed={view === 'map'}
								class="btn btn-sm join-item {view === 'map' ? 'btn-active' : 'btn-ghost'}"
							>
								<FluentMap24Regular class="size-4" />
							</button>
						</div>

						<details bind:this={sortMenu} class="dropdown dropdown-end">
							<summary class="btn btn-ghost btn-sm gap-2" aria-label="Sort results">
								<FluentArrowSort24Regular class="size-4" />
								<span class="hidden sm:inline"
									>{sort === 'relevance' ? 'Best match' : 'Name A–Z'}</span
								>
							</summary>
							<ul
								class="menu dropdown-content bg-ink-800 rounded-box z-50 mt-1 w-44 border border-white/10 p-1.5 shadow-xl"
							>
								<li>
									<button
										type="button"
										class:menu-active={sort === 'relevance'}
										onclick={() => chooseSort('relevance')}
									>
										Best match
									</button>
								</li>
								<li>
									<button
										type="button"
										class:menu-active={sort === 'name'}
										onclick={() => chooseSort('name')}
									>
										Name A–Z
									</button>
								</li>
							</ul>
						</details>
					</div>
				</div>

				{#if view === 'list'}
					<div class="stagger grid gap-3 2xl:grid-cols-2">
						{#each results as station, index (station.eva)}
							<StationCard {station} eager={index === 0} />
						{/each}
					</div>
				{:else}
					<div class="animate-fade-up">
						{#if MapView}
							<MapView stations={results} />
						{:else}
							<div
								class="bg-ink-900/60 flex h-80 items-center justify-center rounded-2xl border border-white/10"
							>
								<Spinner />
							</div>
						{/if}
					</div>
				{/if}
			{:else if data.searchFailed}
				<EmptyState
					icon={FluentCloudOffline24Regular}
					title="Search is unavailable"
					description="The station database could not be reached. Try again in a moment."
				>
					<Button onclick={() => invalidateAll()}>Try again</Button>
				</EmptyState>
			{:else}
				<EmptyState
					icon={offlineMode ? FluentCloudOffline24Regular : FluentEmojiFaceWithRaisedEyebrow}
					title={offlineMode ? 'Nothing cached for that' : 'No stations found'}
					description={offlineMode
						? 'Offline search only covers stations you have already opened.'
						: activeFilterCount > 0
							? 'Try removing a filter.'
							: 'Try another spelling or a nearby city.'}
				>
					{#if activeFilterCount > 0}
						<Button variant="secondary" onclick={clearFilters}>Clear filters</Button>
					{/if}
				</EmptyState>
			{/if}
		</section>
	</div>
</div>
