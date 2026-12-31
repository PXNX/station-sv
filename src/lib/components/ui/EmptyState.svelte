<!-- src/lib/components/ui/EmptyState.svelte -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { IconComponent } from '#lib/design/tokens';
	import Card from './Card.svelte';

	interface Props {
		title: string;
		description?: string;
		icon?: IconComponent;
		/** Optional call to action, e.g. a Button. */
		children?: Snippet;
		class?: string;
	}

	let { title, description, icon: Icon, children, class: className = '' }: Props = $props();
</script>

<Card padding="none" class={className}>
	<div
		class="relative flex flex-col items-center justify-center gap-4 overflow-hidden px-6 py-14 text-center"
	>
		<div
			class="pointer-events-none absolute inset-x-0 -top-24 h-48 bg-[radial-gradient(closest-side,rgba(251,191,36,0.10),transparent)]"
			aria-hidden="true"
		></div>
		{#if Icon}
			<div
				class="relative grid size-16 place-items-center rounded-2xl border border-white/10 bg-white/[0.04]"
			>
				<Icon class="size-8" />
			</div>
		{/if}
		<h2 class="relative text-xl font-bold text-white">{title}</h2>
		{#if description}
			<p class="relative max-w-md text-sm leading-relaxed text-white/55">{description}</p>
		{/if}
		{#if children}
			<div class="relative mt-2">{@render children()}</div>
		{/if}
	</div>
</Card>
