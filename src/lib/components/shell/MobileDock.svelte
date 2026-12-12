<!-- src/lib/components/shell/MobileDock.svelte -->
<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { favorites } from '#lib/features/favorites/state.svelte';
	import { isActivePath, primaryLinks } from '#lib/features/navigation/links';

	const pathname = $derived(page.url.pathname);
</script>

<nav class="dock dock-sm z-40 border-t border-white/8 lg:hidden" aria-label="Mobile navigation">
	{#each primaryLinks as link (link.href)}
		{@const active = isActivePath(pathname, link.href)}
		<a
			href={resolve(link.href)}
			aria-current={active ? 'page' : undefined}
			class={active ? 'dock-active' : 'text-white/50'}
		>
			<link.icon class="size-5" />
			<span class="dock-label">
				{link.label}
				{#if link.href === '/favorites' && favorites.count > 0}
					<span class="badge badge-error badge-xs">{favorites.count}</span>
				{/if}
			</span>
		</a>
	{/each}
</nav>
