<script lang="ts">
	import { browser } from '$app/environment';

	function retry() {
		if (browser) {
			window.location.reload();
		}
	}
</script>

<svelte:head>
	<title>Offline - Trandox</title>
</svelte:head>

<div class="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
	<div class="mb-6 rounded-full bg-gray-800 p-6">
		<svg class="h-16 w-16 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
			<path
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="1.5"
				d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a5 5 0 01-1.414-3.536 5 5 0 011.414-3.536m0 0L5.636 5.636m0 0L3 3"
			/>
		</svg>
	</div>

	<h1 class="mb-2 text-2xl font-bold text-white">You're offline</h1>
	<p class="mb-6 max-w-md text-gray-400">
		It looks like you've lost your internet connection. Some features may not be available until
		you're back online.
	</p>

	<button
		onclick={retry}
		class="rounded-lg bg-trans-pink px-6 py-2 font-medium text-gray-900 hover:bg-trans-pink/80"
	>
		Try again
	</button>

	<p class="mt-8 text-sm text-gray-500">Version {__APP_VERSION__}</p>
</div>
