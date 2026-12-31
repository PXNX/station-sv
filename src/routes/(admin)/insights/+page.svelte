<!-- src/routes/(admin)/insights/+page.svelte -->
<script lang="ts">
	import Badge from '#lib/components/ui/Badge.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import PageHeader from '#lib/components/ui/PageHeader.svelte';
	import { cx, SURFACE_PANEL, type IconComponent } from '#lib/design/tokens';
	import FluentBuilding24Regular from '~icons/fluent/building-24-regular';
	import FluentCheckmarkCircle24Regular from '~icons/fluent/checkmark-circle-24-regular';
	import FluentClock24Regular from '~icons/fluent/clock-24-regular';
	import FluentDataBar24Regular from '~icons/fluent/data-bar-vertical-24-regular';
	import FluentDocumentBulletList24Regular from '~icons/fluent/document-bullet-list-24-regular';
	import FluentDocumentEdit24Regular from '~icons/fluent/document-edit-24-regular';
	import FluentLocation24Regular from '~icons/fluent/location-24-regular';
	import FluentPeopleTeam24Regular from '~icons/fluent/people-team-24-regular';
	import FluentPerson24Regular from '~icons/fluent/person-24-regular';
	import FluentWarning24Regular from '~icons/fluent/warning-24-regular';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	const formatNumber = (value: number | null | undefined) =>
		value == null ? '–' : value.toLocaleString('en-US');
	const formatPercent = (part: number, total: number) =>
		total === 0 ? '0%' : `${Math.round((part / total) * 100)}%`;
	const sharePercent = (part: number, total: number) =>
		total === 0 ? 0 : Math.round((part / total) * 100);
	const formatDay = (value: string | null) => (value ? value.slice(0, 10) : '–');
	const latencyValue = (value: number | null, suffix: string) =>
		value == null ? '–' : `${value}${suffix}`;

	const sections = [
		{ id: 'data-quality', label: 'Data quality' },
		{ id: 'review-queue', label: 'Review queue' },
		{ id: 'people', label: 'People' }
	] as const;

	interface Kpi {
		label: string;
		value: string;
		detail: string;
		icon: IconComponent;
		iconClass: string;
	}

	let kpis = $derived<Kpi[]>([
		{
			label: 'Stations',
			value: formatNumber(data.coverage.stations),
			detail: 'in the atlas',
			icon: FluentBuilding24Regular,
			iconClass: 'text-teal-300'
		},
		{
			label: 'Open pending edits',
			value: formatNumber(data.ages.open),
			detail:
				data.ages.oldest_age_days != null
					? `oldest ${formatNumber(data.ages.oldest_age_days)} ${data.ages.oldest_age_days === 1 ? 'day' : 'days'}`
					: 'queue is clear',
			icon: FluentDocumentEdit24Regular,
			iconClass: data.ages.open > 0 ? 'text-amber-300' : 'text-white/55'
		},
		{
			label: 'No amenity known',
			value: formatNumber(data.gaps.no_amenities_at_all),
			detail: `${formatPercent(data.gaps.no_amenities_at_all, data.coverage.stations)} of stations`,
			icon: FluentWarning24Regular,
			iconClass: data.gaps.no_amenities_at_all > 0 ? 'text-rose-300' : 'text-emerald-300'
		},
		{
			label: 'Opening hours known',
			value: formatNumber(data.coverage.opening_hours_known),
			detail: `${formatPercent(data.coverage.opening_hours_known, data.coverage.stations)} known · ${formatNumber(data.gaps.no_hours_at_all)} with none`,
			icon: FluentClock24Regular,
			iconClass: 'text-signal-300'
		},
		{
			label: 'Approval rate',
			value: latencyValue(data.latency.approval_rate_pct, '%'),
			detail: `${formatNumber(data.latency.reviewed)} edits reviewed`,
			icon: FluentCheckmarkCircle24Regular,
			iconClass: 'text-emerald-300'
		}
	]);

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

	let gapRows = $derived([
		{ label: 'No station id (no photos possible)', value: data.gaps.missing_station_id },
		{ label: 'No amenity known at all', value: data.gaps.no_amenities_at_all },
		{ label: 'No opening hours', value: data.gaps.no_hours_at_all },
		{ label: 'No additional info', value: data.gaps.no_additional_info }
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
		eyebrow="Admin overview"
		description="What the station data knows, what the review queue needs, and who is contributing."
		icon={FluentDataBar24Regular}
	/>

	<section aria-label="Key metrics" class="mb-6">
		<div class="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
			{#each kpis as kpi (kpi.label)}
				<div class={cx(SURFACE_PANEL, 'min-w-0 p-4 sm:p-5')}>
					<div class="flex items-start justify-between gap-3">
						<p class="eyebrow min-w-0 leading-snug">{kpi.label}</p>
						<span
							class={cx(
								'grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.05]',
								kpi.iconClass
							)}
						>
							<kpi.icon class="size-4.5" />
						</span>
					</div>
					<p class="mt-3 text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl">
						{kpi.value}
					</p>
					<p class="mt-1 text-xs leading-relaxed text-white/55">{kpi.detail}</p>
				</div>
			{/each}
		</div>
	</section>

	<nav
		aria-label="On this page"
		class="bg-ink-900/85 mb-10 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 p-1.5 shadow-lg shadow-black/20 backdrop-blur-xl lg:sticky lg:top-4 lg:z-30"
	>
		<span class="eyebrow hidden px-2.5 xl:inline">Jump to</span>
		{#each sections as section, index (section.id)}
			<a
				href="#{section.id}"
				class="inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-medium text-white/65 transition-colors hover:bg-white/[0.07] hover:text-white"
			>
				<span class="text-signal-300/80 font-mono text-[11px]">0{index + 1}</span>
				{section.label}
			</a>
		{/each}
	</nav>

	<section id="data-quality" aria-labelledby="data-quality-heading" class="mb-12">
		<div class="mb-4">
			<p class="eyebrow mb-1.5">Section 01</p>
			<h2 id="data-quality-heading" class="text-2xl font-bold tracking-tight text-white">
				Data quality
			</h2>
			<p class="mt-1 max-w-2xl text-sm leading-relaxed text-white/55">
				How much the station records know about amenities and operations, and where the dead ends
				are.
			</p>
		</div>
		<div class="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
			<Card title="Amenity coverage" icon={FluentDataBar24Regular} class="lg:col-span-2">
				<p class="mb-5 text-sm leading-relaxed text-white/55">
					How many of the {formatNumber(data.coverage.stations)} stations have each amenity known. A gap
					means nobody has said yes <em>or</em> no yet.
				</p>
				<ul class="grid gap-x-6 gap-y-4 sm:grid-cols-2">
					{#each coverageRows as row (row.label)}
						{@const percent = formatPercent(row.known, data.coverage.stations)}
						<li class="min-w-0">
							<div
								class="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm"
							>
								<span class="min-w-0 font-medium text-white/85">{row.label}</span>
								<span class="shrink-0 font-mono text-xs text-white/50 tabular-nums">
									<span class="font-semibold text-white/85">{formatNumber(row.known)}</span>
									<span class="text-white/35"> / {formatNumber(data.coverage.stations)}</span>
									<span class="text-signal-300 ml-1.5">{percent}</span>
								</span>
							</div>
							<div
								class="h-2 overflow-hidden rounded-full bg-white/10"
								role="progressbar"
								aria-label="{row.label} coverage"
								aria-valuemin="0"
								aria-valuemax="100"
								aria-valuenow={sharePercent(row.known, data.coverage.stations)}
								aria-valuetext="{percent} known"
							>
								<div
									class="from-signal-500 to-signal-300 h-full rounded-full bg-gradient-to-r"
									style="width: {percent}"
								></div>
							</div>
						</li>
					{/each}
				</ul>
			</Card>

			<Card title="Dead ends" icon={FluentWarning24Regular}>
				<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
					{#each gapRows as row (row.label)}
						<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] p-3.5">
							<dt class="eyebrow leading-snug">{row.label}</dt>
							<dd class="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
								<span class="text-2xl font-bold tracking-tight text-white tabular-nums">
									{formatNumber(row.value)}
								</span>
								<span class="text-[11px] text-white/45">
									{formatPercent(row.value, data.coverage.stations)} of stations
								</span>
							</dd>
						</div>
					{/each}
				</dl>
			</Card>

			<Card title="Operations coverage" icon={FluentBuilding24Regular}>
				<dl class="divide-y divide-white/8 text-sm">
					{#each operationRows as row (row.label)}
						<div
							class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 first:pt-0 last:pb-0"
						>
							<dt class="min-w-0 text-white/65">{row.label}</dt>
							<dd class="flex shrink-0 items-baseline gap-2 font-mono text-white/90 tabular-nums">
								{formatNumber(row.value)}
								<span class="text-[11px] text-white/40">
									{formatPercent(row.value, data.operations.stations)}
								</span>
							</dd>
						</div>
					{/each}
				</dl>
				{#if data.operations.stale_90d > 0}
					<div class="mt-4 border-t border-white/8 pt-3">
						<Badge tone="warning" class="max-w-full text-left whitespace-normal">
							{formatNumber(data.operations.stale_90d)} stations on data older than 90 days
						</Badge>
					</div>
				{/if}
			</Card>

			<Card title="Categories and cities" icon={FluentLocation24Regular} class="lg:col-span-2">
				<div class="grid gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] xl:gap-8">
					<div class="min-w-0">
						<h3 class="eyebrow mb-3">Categories</h3>
						<div class="flex flex-wrap gap-2">
							{#each data.categories as row (row.category)}
								<Badge tone="neutral">Cat {row.category}: {formatNumber(row.stations)}</Badge>
							{/each}
						</div>
					</div>
					<div class="min-w-0">
						<h3 class="eyebrow mb-3">Stations by city</h3>
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<div
							role="region"
							aria-label="Stations by city"
							tabindex="0"
							class="max-h-72 overflow-auto rounded-xl border border-white/8 bg-white/[0.02]"
						>
							<table class="w-full border-collapse text-sm">
								<thead>
									<tr>
										<th
											scope="col"
											class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-left text-xs font-semibold text-white/55"
										>
											City
										</th>
										<th
											scope="col"
											class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
										>
											Stations
										</th>
									</tr>
								</thead>
								<tbody>
									{#each data.cities as city (city.city)}
										<tr>
											<th
												scope="row"
												class="border-b border-white/8 px-3 py-2 text-left font-normal break-words text-white/80 [overflow-wrap:anywhere]"
											>
												{city.city}
											</th>
											<td
												class="border-b border-white/8 px-3 py-2 text-right font-mono whitespace-nowrap text-white/60 tabular-nums"
											>
												{formatNumber(city.stations)}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					</div>
				</div>
			</Card>
		</div>
	</section>

	<section id="review-queue" aria-labelledby="review-queue-heading" class="mb-12">
		<div class="mb-4">
			<p class="eyebrow mb-1.5">Section 02</p>
			<h2 id="review-queue-heading" class="text-2xl font-bold tracking-tight text-white">
				Review queue
			</h2>
			<p class="mt-1 max-w-2xl text-sm leading-relaxed text-white/55">
				What is waiting for review, how old it is, and how quickly edits get handled.
			</p>
		</div>
		<div class="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
			<Card title="Open edits by age" icon={FluentClock24Regular}>
				<div class="mb-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
					<span class="text-3xl font-bold text-white tabular-nums">
						{formatNumber(data.ages.open)}
					</span>
					<span class="text-sm text-white/55">pending</span>
					{#if data.ages.oldest_age_days != null}
						<span
							class="ml-auto text-sm {data.ages.oldest_age_days > 7
								? 'text-amber-300'
								: 'text-white/55'}"
						>
							oldest {formatNumber(data.ages.oldest_age_days)} days
						</span>
					{/if}
				</div>
				<ul class="grid gap-2.5 text-sm">
					{#each ageRows as row (row.label)}
						<li class="flex items-center gap-3">
							<span class="w-20 shrink-0 text-xs text-white/60 sm:text-sm">{row.label}</span>
							<div class="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10">
								<div
									class="bg-signal-400 h-full rounded-full"
									style="width: {data.ages.open === 0
										? '0%'
										: `${Math.round((row.value / data.ages.open) * 100)}%`}"
								></div>
							</div>
							<span class="w-8 shrink-0 text-right font-mono text-xs text-white/55 tabular-nums">
								{formatNumber(row.value)}
							</span>
						</li>
					{/each}
				</ul>
				{#if data.ages.stations_with_multiple_pending > 0}
					<p
						class="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.07] px-3.5 py-3 text-xs leading-relaxed text-amber-200"
					>
						{data.ages.stations_with_multiple_pending} stations have more than one pending edit – approving
						one may overwrite another.
					</p>
				{/if}
			</Card>

			<Card title="Review health" icon={FluentCheckmarkCircle24Regular}>
				<dl class="mb-5 grid gap-3 text-center sm:grid-cols-3">
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] px-3 py-3.5">
						<dt class="eyebrow leading-snug">Approval rate</dt>
						<dd class="mt-1.5 text-xl font-bold text-white tabular-nums">
							{latencyValue(data.latency.approval_rate_pct, '%')}
						</dd>
					</div>
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] px-3 py-3.5">
						<dt class="eyebrow leading-snug">Median review</dt>
						<dd class="mt-1.5 text-xl font-bold text-white tabular-nums">
							{latencyValue(data.latency.median_review_hours, 'h')}
						</dd>
					</div>
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] px-3 py-3.5">
						<dt class="eyebrow leading-snug">P90 review</dt>
						<dd class="mt-1.5 text-xl font-bold text-white tabular-nums">
							{latencyValue(data.latency.p90_review_hours, 'h')}
						</dd>
					</div>
				</dl>
				{#if data.throughput.length > 0}
					<h3 class="eyebrow mb-2.5">Review throughput</h3>
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div
						role="region"
						aria-label="Weekly review throughput"
						tabindex="0"
						class="max-h-72 overflow-auto rounded-xl border border-white/8 bg-white/[0.02]"
					>
						<table class="w-full min-w-[20rem] border-collapse text-sm">
							<thead>
								<tr>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-left text-xs font-semibold text-white/55"
									>
										Week
									</th>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
									>
										Approved
									</th>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
									>
										Rejected
									</th>
								</tr>
							</thead>
							<tbody>
								{#each data.throughput.slice(-8) as week (week.week)}
									<tr>
										<th
											scope="row"
											class="border-b border-white/8 px-3 py-2 text-left font-mono text-xs font-normal whitespace-nowrap text-white/80"
										>
											{week.week}
										</th>
										<td
											class="border-b border-white/8 px-3 py-2 text-right font-mono text-white/60 tabular-nums"
										>
											{formatNumber(week.approved)}
										</td>
										<td
											class="border-b border-white/8 px-3 py-2 text-right font-mono text-white/60 tabular-nums"
										>
											{formatNumber(week.rejected)}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p
						class="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-white/50"
					>
						No edits reviewed yet.
					</p>
				{/if}
			</Card>

			<Card title="Edits by status" icon={FluentDocumentBulletList24Regular}>
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div
					role="region"
					aria-label="Edits by status"
					tabindex="0"
					class="max-h-72 overflow-auto rounded-xl border border-white/8 bg-white/[0.02]"
				>
					<table class="w-full min-w-[24rem] border-collapse text-sm">
						<thead>
							<tr>
								<th
									scope="col"
									class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-left text-xs font-semibold text-white/55"
								>
									Status
								</th>
								<th
									scope="col"
									class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
								>
									Edits
								</th>
								<th
									scope="col"
									class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
								>
									Oldest
								</th>
								<th
									scope="col"
									class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
								>
									Newest
								</th>
							</tr>
						</thead>
						<tbody>
							{#each data.statuses as row (row.status)}
								<tr>
									<th
										scope="row"
										class="border-b border-white/8 px-3 py-2 text-left font-medium break-words text-white/85 capitalize"
									>
										{row.status}
									</th>
									<td
										class="border-b border-white/8 px-3 py-2 text-right font-mono whitespace-nowrap text-white/60 tabular-nums"
									>
										{formatNumber(row.edits)}
									</td>
									<td
										class="border-b border-white/8 px-3 py-2 text-right font-mono text-xs whitespace-nowrap text-white/55"
									>
										{formatDay(row.oldest)}
									</td>
									<td
										class="border-b border-white/8 px-3 py-2 text-right font-mono text-xs whitespace-nowrap text-white/55"
									>
										{formatDay(row.newest)}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</Card>

			<Card title="Top contributors" icon={FluentPeopleTeam24Regular}>
				{#if data.contributors.length > 0}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div
						role="region"
						aria-label="Top contributors"
						tabindex="0"
						class="max-h-80 overflow-auto rounded-xl border border-white/8 bg-white/[0.02]"
					>
						<table class="w-full min-w-[30rem] border-collapse text-sm">
							<thead>
								<tr>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-left text-xs font-semibold text-white/55"
									>
										Name
									</th>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
									>
										Pending
									</th>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
									>
										Approved
									</th>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
									>
										Rejected
									</th>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
									>
										Last
									</th>
								</tr>
							</thead>
							<tbody>
								{#each data.contributors as person (person.id)}
									<tr>
										<th
											scope="row"
											class="max-w-[14rem] border-b border-white/8 px-3 py-2 text-left font-medium break-words text-white/85 [overflow-wrap:anywhere]"
										>
											{person.name ?? 'Unnamed'}
										</th>
										<td
											class="border-b border-white/8 px-3 py-2 text-right font-mono text-white/60 tabular-nums"
										>
											{formatNumber(person.pending)}
										</td>
										<td
											class="border-b border-white/8 px-3 py-2 text-right font-mono text-white/60 tabular-nums"
										>
											{formatNumber(person.approved)}
										</td>
										<td
											class="border-b border-white/8 px-3 py-2 text-right font-mono text-white/60 tabular-nums"
										>
											{formatNumber(person.rejected)}
										</td>
										<td
											class="border-b border-white/8 px-3 py-2 text-right font-mono text-xs whitespace-nowrap text-white/55"
										>
											{formatDay(person.last_submitted)}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p
						class="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-white/50"
					>
						No contributions yet.
					</p>
				{/if}
			</Card>
		</div>
	</section>

	<section id="people" aria-labelledby="people-heading">
		<div class="mb-4">
			<p class="eyebrow mb-1.5">Section 03</p>
			<h2 id="people-heading" class="text-2xl font-bold tracking-tight text-white">People</h2>
			<p class="mt-1 max-w-2xl text-sm leading-relaxed text-white/55">
				Who has an account and how the contributor base is growing.
			</p>
		</div>
		<div class="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
			<Card title="Accounts" icon={FluentPerson24Regular}>
				<dl class="grid gap-3 sm:grid-cols-2">
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] p-3.5">
						<dt class="eyebrow leading-snug">Users</dt>
						<dd class="mt-1.5 text-2xl font-bold tracking-tight text-white tabular-nums">
							{formatNumber(data.people.users)}
						</dd>
					</div>
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] p-3.5">
						<dt class="eyebrow leading-snug">Admins</dt>
						<dd class="mt-1.5 text-2xl font-bold tracking-tight text-white tabular-nums">
							{formatNumber(data.people.admins)}
						</dd>
					</div>
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] p-3.5">
						<dt class="eyebrow leading-snug">Sessions signed in within 30 days</dt>
						<dd class="mt-1.5 text-2xl font-bold tracking-tight text-white tabular-nums">
							{formatNumber(data.people.unexpired_sessions)}
						</dd>
					</div>
					<div class="min-w-0 rounded-xl border border-white/8 bg-white/[0.035] p-3.5">
						<dt class="eyebrow leading-snug">People with a session</dt>
						<dd class="mt-1.5 text-2xl font-bold tracking-tight text-white tabular-nums">
							{formatNumber(data.people.users_with_session)}
						</dd>
					</div>
				</dl>
			</Card>

			<Card title="New users per week" icon={FluentPeopleTeam24Regular}>
				{#if data.growth.length > 0}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div
						role="region"
						aria-label="New users per week"
						tabindex="0"
						class="max-h-80 overflow-auto rounded-xl border border-white/8 bg-white/[0.02]"
					>
						<table class="w-full min-w-[18rem] border-collapse text-sm">
							<thead>
								<tr>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-left text-xs font-semibold text-white/55"
									>
										Week
									</th>
									<th
										scope="col"
										class="bg-ink-900 sticky top-0 z-10 border-b border-white/10 px-3 py-2.5 text-right text-xs font-semibold text-white/55"
									>
										New users
									</th>
								</tr>
							</thead>
							<tbody>
								{#each data.growth.slice(-8) as week (week.week)}
									<tr>
										<th
											scope="row"
											class="border-b border-white/8 px-3 py-2 text-left font-mono text-xs font-normal whitespace-nowrap text-white/80"
										>
											{week.week}
										</th>
										<td
											class="border-b border-white/8 px-3 py-2 text-right font-mono whitespace-nowrap text-white/60 tabular-nums"
										>
											{formatNumber(week.new_users)}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p
						class="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-white/50"
					>
						No users yet.
					</p>
				{/if}
			</Card>
		</div>
	</section>
</div>
