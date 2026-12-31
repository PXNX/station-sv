<!-- src/lib/components/shell/AppHeader.svelte -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import FluentPerson24Regular from '~icons/fluent/person-24-regular';
	import FluentSignOut24Regular from '~icons/fluent/sign-out-24-regular';
	import Brand from './Brand.svelte';
	import { adminLinks } from '#lib/features/navigation/links';

	interface Props {
		user: { isAdmin?: boolean; name?: string } | null;
	}

	let { user }: Props = $props();
</script>

<header
	class="bg-ink-950/85 sticky top-0 z-40 border-b border-white/8 shadow-lg shadow-black/20 backdrop-blur-xl lg:hidden"
>
	<div class="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6">
		<Brand compact />

		<div class="flex items-center gap-1.5">
			{#if user}
				<details class="dropdown dropdown-end">
					<summary
						class="avatar avatar-placeholder min-h-11 min-w-11 cursor-pointer list-none rounded-xl"
						aria-label="Account menu"
					>
						<div class="w-9 rounded-xl bg-white/10 text-white/80">
							<span class="text-sm font-bold">{(user.name ?? '?').slice(0, 1)}</span>
						</div>
					</summary>
					<ul
						class="menu dropdown-content bg-ink-800 rounded-box z-50 mt-2 w-60 border border-white/12 p-1.5 shadow-2xl"
					>
						<li class="menu-title pointer-events-none px-2 py-1.5">
							<span class="text-sm font-semibold text-white">{user.name ?? 'Signed in'}</span>
							<span class="text-[11px] text-white/45">
								{user.isAdmin ? 'Administrator' : 'Contributor'}
							</span>
						</li>
						{#if user.isAdmin}
							{#each adminLinks as link (link.href)}
								<li>
									<a href={resolve(link.href)}>
										<link.icon class="size-4" />
										{link.label}
									</a>
								</li>
							{/each}
							<li class="my-1 h-px bg-white/8"></li>
						{/if}
						<li>
							<button type="submit" form="header-logout">
								<FluentSignOut24Regular class="size-4" />
								Sign out
							</button>
						</li>
					</ul>
				</details>
				<form
					id="header-logout"
					method="POST"
					action={resolve('/(authorized)/auth/logout')}
					class="hidden"
				></form>
			{:else}
				<a href={resolve('/auth/login')} class="btn btn-ghost btn-sm gap-1.5 rounded-xl">
					<FluentPerson24Regular class="size-4" />
					Sign in
				</a>
			{/if}
		</div>
	</div>
</header>
