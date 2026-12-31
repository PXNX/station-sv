<!-- src/routes/about/+page.svelte -->
<script lang="ts">
	import Badge from '#lib/components/ui/Badge.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import PageHeader from '#lib/components/ui/PageHeader.svelte';
	import { SURFACE_INSET, cx, type IconComponent, type Tone } from '#lib/design/tokens';
	import FluentEmojiStation from '~icons/fluent-emoji/station';
	import FluentEmojiInformationSource from '~icons/fluent-emoji/information';
	import FluentEmojiBaggageClaim from '~icons/fluent-emoji/baggage-claim';
	import FluentAccessibility24Regular from '~icons/fluent/accessibility-24-regular';
	import FluentBranchFork24Regular from '~icons/fluent/branch-fork-24-regular';
	import FluentCamera24Regular from '~icons/fluent/camera-24-regular';
	import FluentCheckmarkCircle24Regular from '~icons/fluent/checkmark-circle-24-regular';
	import FluentCloudOffline24Regular from '~icons/fluent/cloud-offline-24-regular';
	import FluentCode24Regular from '~icons/fluent/code-24-regular';
	import FluentDatabase24Regular from '~icons/fluent/database-24-regular';
	import FluentOpenRegular from '~icons/fluent/open-24-regular';

	interface Feature {
		title: string;
		description: string;
		icon: IconComponent;
	}

	interface Source {
		title: string;
		description: string;
		linkLabel: string;
		href: string;
		icon: IconComponent;
		accent: string;
		license: string;
		licenseTone: Tone;
		planned?: boolean;
	}

	const features: Feature[] = [
		{
			title: 'Open data',
			description: 'Directory details come from public station datasets.',
			icon: FluentDatabase24Regular
		},
		{
			title: 'Community reviewed',
			description: 'Traveller reports are checked before they go live.',
			icon: FluentCheckmarkCircle24Regular
		},
		{
			title: 'Works offline',
			description: 'Favorites stay on your device and open without a connection.',
			icon: FluentCloudOffline24Regular
		}
	];

	const sources: Source[] = [
		{
			title: 'DB StaDa (DB InfraGO)',
			description:
				'Station master data: official names, DB station numbers, EVA IDs, coordinates, category, Wi-Fi and public-facility flags, and opening hours.',
			linkLabel: 'DB StaDa API',
			href: 'https://developers.deutschebahn.com/db-api-marketplace/apis/product/stada',
			icon: FluentDatabase24Regular,
			accent: 'from-sky-400 to-blue-600',
			license: 'CC BY 4.0',
			licenseTone: 'info'
		},
		{
			title: 'Bahn-Vorhersage',
			description:
				'Operational identifiers such as DS100 codes, coordinates, active stop status and the transport modes serving each station.',
			linkLabel: 'Open data: stops',
			href: 'https://bahnvorhersage.de/open-data/stops',
			icon: FluentEmojiInformationSource,
			accent: 'from-emerald-400 to-teal-600',
			license: 'ODbL',
			licenseTone: 'success'
		},
		{
			title: 'Railway-Stations.org',
			description:
				'Community photographs from stations across Europe, including per-photo licence and photographer attribution.',
			linkLabel: 'Visit Railway-Stations.org',
			href: 'https://railway-stations.org',
			icon: FluentCamera24Regular,
			accent: 'from-blue-400 to-teal-500',
			license: 'Per-photo licence',
			licenseTone: 'neutral'
		},
		{
			title: 'OpenStation',
			description:
				'Planned future source for structured platform, accessibility and live facility data. Not imported today.',
			linkLabel: 'OpenStation documentation',
			href: 'https://github.com/dbinfrago/openstation-docs',
			icon: FluentAccessibility24Regular,
			accent: 'from-violet-400 to-purple-600',
			license: 'CC0',
			licenseTone: 'violet',
			planned: true
		}
	];

	const travelRules = [
		'Charge your devices and power banks whenever you find an outlet',
		'Outlets are often below doors or in the bathroom',
		'For trips over 2 hours: bring a sleeping mat and something warm',
		'If you spot an earlier train, take it',
		'Bring food and drink — nuts and warm food help in cold weather',
		'Sleeping on the train beats sleeping at the station',
		'Pack so you can hold your backpack on your lap while sleeping',
		'Avoid stations with separate halls at night; they often close 23:00–05:00',
		'Bring backup toilet paper',
		'Check the route in your train app shortly before every stop',
		'Put things back in your backpack immediately so you can leave quickly'
	];
</script>

<svelte:head>
	<title>About · Station Atlas</title>
	<meta name="description" content="Data sources and travel notes behind Station Atlas." />
</svelte:head>

