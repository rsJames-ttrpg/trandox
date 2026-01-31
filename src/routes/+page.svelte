<script lang="ts">
	import { bloodTestStore } from '$lib/stores/blood-tests.svelte';
	import { BLOOD_TEST_CATEGORIES } from '$lib/types/blood-test';
	import BloodTestTimeChart from '$lib/components/BloodTestTimeChart.svelte';
	import { onMount } from 'svelte';

	onMount(() => {
		bloodTestStore.initialize();
	});

	function formatDate(date: Date): string {
		return new Intl.DateTimeFormat('en-GB', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		}).format(date);
	}

	// Get hormone tests that have data (prioritize these for charts)
	function getHormoneTestsWithData(): string[] {
		const hormoneTests = BLOOD_TEST_CATEGORIES['Hormones'] || [];
		const trackedTests = bloodTestStore.getTrackedTestNames();
		return hormoneTests.filter((test) => trackedTests.includes(test));
	}
</script>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
	<div class="mb-8">
		<h1 class="text-3xl font-bold">Dashboard</h1>
		<p class="mt-2 text-gray-400">View your blood test results at a glance</p>
	</div>

	{#if !bloodTestStore.latestReport}
		<div class="mb-8 rounded-xl border border-gray-800 bg-gray-800/50 p-8 text-center">
			<svg class="mx-auto h-16 w-16 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
			</svg>
			<h2 class="mt-4 text-xl font-semibold text-gray-300">No Results Yet</h2>
			<p class="mt-2 text-gray-500">Upload your first blood test PDF to get started</p>
			<a
				href="/upload"
				class="mt-6 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-trans-pink to-trans-blue px-6 py-3 font-medium text-white transition-opacity hover:opacity-90"
			>
				<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
				</svg>
				Upload PDF
			</a>
		</div>
	{/if}

	<div class="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
		<div class="rounded-xl border border-gray-800 bg-gray-800/30 p-6">
			<div class="flex items-center gap-3">
				<div class="rounded-lg bg-green-500/10 p-2">
					<svg class="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
					</svg>
				</div>
				<div>
					<p class="text-sm text-gray-500">Normal Range</p>
					<p class="text-2xl font-bold">{bloodTestStore.stats.normal || '--'}</p>
				</div>
			</div>
		</div>

		{#if bloodTestStore.stats.attention > 0}
			<div class="rounded-xl border border-gray-800 bg-gray-800/30 p-6">
				<div class="flex items-center gap-3">
					<div class="rounded-lg bg-yellow-500/10 p-2">
						<svg class="h-6 w-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
						</svg>
					</div>
					<div>
						<p class="text-sm text-gray-500">Attention Needed</p>
						<p class="text-2xl font-bold">{bloodTestStore.stats.attention}</p>
					</div>
				</div>
			</div>
		{/if}

		<div class="rounded-xl border border-gray-800 bg-gray-800/30 p-6">
			<div class="flex items-center gap-3">
				<div class="rounded-lg bg-trans-blue/10 p-2">
					<svg class="h-6 w-6 text-trans-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
					</svg>
				</div>
				<div>
					<p class="text-sm text-gray-500">Total Tests</p>
					<p class="text-2xl font-bold">{bloodTestStore.stats.total || 0}</p>
				</div>
			</div>
		</div>
	</div>

	{#if bloodTestStore.latestReport}
		{@const hormoneTests = getHormoneTestsWithData()}

		{#if hormoneTests.length > 0}
			<div class="mb-8">
				<div class="mb-4 flex items-center justify-between">
					<h2 class="text-lg font-semibold">Hormone Trends</h2>
					<span class="text-sm text-gray-500">{bloodTestStore.reports.length} report{bloodTestStore.reports.length === 1 ? '' : 's'}</span>
				</div>
				<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{#each hormoneTests as testName (testName)}
						{@const history = bloodTestStore.getTestHistory(testName)}
						{@const range = bloodTestStore.getReferenceRange(testName)}
						<BloodTestTimeChart
							{testName}
							dataPoints={history}
							{range}
							unit={range?.unit ?? ''}
						/>
					{/each}
				</div>
			</div>
		{/if}

		<div class="rounded-xl border border-gray-800 bg-gray-800/30 p-6">
			<div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div class="min-w-0 flex-1">
					<h2 class="text-lg font-semibold">Latest Results</h2>
					<p class="truncate text-sm text-gray-400" title="{bloodTestStore.latestReport.source} - {formatDate(bloodTestStore.latestReport.date)}">
						{bloodTestStore.latestReport.source} - {formatDate(bloodTestStore.latestReport.date)}
					</p>
				</div>
				<a
					href="/results"
					class="shrink-0 text-sm text-trans-pink hover:text-trans-pink/80"
				>
					View all results
				</a>
			</div>

			<a
				href="/results"
				class="block text-center text-sm text-gray-400 hover:text-white"
			>
				View {bloodTestStore.latestReport.results.length} results
			</a>
		</div>
	{/if}
</div>
