<!-- src/lib/components/shell/AppSidebar.svelte -->
<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import FluentDriveTrain24Regular from '~icons/fluent/drive-train-24-regular';
	import FluentPerson24Regular from '~icons/fluent/person-24-regular';
	import FluentSignOut24Regular from '~icons/fluent/sign-out-24-regular';
	import FluentStar24Regular from '~icons/fluent/star-24-regular';
	import FluentBranchFork24Regular from '~icons/fluent/branch-fork-24-regular';
	import FluentDataBar24Regular from '~icons/fluent/data-bar-vertical-24-regular';
	import { favorites } from '#lib/features/favorites/state.svelte';
	import { isActivePath, primaryLinks } from '#lib/features/navigation/links';

	interface Props {
		user: { isAdmin?: boolean; name?: string } | null;
	}

	let { user }: Props = $props();

	const pathname = $derived(page.url.pathname);
</script>

<aside
	class="bg-ink-950/70 sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-white/8 px-3 py-5 backdrop-blur-xl lg:flex"
	aria-label="Sidebar"
>
	<a
		href={resolve('/')}
		class="group flex items-center gap-2.5 px-2"
		aria-label="Station Atlas home"
	>
		<span
			class="bg-signal-400 text-ink-950 shadow-signal-500/25 grid size-9 place-items-center rounded-xl shadow-md transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-6"
		>
			<FluentDriveTrain24Regular class="size-5" />
		</span>
		<span class="text-base font-bold tracking-tight text-white">
			Station<span class="text-signal-400">Atlas</span>
		</span>
	</a>

	<nav class="menu menu-sm mt-6 w-full gap-0.5 p-0" aria-label="Main navigation">
		{#each primaryLinks as link (link.href)}
			{@const active = isActivePath(pathname, link.href)}
			<li>
				<a
					href={resolve(link.href)}
					aria-current={active ? 'page' : undefined}
					class={active ? 'menu-active' : ''}
				>
					<link.icon class="size-4" />
					{link.label}
					{#if link.href === '/favorites' && favorites.count > 0}
						<span class="badge badge-error badge-xs ml-auto">{favorites.count}</span>
					{/if}
				</a>
			</li>
		{/each}

		{#if user?.isAdmin}
			{@const pendingActive = isActivePath(pathname, '/pending')}
			<li>
				<a
					href={resolve('/(admin)/pending')}
					aria-current={pendingActive ? 'page' : undefined}
					class={pendingActive ? 'menu-active' : ''}
				>
					<FluentStar24Regular class="size-4" />
					Pending edits
				</a>
			</li>
			{@const insightsActive = isActivePath(pathname, '/insights')}
			<li>
				<a
					href={resolve('/(admin)/insights')}
					aria-current={insightsActive ? 'page' : undefined}
					class={insightsActive ? 'menu-active' : ''}
				>
					<FluentDataBar24Regular class="size-4" />
					Insights
				</a>
			</li>
		{/if}
	</nav>

	<div class="mt-auto space-y-3 border-t border-white/8 pt-4">
		{#if user}
			<div class="flex items-center gap-2.5 px-2">
				<div class="avatar avatar-placeholder">
					<div class="w-8 rounded-full bg-white/10 text-white/70">
						<span class="text-sm font-bold">{(user.name ?? '?').slice(0, 1)}</span>
					</div>
				</div>
				<div class="min-w-0">
					<p class="truncate text-sm font-semibold text-white">{user.name ?? 'Signed in'}</p>
					<p class="text-[11px] text-white/50">Account</p>
				</div>
				<form method="POST" action={resolve('/(authorized)/auth/logout')} class="ml-auto">
					<button
						type="submit"
						class="btn btn-ghost btn-sm btn-circle"
						aria-label="Sign out"
						title="Sign out"
					>
						<FluentSignOut24Regular class="size-4" />
					</button>
				</form>
			</div>
		{:else}
			<a href={resolve('/auth/login')} class="btn btn-outline btn-sm btn-block">
				<FluentPerson24Regular class="size-4" />
				Sign in
			</a>
		{/if}

		<div class="flex items-center justify-between px-2 text-[11px] text-white/55">
			<a
				href={resolve('/privacy-policy')}
				aria-current={pathname === '/privacy-policy' ? 'page' : undefined}
				class="inline-flex min-h-6 items-center transition-colors hover:text-white/70 {pathname ===
				'/privacy-policy'
					? 'text-white'
					: ''}"
			>
				Privacy
			</a>
			<a
				href="https://github.com/PXNX/station-sv"
				target="_blank"
				rel="noopener noreferrer"
				class="inline-flex min-h-6 items-center gap-1 transition-colors hover:text-white/70"
			>
				<FluentBranchFork24Regular class="size-3" />
				GitHub
			</a>
		</div>
	</div>
</aside>
