<!-- src/routes/(admin)/insights/+page.svelte -->
<script lang="ts">
	import Badge from '#lib/components/ui/Badge.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import PageHeader from '#lib/components/ui/PageHeader.svelte';
	import FluentDataBar24Regular from '~icons/fluent/data-bar-vertical-24-regular';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const formatNumber = (value: number | null | undefined) =>
		value == null ? '–' : value.toLocaleString('en-US');
	const formatPercent = (part: number, total: number) =>
		total === 0 ? '0%' : `${Math.round((part / total) * 100)}%`;
	const formatDay = (value: string | null) => (value ? value.slice(0, 10) : '–');
	const latencyValue = (value: number | null, suffix: string) =>
		value == null ? '–' : `${value}${suffix}`;

	let coverageRows = $derived([
		{ label: 'Warm places to sleep', known: data.coverage.warm_sleep_known },
		{ label: 'Power outlets', known: data.coverage.outlets_known },
		{ label: 'Toilets', known: data.coverage.toilets_known },
		{ label: 'Toilets open at night', known: data.coverage.toilets_at_night_known },
		{ label: 'Open 24h', known: data.coverage.open_24h_known },
		{ label: 'Opening hours', known: data.coverage.opening_hours_known },
		{ label: 'WiFi', known: data.coverage.wifi_known },
		{ label: 'WiFi has a limit', known: data.coverage.wifi_limit_known },
		{ label: 'Additional info', known: data.coverage.additional_info_known }
	]);

	let operationRows = $derived([
		{ label: 'Has operations data', value: data.operations.with_operations },
		{ label: 'Has DS100', value: data.operations.with_ds100 },
		{ label: 'RIS active', value: data.operations.ris_active },
		{ label: 'IRIS active', value: data.operations.iris_active },
		{ label: 'RIS status unknown', value: data.operations.ris_unknown },
		{ label: 'No known transports', value: data.operations.no_transports }
	]);

	let ageRows = $derived([
		{ label: '< 1 day', value: data.ages.lt_1d },
		{ label: '1–3 days', value: data.ages.d1_3 },
		{ label: '3–7 days', value: data.ages.d3_7 },
		{ label: '7–30 days', value: data.ages.d7_30 },
		{ label: '> 30 days', value: data.ages.gt_30d }
	]);
</script>

<svelte:head>
	<title>Insights · Station Atlas</title>
	<meta
		name="description"
		content="Station data quality, the review queue and contributor insights."
	/>
</svelte:head>

