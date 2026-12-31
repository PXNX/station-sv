<!-- src/lib/components/ui/PageHeader.svelte -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cx, type IconComponent } from '#lib/design/tokens';

	interface Props {
		title: string;
		/** Plain-text subtitle. Use `children` instead when it needs markup. */
		description?: string;
		/** Small label above the title. */
		eyebrow?: string;
		icon?: IconComponent;
		align?: 'center' | 'start';
		/** Subtitle content; takes precedence over `description`. */
		children?: Snippet;
		actions?: Snippet;
		class?: string;
	}

	let {
		title,
		description,
		eyebrow,
		icon: Icon,
		align = 'start',
		children,
		actions,
		class: className = ''
	}: Props = $props();
</script>

<header
	class={cx(
		'mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between',
		align === 'center' && 'sm:flex-col sm:items-center sm:text-center',
		className
	)}
>
	<div class={cx('min-w-0', align === 'center' && 'flex flex-col items-center')}>
		{#if eyebrow}
			<p class="eyebrow mb-2.5 flex items-center gap-2">
				<span class="bg-signal-400/70 h-1 w-5 rounded-full" aria-hidden="true"></span>
				{eyebrow}
			</p>
		{/if}
		<div class="flex items-start gap-4">
			{#if Icon}
				<div
					class="hidden size-12 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] sm:grid"
				>
					<Icon class="size-6" />
				</div>
			{/if}
			<div class="min-w-0">
				<h1 class="text-3xl font-bold tracking-tight text-balance text-white sm:text-4xl">
					{title}
				</h1>
				{#if children}
					<p class="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">{@render children()}</p>
				{:else if description}
					<p class="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">{description}</p>
				{/if}
			</div>
		</div>
	</div>
	{#if actions}
		<div class={cx('flex shrink-0 items-center gap-2', align === 'center' && 'justify-center')}>
			{@render actions()}
		</div>
	{/if}
</header>