<div class="animate-fade-up mx-auto max-w-6xl space-y-8">
	<PageHeader
		title="About this project"
		icon={FluentEmojiInformationSource}
		eyebrow="Open data, better journeys"
		description="Where the data comes from, and a few hard-earned travel rules."
	/>

	<section class="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
		<Card title="What is this?" titleSize="lg" icon={FluentEmojiStation} padding="lg">
			<div class="space-y-3 text-sm leading-relaxed text-white/65">
				<p>
					Station Atlas helps travelers find stations with the facilities that matter — warm places
					to sleep, power outlets, WiFi and accessible toilets. It is built on open data and on what
					travelers report from experience.
				</p>
				<p>
					Everything is community-maintained: sign in to add or correct a detail, and an
					administrator reviews changes before they go live. Accuracy is never guaranteed — always
					confirm critical information with official sources before you travel.
				</p>
			</div>
		</Card>

		<div class="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
			{#each features as feature (feature.title)}
				<div class={cx(SURFACE_INSET, 'flex items-start gap-3 p-4')}>
					<span
						class="text-signal-300 grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04]"
					>
						<feature.icon class="size-4.5" />
					</span>
					<div class="min-w-0">
						<h3 class="text-sm font-semibold text-white">{feature.title}</h3>
						<p class="mt-1 text-xs leading-relaxed text-white/50">{feature.description}</p>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section aria-labelledby="data-sources">
		<div class="mb-4">
			<p class="eyebrow mb-1.5 flex items-center gap-2">
				<span class="bg-signal-400/70 h-1 w-5 rounded-full" aria-hidden="true"></span>
				Where it comes from
			</p>
			<h2 id="data-sources" class="text-2xl font-bold tracking-tight text-white">Data sources</h2>
			<p class="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
				Directory data and traveller reports are kept separate: source imports refresh directory
				fields, but never overwrite human-contributed amenity reports.
			</p>
		</div>

		<div class="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			{#each sources as item (item.title)}
				<Card as="article" padding="md" class="flex h-full flex-col">
					<div
						class="grid size-11 shrink-0 place-items-center rounded-xl bg-linear-to-br {item.accent}"
					>
						<item.icon class="size-5.5 text-white" />
					</div>
					<h3 class="mt-4 text-base font-bold text-white">{item.title}</h3>
					<p class="mt-1.5 flex-1 text-xs leading-relaxed text-white/55">{item.description}</p>

					<div class="mt-4 flex flex-wrap items-center gap-1.5">
						<Badge tone={item.licenseTone}>{item.license}</Badge>
						{#if item.planned}
							<Badge tone="violet">Planned</Badge>
						{/if}
					</div>

					<a
						href={item.href}
						target="_blank"
						rel="noopener noreferrer"
						class="text-signal-300 hover:text-signal-200 mt-4 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors"
					>
						{item.linkLabel}
						<FluentOpenRegular class="size-3.5 shrink-0" />
					</a>
				</Card>
			{/each}
		</div>
	</section>

	<Card
		title="My rules for train adventures"
		titleSize="lg"
		icon={FluentEmojiBaggageClaim}
		padding="lg"
	>
		<ol class="grid gap-x-8 gap-y-3 text-sm text-white/75 sm:grid-cols-2">
			{#each travelRules as rule, index (rule)}
				<li class="flex items-start gap-3">
					<span
						class="text-signal-300 mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] font-mono text-[11px] font-semibold"
					>
						{String(index + 1).padStart(2, '0')}
					</span>
					<span class="min-w-0 leading-relaxed">{rule}</span>
				</li>
			{/each}
		</ol>
	</Card>

	<section aria-labelledby="project-details">
		<div class="mb-4">
			<p class="eyebrow mb-1.5 flex items-center gap-2">
				<span class="bg-signal-400/70 h-1 w-5 rounded-full" aria-hidden="true"></span>
				Under the hood
			</p>
			<h2 id="project-details" class="text-2xl font-bold tracking-tight text-white">
				Icons &amp; source code
			</h2>
		</div>

		<div class="grid gap-4 md:grid-cols-2">
			<Card title="Icons" icon={FluentCode24Regular} padding="md">
				<p class="text-sm leading-relaxed text-white/65">
					Interface icons come from Iconify — Fluent UI System Icons, Fluent Emoji and Logos. They
					belong to their respective projects and stay credited in the codebase.
				</p>
			</Card>

			<Card title="Source code" icon={FluentBranchFork24Regular} padding="md">
				<p class="text-sm leading-relaxed text-white/65">
					Station Atlas is open source. Contributions, corrections and bug reports are welcome on
					GitHub.
				</p>
				<div class="mt-4">
					<Button
						variant="secondary"
						size="sm"
						href="https://github.com/PXNX/station-sv"
						external
						icon={FluentOpenRegular}
					>
						View on GitHub
					</Button>
				</div>
			</Card>
		</div>
	</section>
</div>
