<!-- src/routes/auth/login/+page.svelte -->
<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import LogosGoogleIcon from '~icons/logos/google-icon';
	import FluentEmojiStation from '~icons/fluent-emoji/station';
	import FluentCheckmarkCircle24Regular from '~icons/fluent/checkmark-circle-24-regular';
	import FluentHeart24Regular from '~icons/fluent/heart-24-regular';
	import FluentSearch24Regular from '~icons/fluent/search-24-regular';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import PageHeader from '#lib/components/ui/PageHeader.svelte';

	const next = $derived(page.url.searchParams.get('next') || '/');

	const benefits = [
		{ icon: FluentSearch24Regular, text: 'Browse every station and filter by amenities' },
		{ icon: FluentHeart24Regular, text: 'Save favorites on this device, no account needed' },
		{ icon: FluentCheckmarkCircle24Regular, text: 'Sign in only to suggest corrections' }
	];
</script>

<svelte:head>
	<title>Sign in · Station Atlas</title>
	<meta name="description" content="Sign in to contribute station information." />
</svelte:head>

<div class="animate-fade-up mx-auto max-w-4xl py-2 md:py-6">
	<div class="grid gap-8 md:grid-cols-2 md:items-center md:gap-10 lg:gap-14">
		<div class="min-w-0">
			<PageHeader
				title="Sign in"
				icon={FluentEmojiStation}
				eyebrow="Contribute"
				description="Sign in to suggest corrections to station details."
			/>

			<ul class="space-y-2.5">
				{#each benefits as benefit (benefit.text)}
					<li class="flex items-start gap-3 rounded-xl border border-white/8 bg-white/[0.03] p-3.5">
						<span
							class="text-signal-300 grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.05]"
						>
							<benefit.icon class="size-4.5" />
						</span>
						<span class="pt-1.5 text-sm leading-relaxed text-white/65">{benefit.text}</span>
					</li>
				{/each}
			</ul>
		</div>

		<Card padding="lg" class="w-full">
			<div class="flex flex-col gap-5">
				<div class="text-center">
					<div
						class="mx-auto mb-3 grid size-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.04]"
					>
						<LogosGoogleIcon class="size-6" />
					</div>
					<h2 class="text-lg font-bold text-white">Continue to Station Atlas</h2>
					<p class="mt-1 text-sm leading-relaxed text-white/55">
						Use your Google account to suggest station corrections.
					</p>
				</div>

				<Button
					variant="secondary"
					block
					href={`/auth/login/google?next=${encodeURIComponent(next)}`}
					class="text-ink-950! border-white/20 bg-white! font-semibold hover:bg-white/90!"
				>
					<LogosGoogleIcon class="size-5" />
					Continue with Google
				</Button>

				<p class="text-center text-sm leading-relaxed text-white/55">
					By signing in, you agree to our
					<a
						href={resolve('/privacy-policy')}
						class="text-signal-300 decoration-signal-300/40 hover:text-signal-200 font-semibold underline underline-offset-2 transition-colors"
					>
						privacy policy
					</a>.
				</p>
			</div>
		</Card>
	</div>
</div>