<div class="animate-fade-up">
	<PageHeader
		title="Insights"
		description="What the station data knows, what the review queue needs, and who is contributing."
		icon={FluentDataBar24Regular}
	/>

	<section class="mb-6">
		<h2 class="mb-3 text-lg font-bold text-white">Data quality</h2>
		<div class="grid gap-4 lg:grid-cols-2">
			<Card title="Amenity coverage" class="lg:col-span-2">
				<p class="mb-4 text-sm text-white/55">
					How many of the {formatNumber(data.coverage.stations)} stations have each amenity known. A gap
					means nobody has said yes <em>or</em> no yet.
				</p>
				<ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
					{#each coverageRows as row (row.label)}
						<li>
							<div class="mb-1 flex items-baseline justify-between gap-2 text-sm">
								<span class="text-white/80">{row.label}</span>
								<span class="font-mono text-xs text-white/55"
									>{formatNumber(row.known)} · {formatPercent(
										row.known,
										data.coverage.stations
									)}</span
								>
							</div>
							<div class="h-2 overflow-hidden rounded-full bg-white/10">
								<div
									class="h-full rounded-full bg-signal-400"
									style="width: {formatPercent(row.known, data.coverage.stations)}"
								></div>
							</div>
						</li>
					{/each}
				</ul>
			</Card>

			<Card title="Dead ends">
				<dl class="grid gap-4 sm:grid-cols-2">
					<div>
						<dt class="eyebrow">No station id (no photos possible)</dt>
						<dd class="mt-1 text-2xl font-bold text-white">
							{formatNumber(data.gaps.missing_station_id)}
						</dd>
					</div>
					<div>
						<dt class="eyebrow">No amenity known at all</dt>
						<dd class="mt-1 text-2xl font-bold text-white">
							{formatNumber(data.gaps.no_amenities_at_all)}
						</dd>
					</div>
					<div>
						<dt class="eyebrow">No opening hours</dt>
						<dd class="mt-1 text-2xl font-bold text-white">
							{formatNumber(data.gaps.no_hours_at_all)}
						</dd>
					</div>
					<div>
						<dt class="eyebrow">No additional info</dt>
						<dd class="mt-1 text-2xl font-bold text-white">
							{formatNumber(data.gaps.no_additional_info)}
						</dd>
					</div>
				</dl>
			</Card>

			<Card title="Operations coverage">
				<dl class="grid gap-2 text-sm">
					{#each operationRows as row (row.label)}
						<div class="flex items-center justify-between gap-3">
							<dt class="text-white/65">{row.label}</dt>
							<dd class="font-mono text-white/90">{formatNumber(row.value)}</dd>
						</div>
					{/each}
					{#if data.operations.stale_90d > 0}
						<div class="mt-2 border-t border-white/8 pt-2">
							<Badge tone="warning"
								>{formatNumber(data.operations.stale_90d)} stations on data older than 90 days</Badge
							>
						</div>
					{/if}
				</dl>
			</Card>

			<Card title="Categories and cities">
				<div class="mb-4 flex flex-wrap gap-2">
					{#each data.categories as row (row.category)}
						<Badge tone="neutral">Cat {row.category}: {formatNumber(row.stations)}</Badge>
					{/each}
				</div>
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="text-left text-xs text-white/55">
								<th class="pb-2 font-medium">City</th>
								<th class="pb-2 text-right font-medium">Stations</th>
							</tr>
						</thead>
						<tbody>
							{#each data.cities as city (city.city)}
								<tr class="border-t border-white/8">
									<td class="py-1.5 text-white/80">{city.city}</td>
									<td class="py-1.5 text-right font-mono text-white/60"
										>{formatNumber(city.stations)}</td
									>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</Card>
		</div>
	</section>

	<section class="mb-6">
		<h2 class="mb-3 text-lg font-bold text-white">Community queue</h2>
		<div class="grid gap-4 lg:grid-cols-2">
			<Card title="Open edits by age">
				<div class="mb-4 flex items-baseline gap-2">
					<span class="text-3xl font-bold text-white">{formatNumber(data.ages.open)}</span>
					<span class="text-sm text-white/55">pending</span>
					{#if data.ages.oldest_age_days != null}
						<span
							class="ml-auto text-sm {data.ages.oldest_age_days > 7
								? 'text-amber-300'
								: 'text-white/55'}">oldest {formatNumber(data.ages.oldest_age_days)} days</span
						>
					{/if}
				</div>
				<ul class="grid gap-2 text-sm">
					{#each ageRows as row (row.label)}
						<li class="flex items-center gap-3">
							<span class="w-20 shrink-0 text-white/60">{row.label}</span>
							<div class="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
								<div
									class="h-full rounded-full bg-signal-400"
									style="width: {data.ages.open === 0
										? '0%'
										: `${Math.round((row.value / data.ages.open) * 100)}%`}"
								></div>
							</div>
							<span class="w-8 text-right font-mono text-xs text-white/55">{row.value}</span>
						</li>
					{/each}
				</ul>
				{#if data.ages.stations_with_multiple_pending > 0}
					<p class="mt-3 text-xs text-amber-300">
						{data.ages.stations_with_multiple_pending} stations have more than one pending edit – approving
						one may overwrite another.
					</p>
				{/if}
			</Card>

			<Card title="Review health">
				<dl class="mb-4 grid gap-3 text-center sm:grid-cols-3">
					<div>
						<dt class="eyebrow">Approval rate</dt>
						<dd class="mt-1 text-xl font-bold text-white">
							{latencyValue(data.latency.approval_rate_pct, '%')}
						</dd>
					</div>
					<div>
						<dt class="eyebrow">Median review</dt>
						<dd class="mt-1 text-xl font-bold text-white">
							{latencyValue(data.latency.median_review_hours, 'h')}
						</dd>
					</div>
					<div>
						<dt class="eyebrow">P90 review</dt>
						<dd class="mt-1 text-xl font-bold text-white">
							{latencyValue(data.latency.p90_review_hours, 'h')}
						</dd>
					</div>
				</dl>
				{#if data.throughput.length > 0}
					<div class="overflow-x-auto">
						<table class="w-full text-sm">
							<thead>
								<tr class="text-left text-xs text-white/55">
									<th class="pb-2 font-medium">Week</th>
									<th class="pb-2 text-right font-medium">Approved</th>
									<th class="pb-2 text-right font-medium">Rejected</th>
								</tr>
							</thead>
							<tbody>
								{#each data.throughput.slice(-8) as week (week.week)}
									<tr class="border-t border-white/8">
										<td class="py-1.5 text-white/80">{week.week}</td>
										<td class="py-1.5 text-right font-mono text-white/60">{week.approved}</td>
										<td class="py-1.5 text-right font-mono text-white/60">{week.rejected}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p class="text-sm text-white/55">No edits reviewed yet.</p>
				{/if}
			</Card>

			<Card title="Edits by status">
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="text-left text-xs text-white/55">
								<th class="pb-2 font-medium">Status</th>
								<th class="pb-2 text-right font-medium">Edits</th>
								<th class="pb-2 text-right font-medium">Oldest</th>
								<th class="pb-2 text-right font-medium">Newest</th>
							</tr>
						</thead>
						<tbody>
							{#each data.statuses as row (row.status)}
								<tr class="border-t border-white/8">
									<td class="py-1.5 text-white/80">{row.status}</td>
									<td class="py-1.5 text-right font-mono text-white/60"
										>{formatNumber(row.edits)}</td
									>
									<td class="py-1.5 text-right font-mono text-xs text-white/55"
										>{formatDay(row.oldest)}</td
									>
									<td class="py-1.5 text-right font-mono text-xs text-white/55"
										>{formatDay(row.newest)}</td
									>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</Card>

			<Card title="Top contributors">
				{#if data.contributors.length > 0}
					<div class="overflow-x-auto">
						<table class="w-full text-sm">
							<thead>
								<tr class="text-left text-xs text-white/55">
									<th class="pb-2 font-medium">Name</th>
									<th class="pb-2 text-right font-medium">Pending</th>
									<th class="pb-2 text-right font-medium">Approved</th>
									<th class="pb-2 text-right font-medium">Rejected</th>
									<th class="pb-2 text-right font-medium">Last</th>
								</tr>
							</thead>
							<tbody>
								{#each data.contributors as person (person.id)}
									<tr class="border-t border-white/8">
										<td class="py-1.5 text-white/80">{person.name ?? 'Unnamed'}</td>
										<td class="py-1.5 text-right font-mono text-white/60">{person.pending}</td>
										<td class="py-1.5 text-right font-mono text-white/60">{person.approved}</td>
										<td class="py-1.5 text-right font-mono text-white/60">{person.rejected}</td>
										<td class="py-1.5 text-right font-mono text-xs text-white/55"
											>{formatDay(person.last_submitted)}</td
										>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p class="text-sm text-white/55">No contributions yet.</p>
				{/if}
			</Card>
		</div>
	</section>

	<section>
		<h2 class="mb-3 text-lg font-bold text-white">People</h2>
		<div class="grid gap-4 lg:grid-cols-2">
			<Card title="Accounts">
				<dl class="grid gap-4 sm:grid-cols-2">
					<div>
						<dt class="eyebrow">Users</dt>
						<dd class="mt-1 text-2xl font-bold text-white">{formatNumber(data.people.users)}</dd>
					</div>
					<div>
						<dt class="eyebrow">Admins</dt>
						<dd class="mt-1 text-2xl font-bold text-white">{formatNumber(data.people.admins)}</dd>
					</div>
					<div>
						<dt class="eyebrow">Sessions signed in within 30 days</dt>
						<dd class="mt-1 text-2xl font-bold text-white">
							{formatNumber(data.people.unexpired_sessions)}
						</dd>
					</div>
					<div>
						<dt class="eyebrow">People with a session</dt>
						<dd class="mt-1 text-2xl font-bold text-white">
							{formatNumber(data.people.users_with_session)}
						</dd>
					</div>
				</dl>
			</Card>

			<Card title="New users per week">
				{#if data.growth.length > 0}
					<div class="overflow-x-auto">
						<table class="w-full text-sm">
							<thead>
								<tr class="text-left text-xs text-white/55">
									<th class="pb-2 font-medium">Week</th>
									<th class="pb-2 text-right font-medium">New users</th>
								</tr>
							</thead>
							<tbody>
								{#each data.growth.slice(-8) as week (week.week)}
									<tr class="border-t border-white/8">
										<td class="py-1.5 text-white/80">{week.week}</td>
										<td class="py-1.5 text-right font-mono text-white/60">{week.new_users}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p class="text-sm text-white/55">No users yet.</p>
				{/if}
			</Card>
		</div>
	</section>
</div>
