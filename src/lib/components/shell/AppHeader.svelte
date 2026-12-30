<!-- src/lib/components/shell/AppHeader.svelte -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import FluentDriveTrain24Regular from '~icons/fluent/drive-train-24-regular';
	import FluentPerson24Regular from '~icons/fluent/person-24-regular';
	import FluentSignOut24Regular from '~icons/fluent/sign-out-24-regular';
	import FluentStar24Regular from '~icons/fluent/star-24-regular';
	import FluentDataBar24Regular from '~icons/fluent/data-bar-vertical-24-regular';

	interface Props {
		user: { isAdmin?: boolean; name?: string } | null;
	}

	let { user }: Props = $props();
</script>

<!-- Compact top bar for phones and tablets; desktop navigation lives in AppSidebar. -->
<header
	class="bg-ink-950/85 sticky top-0 z-40 border-b border-white/8 shadow-lg shadow-black/20 backdrop-blur-xl lg:hidden"
>
	<div class="navbar min-h-14 px-4 sm:px-6 lg:px-8">
		<a href={resolve('/')} class="group flex items-center gap-2.5" aria-label="Station Atlas home">
			<span
				class="bg-signal-400 text-ink-950 shadow-signal-500/25 grid size-8 place-items-center rounded-lg shadow-md transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-6"
			>
				<FluentDriveTrain24Regular class="size-4.5" />
			</span>
			<span class="text-sm font-bold tracking-tight text-white">
				Station<span class="text-signal-400">Atlas</span>
			</span>
		</a>

		<div class="ml-auto flex items-center gap-1">
			{#if user}
				<details class="dropdown dropdown-end">
					<summary class="btn btn-ghost btn-sm btn-circle" aria-label="Account menu">
						<FluentPerson24Regular class="size-5" />
					</summary>
					<ul
						class="menu dropdown-content bg-ink-800 rounded-box z-50 mt-2 w-52 border border-white/10 p-1.5 shadow-2xl"
					>
						{#if user.isAdmin}
							<li>
								<a href={resolve('/(admin)/pending')}>
									<FluentStar24Regular class="size-4" />
									Pending edits
								</a>
							</li>
							<li>
								<a href={resolve('/(admin)/insights')}>
									<FluentDataBar24Regular class="size-4" />
									Insights
								</a>
							</li>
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
				<a href={resolve('/auth/login')} class="btn btn-ghost btn-sm gap-1.5">
					<FluentPerson24Regular class="size-4" />
					Sign in
				</a>
			{/if}
		</div>
	</div>
</header>
