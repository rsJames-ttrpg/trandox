<script lang="ts">
	import { pwaInfo } from 'virtual:pwa-info';
	import { onMount, onDestroy } from 'svelte';

	let offlineReady = $state(false);
	let needRefresh = $state(false);
	let dismissed = $state(false);
	let updateServiceWorker: ((reload?: boolean) => Promise<void>) | undefined = $state();
	let unsubscribers: (() => void)[] = [];

	onMount(() => {
		if (pwaInfo) {
			registerSW();
		}
	});

	onDestroy(() => {
		unsubscribers.forEach((unsub) => unsub());
	});

	async function registerSW() {
		const { useRegisterSW } = await import('virtual:pwa-register/svelte');
		const {
			offlineReady: offlineStore,
			needRefresh: refreshStore,
			updateServiceWorker: update
		} = useRegisterSW({
			onRegisteredSW(swUrl: string, registration: ServiceWorkerRegistration | undefined) {
				console.log(`[PWA] Service worker registered: ${swUrl}`);
				if (registration) {
					setInterval(
						() => {
							registration.update();
						},
						60 * 60 * 1000
					);
				}
			},
			onRegisterError(error: Error) {
				console.error('[PWA] Service worker registration error:', error);
			}
		});

		updateServiceWorker = update;

		unsubscribers.push(
			offlineStore.subscribe((value: boolean) => {
				offlineReady = value;
			})
		);

		unsubscribers.push(
			refreshStore.subscribe((value: boolean) => {
				needRefresh = value;
				if (value) dismissed = false;
			})
		);
	}

	function close() {
		dismissed = true;
	}

	const visible = $derived((offlineReady || needRefresh) && !dismissed);
</script>

{#if visible}
	<div
		class="fixed bottom-20 left-4 right-4 z-50 rounded-lg border border-gray-700 bg-gray-800 p-4 shadow-lg sm:bottom-4 sm:left-auto sm:right-4 sm:w-96"
		role="alert"
	>
		<div class="flex items-start gap-3">
			<div class="flex-1">
				{#if needRefresh}
					<p class="font-medium text-white">New version available!</p>
					<p class="mt-1 text-sm text-gray-400">
						Version {__APP_VERSION__} is ready. Reload to update.
					</p>
				{:else}
					<p class="font-medium text-white">App ready for offline use</p>
					<p class="mt-1 text-sm text-gray-400">You can now use Trandox without internet.</p>
				{/if}
			</div>
			<button onclick={close} class="text-gray-400 hover:text-white" aria-label="Dismiss">
				<svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
						d="M6 18L18 6M6 6l12 12"
					/>
				</svg>
			</button>
		</div>
		{#if needRefresh}
			<div class="mt-3 flex gap-2">
				<button
					onclick={() => updateServiceWorker?.(true)}
					class="rounded-md bg-trans-pink px-3 py-1.5 text-sm font-medium text-gray-900 hover:bg-trans-pink/80"
				>
					Reload
				</button>
				<button onclick={close} class="rounded-md px-3 py-1.5 text-sm text-gray-400 hover:text-white">
					Later
				</button>
			</div>
		{/if}
	</div>
{/if}
