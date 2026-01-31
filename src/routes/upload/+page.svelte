<script lang="ts">
	import { goto } from '$app/navigation';
	import { processBloodTestPDF } from '$lib/utils/pdf-parser';
	import { bloodTestStore } from '$lib/stores/blood-tests.svelte';
	import { onMount } from 'svelte';

	let isDragging = $state(false);
	let selectedFile = $state<File | null>(null);
	let isProcessing = $state(false);
	let error = $state<string | null>(null);
	let processedCount = $state<number | null>(null);

	onMount(() => {
		bloodTestStore.initialize();
	});

	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		isDragging = true;
	}

	function handleDragLeave() {
		isDragging = false;
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		isDragging = false;
		error = null;

		const files = event.dataTransfer?.files;
		if (files && files.length > 0) {
			const file = files[0];
			if (file.type === 'application/pdf') {
				selectedFile = file;
			} else {
				error = 'Please select a PDF file';
			}
		}
	}

	function handleFileSelect(event: Event) {
		const input = event.target as HTMLInputElement;
		error = null;
		if (input.files && input.files.length > 0) {
			selectedFile = input.files[0];
		}
	}

	async function processFile() {
		if (!selectedFile) return;

		isProcessing = true;
		error = null;

		try {
			const report = await processBloodTestPDF(selectedFile);

			if (report.results.length === 0) {
				error = 'No blood test results found in the PDF. The file format may not be supported.';
				isProcessing = false;
				return;
			}

			bloodTestStore.addReport(report);
			processedCount = report.results.length;

			// Navigate to results after short delay
			setTimeout(() => {
				goto('/results');
			}, 1500);
		} catch (err) {
			console.error('PDF processing error:', err);
			error = 'Failed to process the PDF. Please ensure it is a valid blood test report.';
		} finally {
			isProcessing = false;
		}
	}
</script>

<div class="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
	<div class="mb-8">
		<h1 class="text-3xl font-bold">Upload Blood Test</h1>
		<p class="mt-2 text-gray-400">Upload your Randox PDF to extract and view your results</p>
	</div>

	{#if error}
		<div class="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400">
			{error}
		</div>
	{/if}

	{#if processedCount !== null}
		<div class="mb-6 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-green-400">
			Successfully processed {processedCount} test results! Redirecting to results...
		</div>
	{/if}

	<div
		class="relative rounded-xl border-2 border-dashed p-12 text-center transition-colors
			{isDragging ? 'border-trans-pink bg-trans-pink/5' : 'border-gray-700 hover:border-gray-600'}"
		ondragover={handleDragOver}
		ondragleave={handleDragLeave}
		ondrop={handleDrop}
		role="region"
		aria-label="File upload area"
	>
		{#if selectedFile}
			<div class="space-y-4">
				<div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-trans-pink/10">
					<svg class="h-8 w-8 text-trans-pink" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
					</svg>
				</div>
				<div>
					<p class="text-lg font-medium">{selectedFile.name}</p>
					<p class="text-sm text-gray-500">{(selectedFile.size / 1024).toFixed(1)} KB</p>
				</div>
				<div class="flex justify-center gap-3">
					<button
						type="button"
						class="rounded-lg bg-gray-700 px-4 py-2 text-sm font-medium hover:bg-gray-600"
						onclick={() => { selectedFile = null; error = null; processedCount = null; }}
						disabled={isProcessing}
					>
						Remove
					</button>
					<button
						type="button"
						class="rounded-lg bg-gradient-to-r from-trans-pink to-trans-blue px-6 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
						onclick={processFile}
						disabled={isProcessing || processedCount !== null}
					>
						{#if isProcessing}
							<span class="inline-flex items-center gap-2">
								<svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
									<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
									<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
								</svg>
								Processing...
							</span>
						{:else}
							Process PDF
						{/if}
					</button>
				</div>
			</div>
		{:else}
			<svg class="mx-auto h-12 w-12 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
			</svg>
			<p class="mt-4 text-lg font-medium">Drop your PDF here</p>
			<p class="mt-1 text-sm text-gray-500">or click to browse</p>
			<label class="mt-4 inline-block cursor-pointer rounded-lg bg-gray-700 px-4 py-2 text-sm font-medium hover:bg-gray-600">
				Select File
				<input
					type="file"
					accept=".pdf,application/pdf"
					class="hidden"
					onchange={handleFileSelect}
				/>
			</label>
		{/if}
	</div>

	<div class="mt-8 rounded-xl border border-gray-800 bg-gray-800/30 p-6">
		<div class="flex items-center justify-between">
			<div>
				<h2 class="font-semibold">Reference Ranges</h2>
				<p class="mt-1 text-sm text-gray-400">
					Using <span class="font-medium text-trans-pink">
						{bloodTestStore.settings.hormoneProfile === 'transfeminine' ? 'Transfeminine (MTF)' :
						 bloodTestStore.settings.hormoneProfile === 'transmasculine' ? 'Transmasculine (FTM)' :
						 bloodTestStore.settings.hormoneProfile === 'custom' ? 'Custom' : 'Cisgender Female'}
					</span> reference ranges
				</p>
			</div>
			<a href="/settings" class="text-sm text-trans-pink hover:text-trans-pink/80">
				Change
			</a>
		</div>
	</div>

	<div class="mt-4 rounded-xl border border-gray-800 bg-gray-800/30 p-6">
		<h2 class="font-semibold">Privacy Notice</h2>
		<p class="mt-2 text-sm text-gray-400">
			Your blood test data is processed entirely on your device. No data is uploaded to any server.
			All results are stored locally in your browser and can be deleted at any time.
		</p>
	</div>
</div>
