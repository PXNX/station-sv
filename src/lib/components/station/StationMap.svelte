<!-- src/lib/components/station/StationMap.svelte -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import FluentMap24Regular from '~icons/fluent/map-24-regular';
	import { getCategoryStyles } from '#lib/features/stations/categories';
	import { projectStations } from '#lib/features/stations/map';
	import type { StationResult } from '#lib/types';

	interface Props {
		stations: StationResult[];
	}

	let { stations }: Props = $props();

	const points = $derived(
		projectStations(stations).map((point) => ({
			...point,
			color: getCategoryStyles(point.station.category).color
		}))
	);

	let selected = $state<number | null>(null);
	const active = $derived(points.find((p) => p.station.eva === selected));
</script>

{#if points.length === 0}
	<div
		class="flex h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-ink-900/60 text-white/55"
	>
		<FluentMap24Regular class="size-10 opacity-60" />
		<p class="text-sm">No coordinates available for these stations.</p>
	</div>
{:else}
	<div
		class="overflow-hidden rounded-2xl border border-white/10 bg-ink-950/70 shadow-xl shadow-black/25"
	>
		<svg
			viewBox="0 0 100 100"
			preserveAspectRatio="xMidYMid meet"
			class="aspect-[2/1] max-h-[28rem] w-full"
			role="group"
			aria-label="Map of {points.length} stations"
		>
			{#each [20, 40, 60, 80] as line (line)}
				<line
					x1={line}
					y1="0"
					x2={line}
					y2="100"
					stroke="rgba(148,163,184,0.10)"
					stroke-width="0.3"
				/>
				<line
					x1="0"
					y1={line}
					x2="100"
					y2={line}
					stroke="rgba(148,163,184,0.10)"
					stroke-width="0.3"
				/>
			{/each}

			{#each points as point (point.station.eva)}
				<g
					role="button"
					tabindex="0"
					aria-label="Select {point.station.name}"
					class="group cursor-pointer focus:outline-none"
					onclick={() => (selected = selected === point.station.eva ? null : point.station.eva)}
					onkeydown={(event) => {
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault();
							selected = selected === point.station.eva ? null : point.station.eva;
						}
					}}
				>
					<circle
						cx={point.x}
						cy={point.y}
						r={selected === point.station.eva ? 3.2 : 1.8}
						fill={point.color}
						stroke="rgba(6,10,18,0.85)"
						stroke-width="0.5"
						class="transition-all duration-200 group-focus-visible:stroke-white group-focus-visible:stroke-2"
					/>
				</g>
			{/each}
		</svg>

		<div class="flex min-h-14 items-center justify-between gap-3 border-t border-white/8 px-4 py-3">
			{#if active}
				<div class="min-w-0">
					<p class="truncate text-sm font-semibold text-white">{active.station.name}</p>
					<p class="text-xs text-white/55">
						{getCategoryStyles(active.station.category).label} · {active.station.country}
					</p>
				</div>
				<button
					type="button"
					onclick={() => goto(`/station/${active.station.eva}`)}
					class="btn btn-primary btn-sm shrink-0 rounded-lg font-bold"
				>
					Open station
				</button>
			{:else}
				<p class="text-xs text-white/55">
					{points.length} stations plotted · select a dot for details
				</p>
			{/if}
		</div>
	</div>
{/if}
