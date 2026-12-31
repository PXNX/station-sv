<!-- src/lib/components/shell/Brand.svelte -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import FluentDriveTrain24Regular from '~icons/fluent/drive-train-24-regular';

	interface Props {
		compact?: boolean;
		onclick?: () => void;
	}

	let { compact = false, onclick }: Props = $props();
</script>

<a
	href={resolve('/')}
	class="group inline-flex min-h-11 items-center gap-3 rounded-xl"
	aria-label="Station Atlas home"
	{onclick}
>
	<span
		class="bg-signal-400 text-ink-950 shadow-signal-500/25 grid size-10 shrink-0 place-items-center rounded-2xl shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-6"
	>
		<FluentDriveTrain24Regular class="size-5" />
	</span>
	<span class="flex min-w-0 flex-col">
		<span class="text-base leading-none font-bold tracking-tight text-white">
			Station<span class="text-signal-400">Atlas</span>
		</span>
		{#if !compact}
			<span
				class="mt-1 text-[10px] leading-none font-semibold tracking-[0.18em] text-white/45 uppercase"
			>
				Station finder
			</span>
		{/if}
	</span>
</a>
