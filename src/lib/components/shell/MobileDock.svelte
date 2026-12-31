<!-- src/lib/components/shell/MobileDock.svelte -->
<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { favorites } from '#lib/features/favorites/state.svelte';
	import { isActivePath, primaryLinks } from '#lib/features/navigation/links';

	const pathname = $derived(page.url.pathname);
</script>

<nav
	class="bg-ink-950/92 fixed inset-x-0 bottom-0 z-40 border-t border-white/10 px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] shadow-[0_-12px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl lg:hidden"
	aria-label="Mobile navigation"
>
	<ul class="mx-auto grid max-w-lg grid-cols-4 gap-1">
		{#each primaryLinks as link (link.href)}
			{@const active = isActivePath(pathname, link.href)}
			<li>
				<a
					href={resolve(link.href)}
					aria-current={active ? 'page' : undefined}
					class="relative flex min-h-15 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition-colors {active
						? 'text-white'
						: 'text-white/55 hover:bg-white/[0.05] hover:text-white/85'}"
				>
					{#if active}
						<span
							class="bg-signal-400 absolute inset-x-4 top-0 h-0.5 rounded-full"
							aria-hidden="true"
						></span>
					{/if}
					<span
						class="relative grid size-8 place-items-center rounded-lg transition-colors {active
							? 'bg-signal-400/15 text-signal-300'
							: ''}"
					>
						<link.icon class="size-5" />
						{#if link.href === '/favorites' && favorites.count > 0}
							<span
								class="badge badge-error absolute -top-1 -right-1 min-w-4 border-0 px-1 text-[10px] font-bold"
								aria-hidden="true">{favorites.count}</span
							>
						{/if}
					</span>
					<span class="leading-none">{link.label}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>
