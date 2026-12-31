<!-- src/routes/(authorized)/station/[eva]/edit/+page.svelte -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { goto, beforeNavigate } from '$app/navigation';
	import { enhance } from '$app/forms';
	import FluentEmojiBed from '~icons/fluent-emoji/bed';
	import FluentEmojiHighVoltage from '~icons/fluent-emoji/high-voltage';
	import FluentEmojiToilet from '~icons/fluent-emoji/toilet';
	import FluentEmojiThreeOClock from '~icons/fluent-emoji/three-oclock';
	import FluentEmojiSatelliteAntenna from '~icons/fluent-emoji/satellite-antenna';
	import FluentEmojiInformation from '~icons/fluent-emoji/information';
	import Alert from '#lib/components/ui/Alert.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import Card from '#lib/components/ui/Card.svelte';
	import CheckboxField from '#lib/components/ui/CheckboxField.svelte';
	import ConfirmDialog from '#lib/components/ui/ConfirmDialog.svelte';
	import PageHeader from '#lib/components/ui/PageHeader.svelte';
	import BackButton from '#lib/components/shell/BackButton.svelte';
	import TextField from '#lib/components/ui/TextField.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form: actionData }: { data: PageData; form: ActionData } = $props();

	let isSubmitting = $state(false);
	let hasSubmitted = $state(false);
	let showUnsavedDialog = $state(false);
	let showConfirmSaveDialog = $state(false);
	let pendingNavigationUrl: string | null = null;
	let allowNavigation = $state(false);
	let formElement: HTMLFormElement;

	function normalize(value: unknown): string {
		return typeof value === 'string' ? value : (value ?? '').toString();
	}

	// The page is replaced after saving, so a one-time snapshot is enough.
	const station = untrack(() => data.station);
	const original = {
		has_warm_sleep: station.has_warm_sleep,
		sleep_notes: normalize(station.sleep_notes),
		has_outlets: station.has_outlets,
		outlet_notes: normalize(station.outlet_notes),
		has_toilets: station.has_toilets,
		toilet_notes: normalize(station.toilet_notes),
		toilets_open_at_night: station.toilets_open_at_night,
		is_open_24h: station.is_open_24h,
		opening_hours: normalize(station.opening_hours),
		has_wifi: station.has_wifi,
		wifi_has_limit: station.wifi_has_limit,
		wifi_notes: normalize(station.wifi_notes),
		additional_info: normalize(station.additional_info)
	};

	let form = $state({ ...original });

	const hasChanges = $derived(
		(Object.keys(form) as (keyof typeof form)[]).some((key) => form[key] !== original[key])
	);
	const buttonText = $derived(
		data.isAdmin
			? 'Save changes'
			: data.hasPendingEdit
				? 'Update pending edit'
				: 'Submit for review'
	);
	const dialogMessage = $derived(
		data.isAdmin
			? 'These changes will be applied to the station immediately.'
			: 'An administrator will review your changes before they are published.'
	);

	function goBack() {
		if (hasChanges && !hasSubmitted) {
			pendingNavigationUrl = `/station/${station.eva}`;
			showUnsavedDialog = true;
		} else {
			goto(`/station/${station.eva}`);
		}
	}

	function confirmLeave() {
		showUnsavedDialog = false;
		allowNavigation = true;
		const url = pendingNavigationUrl ?? '/';
		pendingNavigationUrl = null;
		goto(url);
	}

	beforeNavigate(({ cancel, to }) => {
		if (hasSubmitted || allowNavigation || isSubmitting) {
			allowNavigation = false;
			return;
		}
		if (hasChanges) {
			cancel();
			pendingNavigationUrl = to?.url.pathname || '/';
			showUnsavedDialog = true;
		}
	});

	function initiateSubmit() {
		if (hasChanges && !hasSubmitted) showConfirmSaveDialog = true;
	}

	function handleSubmit() {
		isSubmitting = true;
		allowNavigation = true;
		return async ({
			result,
			update
		}: {
			result: { type: string; location?: string };
			update: () => Promise<void>;
		}) => {
			await update();
			isSubmitting = false;
			if (result.type === 'success' || result.type === 'redirect') {
				hasSubmitted = true;
				goto(`/station/${station.eva}`);
			} else if (result.location) {
				hasSubmitted = true;
				goto(result.location);
			} else {
				// Keep the form editable after a failed save: re-enable the submit
				// button and the unsaved-changes guard.
				allowNavigation = false;
			}
		};
	}
</script>

<svelte:head>
	<title>Edit {station.name} · Station Atlas</title>
	<meta name="description" content="Suggest changes to the details for {station.name}." />
</svelte:head>

