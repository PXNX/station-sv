<!-- src/lib/components/shell/CookieBanner.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { consent } from '#lib/features/consent/state.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import FluentEmojiCookie from '~icons/fluent-emoji/cookie';

	onMount(() => {
		mounted = true;
		consent.load();
	});

	// The consent state lives in localStorage, so render only after mount to
	// avoid flashing the banner for visitors who already decided.
	let mounted = $state(false);
</script>

{#if mounted && consent.decided === false}
	<div
		class="fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-2xl lg:bottom-6"
		role="region"
		aria-label="Cookie settings"
	>
		<div
			class="animate-slide-in border-signal-400/25 bg-ink-800/95 flex flex-col gap-4 rounded-2xl border p-4 shadow-2xl shadow-black/50 backdrop-blur-xl sm:flex-row sm:items-center sm:gap-5 sm:px-5"
		>
			<FluentEmojiCookie class="hidden size-9 shrink-0 sm:block" />
			<div class="min-w-0 flex-1">
				<p class="text-sm font-semibold text-white">Cookies, briefly</p>
				<p class="mt-0.5 text-xs leading-relaxed text-white/60">
					Only what the app needs: a session cookie when you sign in and local storage for
					favorites. No tracking, no ads.
					<a
						href={resolve('/privacy-policy')}
						class="text-signal-300 hover:text-signal-200 underline underline-offset-2"
					>
						Privacy policy
					</a>
				</p>
			</div>
			<div class="flex shrink-0 gap-2">
				<Button variant="ghost" size="sm" onclick={() => consent.choose('essential')}>
					Essential only
				</Button>
				<Button size="sm" onclick={() => consent.choose('all')}>Okay</Button>
			</div>
		</div>
	</div>
{/if}
