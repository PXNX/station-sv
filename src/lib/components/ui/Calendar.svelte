<!-- src/lib/components/ui/Calendar.svelte -->
<script lang="ts">
	import FluentChevronLeft24Regular from '~icons/fluent/chevron-left-24-regular';
	import FluentChevronRight24Regular from '~icons/fluent/chevron-right-24-regular';
	import { addMonths, monthLabel, monthMatrix, isoDate, parseIsoDate } from '#lib/utils/calendar';
	import { cx } from '#lib/design/tokens';

	interface Props {
		/** Selected day as YYYY-MM-DD, or null for no selection. */
		value?: string | null;
		/** Days that get a dot, e.g. release dates. */
		markers?: readonly string[];
		onchange?: (value: string | null) => void;
		label?: string;
		class?: string;
	}

	let {
		value = $bindable(null),
		markers = [],
		onchange,
		label = 'Calendar',
		class: className = ''
	}: Props = $props();

	const initial = parseIsoDate(value) ?? new Date();
	let viewYear = $state(initial.getUTCFullYear());
	let viewMonth = $state(initial.getUTCMonth());

	const markerSet = $derived(new Set(markers));
	const days = $derived(monthMatrix(viewYear, viewMonth));
	const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
	const todayIso = isoDate(
		new Date().getUTCFullYear(),
		new Date().getUTCMonth(),
		new Date().getUTCDate()
	);

	function move(delta: number) {
		({ year: viewYear, month: viewMonth } = addMonths(viewYear, viewMonth, delta));
	}

	function select(day: string) {
		value = value === day ? null : day;
		onchange?.(value);
	}
</script>

<div class={cx('w-full', className)}>
	<div class="mb-2 flex items-center justify-between gap-2">
		<button
			type="button"
			class="btn btn-ghost btn-xs btn-circle"
			aria-label="Previous month"
			onclick={() => move(-1)}
		>
			<FluentChevronLeft24Regular class="size-4" />
		</button>
		<p class="text-xs font-semibold tracking-wide text-white/80" aria-live="polite">
			{monthLabel(viewYear, viewMonth)}
		</p>
		<button
			type="button"
			class="btn btn-ghost btn-xs btn-circle"
			aria-label="Next month"
			onclick={() => move(1)}
		>
			<FluentChevronRight24Regular class="size-4" />
		</button>
	</div>

	<div class="grid grid-cols-7 gap-0.5" role="group" aria-label={label}>
		{#each weekdays as weekday (weekday)}
			<span class="py-1 text-center text-[10px] font-semibold text-white/35" aria-hidden="true">
				{weekday}
			</span>
		{/each}

		{#each days as day (day.iso)}
			{@const marked = markerSet.has(day.iso)}
			<button
				type="button"
				class={cx(
					'btn relative h-8 min-h-8 justify-center rounded-lg p-0 text-xs font-medium',
					value === day.iso
						? 'btn-primary'
						: marked
							? 'btn-ghost text-white'
							: day.inMonth
								? 'btn-ghost text-white/65'
								: 'btn-ghost text-white/20',
					day.iso === todayIso && value !== day.iso && 'ring-1 ring-white/20'
				)}
				aria-pressed={value === day.iso}
				aria-label={`${day.iso}${marked ? ', has a release' : ''}`}
				onclick={() => select(day.iso)}
			>
				{day.day}
				{#if marked}
					<span
						class="bg-signal-400 absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full"
						aria-hidden="true"
					></span>
				{/if}
			</button>
		{/each}
	</div>
</div>
