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

<div
	class="animate-fade-up mx-auto flex max-w-4xl flex-col gap-8 py-2 lg:min-h-[60vh] lg:flex-row lg:items-center lg:gap-12"
>
	<div class="min-w-0 flex-1">
		<PageHeader
			title="Sign in"
			icon={FluentEmojiStation}
			eyebrow="Contribute"
			description="Sign in to suggest corrections to station details."
		/>

		<ul class="space-y-3 text-sm text-white/60">
			{#each benefits as benefit (benefit.text)}
				<li class="flex items-start gap-3">
					<benefit.icon class="text-signal-300 mt-0.5 size-4 shrink-0" />
					<span>{benefit.text}</span>
				</li>
			{/each}
		</ul>
	</div>

	<Card padding="lg" class="w-full lg:max-w-sm">
		<div class="flex flex-col items-center gap-6">
			<Button
				variant="secondary"
				block
				href={`/auth/login/google?next=${encodeURIComponent(next)}`}
				class="text-ink-950! border-white/20 bg-white! hover:bg-white/90!"
			>
				<LogosGoogleIcon class="size-5" />
				Continue with Google
			</Button>

			<p class="text-center text-sm text-white/55">
				By signing in, you agree to our
				<a
					href={resolve('/privacy-policy')}
					class="text-signal-300 decoration-signal-300/40 hover:text-signal-200 underline underline-offset-2 transition-colors"
				>
					privacy policy
				</a>.
			</p>
		</div>
	</Card>
</div>
