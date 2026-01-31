<script lang="ts">
	import { bloodTestStore } from '$lib/stores/blood-tests.svelte';
	import { onMount } from 'svelte';
	import type { HormoneProfile } from '$lib/types/blood-test';
	import ExportModal from '$lib/components/ExportModal.svelte';

	let hormoneProfile = $state<HormoneProfile>('default');
	let customEstrogen = $state('');
	let customTestosterone = $state('');
	let saved = $state(false);
	let showExportModal = $state(false);

	const profiles: { value: HormoneProfile; label: string; description: string }[] = [
		{
			value: 'default',
			label: 'Default (Cisgender)',
			description: 'Standard reference ranges based on assigned sex'
		},
		{
			value: 'transfeminine',
			label: 'Transfeminine (MTF)',
			description: 'Reference ranges for feminizing hormone therapy'
		},
		{
			value: 'transmasculine',
			label: 'Transmasculine (FTM)',
			description: 'Reference ranges for masculinizing hormone therapy'
		},
		{
			value: 'custom',
			label: 'Custom Ranges',
			description: 'Set your own target ranges based on your care plan'
		}
	];

	onMount(() => {
		bloodTestStore.initialize();
		// Load current settings
		hormoneProfile = bloodTestStore.settings.hormoneProfile;
		const customRanges = bloodTestStore.settings.customRanges;
		if (customRanges.estradiol) {
			customEstrogen = `${customRanges.estradiol.min}-${customRanges.estradiol.max}`;
		}
		if (customRanges.testosterone) {
			customTestosterone = `${customRanges.testosterone.min}-${customRanges.testosterone.max}`;
		}
	});

	function parseRange(input: string): { min: number; max: number } | null {
		const match = input.match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
		if (match) {
			return { min: parseFloat(match[1]), max: parseFloat(match[2]) };
		}
		return null;
	}

	function handleSave() {
		bloodTestStore.setHormoneProfile(hormoneProfile);

		if (hormoneProfile === 'custom') {
			const estrogenRange = parseRange(customEstrogen);
			const testosteroneRange = parseRange(customTestosterone);

			bloodTestStore.setCustomRanges({
				estradiol: estrogenRange ? { ...estrogenRange, unit: 'pg/mL' } : undefined,
				testosterone: testosteroneRange ? { ...testosteroneRange, unit: 'ng/dL' } : undefined
			});
		}

		saved = true;
		setTimeout(() => saved = false, 2000);
	}

	function handleClearData() {
		if (confirm('Are you sure you want to delete all stored blood test data? This cannot be undone.')) {
			bloodTestStore.clearAllData();
			hormoneProfile = 'default';
			customEstrogen = '';
			customTestosterone = '';
		}
	}
</script>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
	<div class="mb-8">
		<h1 class="text-3xl font-bold">Settings</h1>
		<p class="mt-2 text-gray-400">Configure your reference ranges and preferences</p>
	</div>

	<div class="space-y-6">
		<section class="rounded-xl border border-gray-800 bg-gray-800/30 p-6">
			<h2 class="text-lg font-semibold">Hormone Profile</h2>
			<p class="mt-1 text-sm text-gray-400">
				Select a profile to use appropriate reference ranges for your hormone levels
			</p>

			<div class="mt-4 space-y-3">
				{#each profiles as profile (profile.value)}
					<label class="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-700 p-4 transition-colors hover:border-gray-600 has-[:checked]:border-trans-pink has-[:checked]:bg-trans-pink/5">
						<input
							type="radio"
							name="hormoneProfile"
							value={profile.value}
							bind:group={hormoneProfile}
							class="mt-0.5 text-trans-pink focus:ring-trans-pink"
						/>
						<div>
							<p class="font-medium">{profile.label}</p>
							<p class="text-sm text-gray-400">{profile.description}</p>
						</div>
					</label>
				{/each}
			</div>

			{#if hormoneProfile === 'custom'}
				<div class="mt-4 space-y-4 rounded-lg border border-gray-700 bg-gray-800/50 p-4">
					<div>
						<label for="customEstrogen" class="block text-sm font-medium">
							Target Estradiol Range (pg/mL)
						</label>
						<input
							id="customEstrogen"
							type="text"
							bind:value={customEstrogen}
							placeholder="e.g., 100-200"
							class="mt-1 w-full rounded-lg border-gray-700 bg-gray-900 text-sm"
						/>
					</div>
					<div>
						<label for="customTestosterone" class="block text-sm font-medium">
							Target Testosterone Range (ng/dL)
						</label>
						<input
							id="customTestosterone"
							type="text"
							bind:value={customTestosterone}
							placeholder="e.g., 15-50"
							class="mt-1 w-full rounded-lg border-gray-700 bg-gray-900 text-sm"
						/>
					</div>
				</div>
			{/if}
		</section>

		<section class="rounded-xl border border-gray-800 bg-gray-800/30 p-6">
			<h2 class="text-lg font-semibold">Data Management</h2>
			<p class="mt-1 text-sm text-gray-400">
				All your data is stored locally on this device
			</p>

			<div class="mt-4 flex flex-wrap gap-3">
				<button
					type="button"
					class="rounded-lg border border-gray-700 bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
					onclick={() => showExportModal = true}
					disabled={bloodTestStore.reports.length === 0}
				>
					Export All Data
				</button>
				<button
					type="button"
					class="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/20"
					onclick={handleClearData}
				>
					Delete All Data
				</button>
			</div>
		</section>

		<div class="flex items-center justify-end gap-4">
			{#if saved}
				<span class="text-sm text-green-400">Settings saved!</span>
			{/if}
			<button
				type="button"
				class="rounded-lg bg-gradient-to-r from-trans-pink to-trans-blue px-6 py-2 font-medium hover:opacity-90"
				onclick={handleSave}
			>
				Save Settings
			</button>
		</div>
	</div>
</div>

<ExportModal
	open={showExportModal}
	reports={bloodTestStore.reports}
	onclose={() => showExportModal = false}
/>