<div class="animate-fade-up mx-auto max-w-5xl">
	<BackButton onclick={goBack} label="Back to station" class="mb-5" />

	<PageHeader
		title="Edit station details"
		icon={FluentEmojiInformation}
		eyebrow={data.isAdmin ? 'Administrator' : 'Community contribution'}
		description="{station.name} · EVA {station.eva}. {data.isAdmin
			? 'Changes are applied immediately.'
			: 'Changes are reviewed before they go live.'}"
	/>

	{#if actionData?.error}
		<Alert tone="danger" class="mb-5">{actionData.error}</Alert>
	{/if}

	{#if !data.isAdmin}
		<Alert tone={data.hasPendingEdit ? 'warning' : 'info'} class="mb-5">
			<strong>{data.hasPendingEdit ? 'You have a pending edit.' : 'Changes need review.'}</strong>
			{data.hasPendingEdit
				? 'The form is pre-filled with your previously submitted values.'
				: 'An administrator will review your suggestions before they go live.'}
		</Alert>
	{/if}

	<form
		bind:this={formElement}
		method="POST"
		use:enhance={handleSubmit}
		class="grid gap-4 lg:grid-cols-2"
	>
		<Card title="Sleeping" icon={FluentEmojiBed}>
			<p class="mb-4 text-xs leading-relaxed text-white/45">
				Is there a warm, sheltered place to wait or rest?
			</p>
			<div class="space-y-4">
				<CheckboxField
					name="has_warm_sleep"
					label="Warm sleeping area available"
					bind:checked={form.has_warm_sleep}
				/>
				<TextField
					label="Sleep notes"
					name="sleep_notes"
					rows={3}
					placeholder="Bench locations, comfort, shelter…"
					bind:value={form.sleep_notes}
				/>
			</div>
		</Card>

		<Card title="Power outlets" icon={FluentEmojiHighVoltage}>
			<p class="mb-4 text-xs leading-relaxed text-white/45">
				Where can travellers charge a phone, laptop or power bank?
			</p>
			<div class="space-y-4">
				<CheckboxField
					name="has_outlets"
					label="Outlets available"
					bind:checked={form.has_outlets}
				/>
				<TextField
					label="Outlet notes"
					name="outlet_notes"
					rows={3}
					placeholder="Where they are, whether they work…"
					bind:value={form.outlet_notes}
				/>
			</div>
		</Card>

		<Card title="Toilets" icon={FluentEmojiToilet}>
			<p class="mb-4 text-xs leading-relaxed text-white/45">
				Are public toilets available, and can you use them at night?
			</p>
			<div class="space-y-4">
				<CheckboxField
					name="has_toilets"
					label="Toilets available"
					bind:checked={form.has_toilets}
				/>
				{#if form.has_toilets}
					<CheckboxField
						name="toilets_open_at_night"
						label="Open at night"
						bind:checked={form.toilets_open_at_night}
					/>
				{/if}
				<TextField
					label="Toilet notes"
					name="toilet_notes"
					rows={3}
					placeholder="Cleanliness, fees, accessibility…"
					bind:value={form.toilet_notes}
				/>
			</div>
		</Card>

		<Card title="Opening hours" icon={FluentEmojiThreeOClock}>
			<p class="mb-4 text-xs leading-relaxed text-white/45">
				Only mark 24/7 if you know the station itself stays open around the clock.
			</p>
			<div class="space-y-4">
				<CheckboxField name="is_open_24h" label="Open 24/7" bind:checked={form.is_open_24h} />
				<TextField
					label="Opening hours"
					name="opening_hours"
					placeholder="e.g. 04:00 – 01:00"
					bind:value={form.opening_hours}
				/>
			</div>
		</Card>

		<Card title="WiFi" icon={FluentEmojiSatelliteAntenna}>
			<p class="mb-4 text-xs leading-relaxed text-white/45">
				Is there a hotspot? Note the network name, limits or where it works best.
			</p>
			<div class="space-y-4">
				<CheckboxField name="has_wifi" label="WiFi available" bind:checked={form.has_wifi} />
				{#if form.has_wifi}
					<CheckboxField
						name="wifi_has_limit"
						label="Has a data limit"
						bind:checked={form.wifi_has_limit}
					/>
				{/if}
				<TextField
					label="WiFi notes"
					name="wifi_notes"
					rows={3}
					placeholder="Network name, daily limit, reliability…"
					bind:value={form.wifi_notes}
				/>
			</div>
		</Card>

		<Card title="Anything else" icon={FluentEmojiInformation} class="lg:col-span-2">
			<p class="mb-4 text-xs leading-relaxed text-white/45">
				Anything else a traveller should know — entrances, quiet spots, lockers or nearby services.
			</p>
			<TextField
				label="Additional information"
				name="additional_info"
				rows={4}
				placeholder="Anything else a traveler should know…"
				bind:value={form.additional_info}
			/>
		</Card>

		<div
			class="bg-ink-950/90 z-10 flex flex-col gap-3 rounded-2xl border border-white/12 p-4 shadow-2xl shadow-black/30 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between lg:sticky lg:bottom-4 lg:col-span-2"
		>
			<div class="flex items-center gap-2.5 text-xs text-white/55">
				<span
					class="size-2 shrink-0 rounded-full {hasChanges ? 'bg-signal-400' : 'bg-white/25'}"
					aria-hidden="true"
				></span>
				{hasChanges ? 'You have unsaved changes.' : 'No changes yet.'}
			</div>
			<div class="flex flex-wrap gap-2">
				<Button variant="ghost" size="sm" onclick={goBack}>Cancel</Button>
				<Button
					type="button"
					onclick={initiateSubmit}
					loading={isSubmitting}
					disabled={!hasChanges || hasSubmitted}
				>
					{buttonText}
				</Button>
			</div>
		</div>
	</form>
</div>

<ConfirmDialog
	bind:open={showUnsavedDialog}
	title="Leave without saving?"
	message="Your changes have not been saved yet."
	confirmLabel="Leave anyway"
	tone="danger"
	onconfirm={confirmLeave}
	oncancel={() => {
		pendingNavigationUrl = null;
	}}
/>

<ConfirmDialog
	bind:open={showConfirmSaveDialog}
	title={data.isAdmin ? 'Confirm changes' : 'Submit for review'}
	message={dialogMessage}
	confirmLabel={buttonText}
	onconfirm={() => formElement?.requestSubmit()}
/>
