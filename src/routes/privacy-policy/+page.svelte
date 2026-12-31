<!-- src/routes/privacy-policy/+page.svelte -->
<script lang="ts">
	import Card from '#lib/components/ui/Card.svelte';
	import PageHeader from '#lib/components/ui/PageHeader.svelte';
	import FluentDocumentText24Regular from '~icons/fluent/document-text-24-regular';
	import FluentEmojiInformationSource from '~icons/fluent-emoji/information';
	import FluentGlobe24Regular from '~icons/fluent/globe-24-regular';
	import FluentHardDrive24Regular from '~icons/fluent/hard-drive-24-regular';
	import FluentInfo24Regular from '~icons/fluent/info-24-regular';
	import FluentMail24Regular from '~icons/fluent/mail-24-regular';
	import FluentPerson24Regular from '~icons/fluent/person-24-regular';
	import FluentShieldCheckmark24Regular from '~icons/fluent/shield-checkmark-24-regular';

	const sections = [
		{ id: 'at-a-glance', label: 'At a glance' },
		{ id: 'local-device', label: 'Stored on your device' },
		{ id: 'sign-in', label: 'Sign-in and contributions' },
		{ id: 'third-party', label: 'Third-party services' },
		{ id: 'rights', label: 'Your rights' },
		{ id: 'contact', label: 'Contact' }
	];
</script>

<svelte:head>
	<title>Privacy Policy · Station Atlas</title>
	<meta name="description" content="How Station Atlas handles your data." />
</svelte:head>

<div class="animate-fade-up mx-auto max-w-5xl">
	<PageHeader
		title="Privacy policy"
		icon={FluentEmojiInformationSource}
		eyebrow="Last updated: 16 November 2026"
		description="A short, plain-language explanation of what this project stores."
	/>

	<nav aria-label="On this page" class="mb-5 lg:hidden">
		<p class="eyebrow mb-2">On this page</p>
		<div class="-mx-1 flex flex-wrap gap-2 px-1">
			{#each sections as section (section.id)}
				<a
					href="#{section.id}"
					class="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/65 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
				>
					{section.label}
				</a>
			{/each}
		</div>
	</nav>

	<div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_15rem] lg:items-start">
		<div class="min-w-0 space-y-4">
			<section id="at-a-glance" class="scroll-mt-24">
				<Card
					as="article"
					padding="lg"
					title="At a glance"
					titleSize="md"
					icon={FluentInfo24Regular}
				>
					<p class="text-sm leading-relaxed text-white/70">
						Station Atlas is a small, non-commercial project. It does not show advertising and does
						not run third-party analytics or tracking scripts. We collect only what is needed to let
						you sign in and to store the station information you choose to contribute.
					</p>
				</Card>
			</section>

			<section id="local-device" class="scroll-mt-24">
				<Card
					as="article"
					padding="lg"
					title="What is stored on your device"
					titleSize="md"
					icon={FluentHardDrive24Regular}
				>
					<ul
						class="list-disc space-y-2 pl-5 text-sm leading-relaxed text-white/70 marker:text-signal-300/70"
					>
						<li>
							<strong class="font-semibold text-white/90">Favorites</strong> are kept in your browser's
							local storage. They never leave your device.
						</li>
						<li>
							<strong class="font-semibold text-white/90">Recent searches and filter choices</strong
							>
							are also kept locally so the app can restore them on your next visit.
						</li>
						<li>
							<strong class="font-semibold text-white/90">Your cookie choice</strong> is stored locally
							so the banner does not reappear on every page.
						</li>
						<li>
							You can clear all of this at any time through your browser's site-data settings.
						</li>
					</ul>
				</Card>
			</section>

			<section id="sign-in" class="scroll-mt-24">
				<Card
					as="article"
					padding="lg"
					title="Sign-in and contributed data"
					titleSize="md"
					icon={FluentPerson24Regular}
				>
					<p class="text-sm leading-relaxed text-white/70">
						If you choose to sign in with Google, we receive your name, email address and a stable
						account identifier from Google. A session cookie keeps you signed in. Station edits you
						submit are stored in our database together with your account, and are reviewed before
						being published. If you do not sign in, you can still browse and save favorites — you
						simply cannot contribute edits.
					</p>
				</Card>
			</section>

			<section id="third-party" class="scroll-mt-24">
				<Card
					as="article"
					padding="lg"
					title="Third-party services"
					titleSize="md"
					icon={FluentGlobe24Regular}
				>
					<p class="text-sm leading-relaxed text-white/70">
						Station photos are loaded from Railway-Stations.org, maps link to Google Maps and
						OpenStreetMap, and sign-in is provided by Google. When you use those features, the
						respective providers may process technical data such as your IP address under their own
						privacy policies. Loading the core search page does not contact them.
					</p>
				</Card>
			</section>

			<section id="rights" class="scroll-mt-24">
				<Card
					as="article"
					padding="lg"
					title="Your rights"
					titleSize="md"
					icon={FluentShieldCheckmark24Regular}
				>
					<p class="text-sm leading-relaxed text-white/70">
						You can ask to access, correct or delete the data associated with your account, or
						withdraw a consent you previously gave. To do so, contact the project maintainer through
						the repository linked below. You also have the right to complain to your local data
						protection authority.
					</p>
				</Card>
			</section>

			<section id="contact" class="scroll-mt-24">
				<Card as="article" padding="lg" title="Contact" titleSize="md" icon={FluentMail24Regular}>
					<p class="text-sm leading-relaxed text-white/70">
						Questions about this policy or your data can be raised as an issue at
						<a
							href="https://github.com/PXNX/station-sv"
							target="_blank"
							rel="noopener noreferrer"
							class="text-signal-300 decoration-signal-300/40 hover:text-signal-200 font-semibold underline underline-offset-2"
						>
							github.com/PXNX/station-sv
						</a>.
					</p>
				</Card>
			</section>
		</div>

		<aside class="hidden lg:block">
			<div class="sticky top-6">
				<Card title="On this page" icon={FluentDocumentText24Regular}>
					<nav aria-label="On this page">
						<ol class="space-y-0.5">
							{#each sections as section (section.id)}
								<li>
									<a
										href="#{section.id}"
										class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs leading-snug font-medium text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
									>
										<span class="bg-signal-400/50 size-1 shrink-0 rounded-full"></span>
										{section.label}
									</a>
								</li>
							{/each}
						</ol>
					</nav>
				</Card>
			</div>
		</aside>
	</div>
</div>
