<!-- src/lib/components/shell/AppSidebar.svelte -->
<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import FluentPerson24Regular from '~icons/fluent/person-24-regular';
	import FluentSignOut24Regular from '~icons/fluent/sign-out-24-regular';
	import FluentBranchFork24Regular from '~icons/fluent/branch-fork-24-regular';
	import Brand from './Brand.svelte';
	import { favorites } from '#lib/features/favorites/state.svelte';
	import {
		adminLinks,
		exploreLinks,
		infoLinks,
		isActivePath
	} from '#lib/features/navigation/links';

	interface Props {
		user: { isAdmin?: boolean; name?: string } | null;
	}

	let { user }: Props = $props();

	const pathname = $derived(page.url.pathname);
</script>

<aside
	class="bg-ink-950/75 sticky top-0 hidden h-dvh w-68 shrink-0 flex-col border-r border-white/8 px-4 py-5 backdrop-blur-xl lg:flex"
	aria-label="Sidebar"
>
	<div class="px-1">
		<Brand />
	</div>

	<nav class="mt-8 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto" aria-label="Main navigation">
		<div>
			<p class="eyebrow mb-2 px-3">Explore</p>
			<ul class="space-y-1">
				{#each exploreLinks as link (link.href)}
					{@const active = isActivePath(pathname, link.href)}
					<li>
						<a
							href={resolve(link.href)}
							aria-current={active ? 'page' : undefined}
							class="group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors {active
								? 'bg-white/[0.08] text-white shadow-sm ring-1 ring-white/10'
								: 'text-white/60 hover:bg-white/[0.05] hover:text-white'}"
						>
							{#if active}
								<span
									class="bg-signal-400 absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-full"
									aria-hidden="true"
								></span>
							{/if}
							<span
								class="grid size-8 shrink-0 place-items-center rounded-lg transition-colors {active
									? 'bg-signal-400/15 text-signal-300'
									: 'bg-white/[0.04] text-white/55 group-hover:text-white'}"
							>
								<link.icon class="size-4" />
							</span>
							<span class="flex min-w-0 flex-col">
								<span>{link.label}</span>
								<span class="text-[11px] font-normal text-white/45">{link.description}</span>
							</span>
							{#if link.href === '/favorites' && favorites.count > 0}
								<span
									class="bg-signal-400/15 text-signal-300 ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold"
									>{favorites.count}</span
								>
							{/if}
						</a>
					</li>
				{/each}
			</ul>
		</div>

		<div>
			<p class="eyebrow mb-2 px-3">Project</p>
			<ul class="space-y-1">
				{#each infoLinks as link (link.href)}
					{@const active = isActivePath(pathname, link.href)}
					<li>
						<a
							href={resolve(link.href)}
							aria-current={active ? 'page' : undefined}
							class="group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors {active
								? 'bg-white/[0.08] text-white shadow-sm ring-1 ring-white/10'
								: 'text-white/60 hover:bg-white/[0.05] hover:text-white'}"
						>
							{#if active}
								<span
									class="bg-signal-400 absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-full"
									aria-hidden="true"
								></span>
							{/if}
							<span
								class="grid size-8 shrink-0 place-items-center rounded-lg transition-colors {active
									? 'bg-signal-400/15 text-signal-300'
									: 'bg-white/[0.04] text-white/55 group-hover:text-white'}"
							>
								<link.icon class="size-4" />
							</span>
							<span>{link.label}</span>
						</a>
					</li>
				{/each}
			</ul>
		</div>

		{#if user?.isAdmin}
			<div>
				<p class="eyebrow mb-2 px-3">Admin</p>
				<ul class="space-y-1">
					{#each adminLinks as link (link.href)}
						{@const active = isActivePath(pathname, link.match)}
						<li>
							<a
								href={resolve(link.href)}
								aria-current={active ? 'page' : undefined}
								class="group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors {active
									? 'bg-white/[0.08] text-white shadow-sm ring-1 ring-white/10'
									: 'text-white/60 hover:bg-white/[0.05] hover:text-white'}"
							>
								{#if active}
									<span
										class="bg-signal-400 absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-full"
										aria-hidden="true"
									></span>
								{/if}
								<span
									class="grid size-8 shrink-0 place-items-center rounded-lg transition-colors {active
										? 'bg-signal-400/15 text-signal-300'
										: 'bg-white/[0.04] text-white/55 group-hover:text-white'}"
								>
									<link.icon class="size-4" />
								</span>
								<span class="flex min-w-0 flex-col">
									<span>{link.label}</span>
									<span class="text-[11px] font-normal text-white/45">{link.description}</span>
								</span>
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</nav>

	<div class="mt-6 space-y-4">
		{#if user}
			<div class="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3">
				<div class="avatar avatar-placeholder">
					<div class="w-9 rounded-xl bg-white/10 text-white/80">
						<span class="text-sm font-bold">{(user.name ?? '?').slice(0, 1)}</span>
					</div>
				</div>
				<div class="min-w-0 flex-1">
					<p class="truncate text-sm font-semibold text-white">{user.name ?? 'Signed in'}</p>
					<p class="text-[11px] text-white/45">{user.isAdmin ? 'Administrator' : 'Contributor'}</p>
				</div>
				<form method="POST" action={resolve('/(authorized)/auth/logout')}>
					<button
						type="submit"
						class="grid size-10 place-items-center rounded-xl text-white/55 transition-colors hover:bg-white/8 hover:text-white"
						aria-label="Sign out"
						title="Sign out"
					>
						<FluentSignOut24Regular class="size-4" />
					</button>
				</form>
			</div>
		{:else}
			<a href={resolve('/auth/login')} class="btn btn-outline btn-sm btn-block rounded-xl">
				<FluentPerson24Regular class="size-4" />
				Sign in
			</a>
		{/if}

		<div class="flex items-center justify-between px-1 text-[11px] text-white/50">
			<a
				href={resolve('/privacy-policy')}
				aria-current={pathname === '/privacy-policy' ? 'page' : undefined}
				class="inline-flex min-h-8 items-center transition-colors hover:text-white/75 {pathname ===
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
				class="inline-flex min-h-8 items-center gap-1.5 transition-colors hover:text-white/75"
			>
				<FluentBranchFork24Regular class="size-3.5" />
				GitHub
			</a>
		</div>
	</div>
</aside>
