<script lang="ts">
	import type { BloodTestReport } from '$lib/types/blood-test';
	import { bloodTestStore } from '$lib/stores/blood-tests.svelte';
	import { exportReports, downloadExport, exportWithEncryption } from '$lib/utils/export';

	interface Props {
		open: boolean;
		reports: BloodTestReport[];
		onclose: () => void;
	}

	let { open, reports, onclose }: Props = $props();

	let includeRanges = $state(true);
	let enableEncryption = $state(false);
	let password = $state('');
	let passwordConfirm = $state('');
	let isExporting = $state(false);
	let error = $state('');

	function resetForm() {
		includeRanges = true;
		enableEncryption = false;
		password = '';
		passwordConfirm = '';
		error = '';
	}

	function handleClose() {
		resetForm();
		onclose();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			handleClose();
		}
	}

	function handleBackdropClick(event: MouseEvent) {
		if (event.target === event.currentTarget) {
			handleClose();
		}
	}

	async function handleExport() {
		error = '';

		if (enableEncryption) {
			if (!password) {
				error = 'Please enter a password';
				return;
			}
			if (password !== passwordConfirm) {
				error = 'Passwords do not match';
				return;
			}
			if (password.length < 8) {
				error = 'Password must be at least 8 characters';
				return;
			}
		}

		isExporting = true;

		try {
			const exportData = exportReports({
				reports,
				profile: bloodTestStore.settings.hormoneProfile,
				includeRanges,
				getReferenceRange: bloodTestStore.getReferenceRange,
				getResultStatus: bloodTestStore.getResultStatus
			});

			if (enableEncryption) {
				const encrypted = await exportWithEncryption(exportData, password);
				downloadExport(encrypted, true);
			} else {
				downloadExport(exportData, false);
			}

			handleClose();
		} catch (err) {
			error = 'Failed to export. Please try again.';
			console.error('Export error:', err);
		} finally {
			isExporting = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
		onclick={handleBackdropClick}
		role="dialog"
		aria-modal="true"
		aria-labelledby="export-modal-title"
		tabindex="-1"
	>
		<div class="mx-4 w-full max-w-md rounded-xl border border-gray-800 bg-gray-900 p-6 shadow-xl">
			<div class="mb-6">
				<h2 id="export-modal-title" class="text-lg font-semibold">Export Reports</h2>
				<p class="mt-1 text-sm text-gray-400">
					{reports.length === 1
						? 'Export 1 report'
						: `Export ${reports.length} reports`}
				</p>
			</div>

			<div class="space-y-4">
				<label class="flex cursor-pointer items-center gap-3">
					<input
						type="checkbox"
						bind:checked={includeRanges}
						class="h-4 w-4 rounded border-gray-700 bg-gray-800 text-trans-pink focus:ring-trans-pink focus:ring-offset-gray-900"
					/>
					<div>
						<span class="text-sm font-medium">Include reference ranges</span>
						<p class="text-xs text-gray-500">Add range and status data for each result</p>
					</div>
				</label>

				<label class="flex cursor-pointer items-center gap-3">
					<input
						type="checkbox"
						bind:checked={enableEncryption}
						class="h-4 w-4 rounded border-gray-700 bg-gray-800 text-trans-pink focus:ring-trans-pink focus:ring-offset-gray-900"
					/>
					<div>
						<span class="text-sm font-medium">Encrypt with password</span>
						<p class="text-xs text-gray-500">AES-256 encryption for secure storage</p>
					</div>
				</label>

				{#if enableEncryption}
					<div class="space-y-3 rounded-lg border border-gray-800 bg-gray-800/30 p-4">
						<div>
							<label for="export-password" class="mb-1.5 block text-sm font-medium">
								Password
							</label>
							<input
								id="export-password"
								type="password"
								bind:value={password}
								placeholder="Enter password (min. 8 characters)"
								class="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm placeholder-gray-500 focus:border-trans-pink focus:outline-none focus:ring-1 focus:ring-trans-pink"
							/>
						</div>
						<div>
							<label for="export-password-confirm" class="mb-1.5 block text-sm font-medium">
								Confirm password
							</label>
							<input
								id="export-password-confirm"
								type="password"
								bind:value={passwordConfirm}
								placeholder="Re-enter password"
								class="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm placeholder-gray-500 focus:border-trans-pink focus:outline-none focus:ring-1 focus:ring-trans-pink"
							/>
						</div>
					</div>
				{/if}

				{#if error}
					<div class="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
						{error}
					</div>
				{/if}
			</div>

			<div class="mt-6 flex gap-3">
				<button
					type="button"
					onclick={handleClose}
					class="flex-1 rounded-lg border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm font-medium text-gray-300 hover:bg-gray-700"
				>
					Cancel
				</button>
				<button
					type="button"
					onclick={handleExport}
					disabled={isExporting}
					class="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-trans-pink to-trans-blue px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{#if isExporting}
						<svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
							<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
							<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
						</svg>
						Exporting...
					{:else}
						Export
					{/if}
				</button>
			</div>
		</div>
	</div>
{/if}
