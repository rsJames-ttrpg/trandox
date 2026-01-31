<script lang="ts">
	import { bloodTestStore } from '$lib/stores/blood-tests.svelte';
	import { onMount } from 'svelte';
	import type { BloodTestReport } from '$lib/types/blood-test';
	import ExportModal from '$lib/components/ExportModal.svelte';

	let selectedReport = $state<BloodTestReport | null>(null);
	let showExportModal = $state(false);
	let reportsToExport = $state<BloodTestReport[]>([]);

	onMount(() => {
		bloodTestStore.initialize();
	});

	function openExportModal(reports: BloodTestReport[]) {
		reportsToExport = reports;
		showExportModal = true;
	}

	function closeExportModal() {
		showExportModal = false;
		reportsToExport = [];
	}

	function formatDate(date: Date): string {
		return new Intl.DateTimeFormat('en-GB', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		}).format(date);
	}

	function getStatusColor(status: 'normal' | 'low' | 'high'): string {
		switch (status) {
			case 'normal': return 'text-green-400 bg-green-500/10';
			case 'low': return 'text-blue-400 bg-blue-500/10';
			case 'high': return 'text-red-400 bg-red-500/10';
		}
	}

	function getStatusIcon(status: 'normal' | 'low' | 'high'): string {
		switch (status) {
			case 'normal': return 'M5 13l4 4L19 7';
			case 'low': return 'M19 14l-7 7m0 0l-7-7m7 7V3';
			case 'high': return 'M5 10l7-7m0 0l7 7m-7-7v18';
		}
	}

	function deleteReport(id: string) {
		if (confirm('Are you sure you want to delete this report?')) {
			bloodTestStore.removeReport(id);
			if (selectedReport?.id === id) {
				selectedReport = null;
			}
		}
	}

	function clearSelection() {
		selectedReport = null;
	}
</script>

<div class="mx-auto max-w-7xl overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
	<div class="mb-8">
		<h1 class="text-3xl font-bold">Results History</h1>
		<p class="mt-2 text-gray-400">View all your uploaded blood test results</p>
	</div>

	{#if bloodTestStore.reports.length === 0}
		<div class="rounded-xl border border-gray-800 bg-gray-800/50 p-8 text-center">
			<svg class="mx-auto h-16 w-16 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
			</svg>
			<h2 class="mt-4 text-xl font-semibold text-gray-300">No Results Stored</h2>
			<p class="mt-2 text-gray-500">Upload a blood test PDF to see your results here</p>
			<a
				href="/upload"
				class="mt-6 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-trans-pink to-trans-blue px-6 py-3 font-medium text-white transition-opacity hover:opacity-90"
			>
				Upload PDF
			</a>
		</div>
	{:else}
		<div class="grid gap-6 overflow-hidden lg:grid-cols-3">
			<!-- Reports List - hidden on mobile when a report is selected -->
			<div class="min-w-0 space-y-4 {selectedReport ? 'hidden lg:block' : ''}">
				<div class="flex items-center justify-between">
					<h2 class="text-lg font-semibold">Reports</h2>
					<button
						type="button"
						class="rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 text-sm font-medium text-gray-300 hover:bg-gray-700"
						onclick={() => openExportModal(bloodTestStore.reports)}
					>
						Export All
					</button>
				</div>
				{#each bloodTestStore.reports as report (report.id)}
					<button
						type="button"
						class="w-full overflow-hidden rounded-lg border p-4 text-left transition-colors
							{selectedReport?.id === report.id
								? 'border-trans-pink bg-trans-pink/10'
								: 'border-gray-800 bg-gray-800/30 hover:border-gray-700'}"
						onclick={() => selectedReport = report}
					>
						<p class="truncate font-medium" title={report.source}>{report.source}</p>
						<p class="mt-1 text-sm text-gray-400">{formatDate(report.date)}</p>
						<p class="mt-1 text-sm text-gray-500">{report.results.length} tests</p>
					</button>
				{/each}
			</div>

			<!-- Report Details - full width on mobile when selected -->
			<div class="{selectedReport ? 'block' : 'hidden lg:block'} min-w-0 lg:col-span-2">
				{#if selectedReport}
					<div class="overflow-hidden rounded-xl border border-gray-800 bg-gray-800/30 p-4 sm:p-6">
						<!-- Back button - mobile only -->
						<button
							type="button"
							class="mb-4 flex items-center gap-1 text-sm text-gray-400 hover:text-white lg:hidden"
							onclick={clearSelection}
						>
							<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
							</svg>
							Back to reports
						</button>

						<div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
							<div class="min-w-0">
								<h2 class="truncate text-lg font-semibold" title={selectedReport.source}>{selectedReport.source}</h2>
								<p class="text-sm text-gray-400">{formatDate(selectedReport.date)}</p>
							</div>
							<div class="flex gap-2">
								<button
									type="button"
									class="rounded-lg border border-gray-700 bg-gray-800 px-3 py-1.5 text-sm text-gray-300 hover:bg-gray-700"
									onclick={() => openExportModal([selectedReport!])}
								>
									Export
								</button>
								<button
									type="button"
									class="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-sm text-red-400 hover:bg-red-500/20"
									onclick={() => deleteReport(selectedReport!.id)}
								>
									Delete
								</button>
							</div>
						</div>

						<div class="space-y-6">
							{#each Object.entries(
								selectedReport.results.reduce((acc, result) => {
									const cat = result.category || 'Other';
									if (!acc[cat]) acc[cat] = [];
									acc[cat].push(result);
									return acc;
								}, {} as Record<string, typeof selectedReport.results>)
							) as [category, results] (category)}
								<div>
									<h3 class="mb-3 text-sm font-medium text-gray-400">{category}</h3>
									<div class="space-y-2">
										{#each results as result, idx (`${result.name}-${idx}`)}
											{@const status = bloodTestStore.getResultStatus(result)}
											{@const range = bloodTestStore.getReferenceRange(result.name)}
											<div class="flex items-center gap-2 overflow-hidden rounded-lg border border-gray-700 bg-gray-800/50 p-3 sm:gap-3">
												<div class="shrink-0 rounded-lg p-1.5 {getStatusColor(status)}">
													<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
														<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d={getStatusIcon(status)} />
													</svg>
												</div>
												<div class="min-w-0 flex-1">
													<p class="truncate font-medium capitalize">{result.name}</p>
													{#if range}
														<p class="truncate text-xs text-gray-500 sm:text-sm">
															{#if range.min === -Infinity}
																&lt;{range.max} {result.unit}
															{:else}
																{range.min} - {range.max} {result.unit}
															{/if}
														</p>
													{:else}
														<p class="text-xs text-gray-500 sm:text-sm">No range</p>
													{/if}
												</div>
												<div class="shrink-0 text-right">
													<p class="text-base font-semibold sm:text-lg">{result.value}</p>
													<p class="text-xs text-gray-500 sm:text-sm">{result.unit}</p>
												</div>
											</div>
										{/each}
									</div>
								</div>
							{/each}
						</div>
					</div>
				{:else}
					<div class="flex h-64 items-center justify-center rounded-xl border border-gray-800 bg-gray-800/30">
						<p class="text-gray-500">Select a report to view details</p>
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>

<ExportModal
	open={showExportModal}
	reports={reportsToExport}
	onclose={closeExportModal}
/>
