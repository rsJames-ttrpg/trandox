<script lang="ts">
	import { DEFAULT_REFERENCE_RANGES, BLOOD_TEST_CATEGORIES } from '$lib/types/blood-test';
	import type { HormoneProfile } from '$lib/types/blood-test';

	type ProfileKey = Exclude<HormoneProfile, 'custom'>;

	const profiles: { key: ProfileKey; label: string; description: string }[] = [
		{
			key: 'default',
			label: 'Default (Cisgender Female)',
			description: 'Standard reference ranges for cisgender females in follicular phase'
		},
		{
			key: 'transfeminine',
			label: 'Transfeminine (MTF HRT)',
			description: 'Target ranges for feminizing hormone therapy per Endocrine Society guidelines'
		},
		{
			key: 'transmasculine',
			label: 'Transmasculine (FTM HRT)',
			description: 'Target ranges for masculinizing hormone therapy per Endocrine Society guidelines'
		}
	];

	function formatRange(min: number, max: number): string {
		if (min === -Infinity) {
			return `< ${max}`;
		}
		return `${min} - ${max}`;
	}

	function getTestDisplayName(name: string): string {
		const names: Record<string, string> = {
			estradiol: 'Estradiol (E2)',
			testosterone: 'Testosterone (T)',
			freetestosterone: 'Free Testosterone',
			fsh: 'FSH',
			lh: 'LH',
			progesterone: 'Progesterone',
			prolactin: 'Prolactin',
			shbg: 'SHBG',
			fai: 'Free Androgen Index',
			albumin: 'Albumin',
			hemoglobin: 'Hemoglobin',
			hematocrit: 'Hematocrit',
			tsh: 'TSH',
			potassium: 'Potassium'
		};
		return names[name] || name.charAt(0).toUpperCase() + name.slice(1);
	}

	function getCategoryForTest(testName: string): string {
		for (const [category, tests] of Object.entries(BLOOD_TEST_CATEGORIES)) {
			if (tests.includes(testName)) return category;
		}
		return 'Other';
	}

	function getTestsByCategory(profile: ProfileKey): Record<string, Array<{ name: string; min: number; max: number; unit: string }>> {
		const ranges = DEFAULT_REFERENCE_RANGES[profile];
		const byCategory: Record<string, Array<{ name: string; min: number; max: number; unit: string }>> = {};

		for (const [name, range] of Object.entries(ranges)) {
			const category = getCategoryForTest(name);
			if (!byCategory[category]) {
				byCategory[category] = [];
			}
			byCategory[category].push({
				name,
				min: range.min,
				max: range.max,
				unit: range.unit
			});
		}

		return byCategory;
	}

	let selectedProfile = $state<ProfileKey>('transfeminine');
	let testsByCategory = $derived(getTestsByCategory(selectedProfile));

	const references = [
		{
			title: 'Endocrine Society Clinical Practice Guideline',
			description: 'Endocrine Treatment of Gender-Dysphoric/Gender-Incongruent Persons (2017)',
			url: 'https://academic.oup.com/jcem/article/102/11/3869/4157558',
			notes: 'Primary source for transfeminine and transmasculine target hormone ranges. Recommends maintaining estradiol at 100-200 pg/mL and testosterone <50 ng/dL for transfeminine individuals.'
		},
		{
			title: 'WPATH Standards of Care (SOC-8)',
			description: 'World Professional Association for Transgender Health Standards of Care, Version 8 (2022)',
			url: 'https://www.tandfonline.com/doi/full/10.1080/26895269.2022.2100644',
			notes: 'Comprehensive guidelines covering all aspects of transgender healthcare including hormone therapy monitoring.'
		},
		{
			title: 'NHS Gender Dysphoria Guidelines',
			description: 'NHS England service specification for gender identity services',
			url: 'https://www.england.nhs.uk/commissioning/spec-services/npc-crg/gender-dysphoria-clinical-programme/',
			notes: 'UK-specific guidance for hormone therapy in gender-affirming care.'
		},
		{
			title: 'Randox Health Reference Ranges',
			description: 'Laboratory reference intervals used by Randox Health for hormone panels',
			url: 'https://www.randoxhealth.com/',
			notes: 'Source for default cisgender reference ranges. Uses pmol/L for estradiol and nmol/L for testosterone (SI units common in UK labs).'
		},
		{
			title: 'British Menopause Society Tools',
			description: 'Hormone level interpretation guidance',
			url: 'https://thebms.org.uk/publications/tools-for-clinicians/',
			notes: 'Additional context for interpreting hormone levels in various clinical scenarios.'
		}
	];

	const unitConversions = [
		{
			hormone: 'Estradiol',
			conversions: [
				{ from: 'pmol/L', to: 'pg/mL', factor: '÷ 3.671', example: '367 pmol/L = 100 pg/mL' },
				{ from: 'pg/mL', to: 'pmol/L', factor: '× 3.671', example: '200 pg/mL = 734 pmol/L' }
			]
		},
		{
			hormone: 'Testosterone',
			conversions: [
				{ from: 'nmol/L', to: 'ng/dL', factor: '× 28.84', example: '1.7 nmol/L = 49 ng/dL' },
				{ from: 'ng/dL', to: 'nmol/L', factor: '÷ 28.84', example: '50 ng/dL = 1.73 nmol/L' }
			]
		}
	];
</script>

<div class="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
	<div class="mb-8">
		<h1 class="text-3xl font-bold">Reference Ranges</h1>
		<p class="mt-2 text-gray-400">
			Evidence-based target ranges for hormone therapy monitoring
		</p>
	</div>

	<!-- Profile selector -->
	<section class="mb-8 rounded-xl border border-gray-800 bg-gray-800/30 p-6">
		<h2 class="text-lg font-semibold">Select Profile</h2>
		<div class="mt-4 flex flex-wrap gap-2">
			{#each profiles as profile (profile.key)}
				<button
					type="button"
					class="rounded-lg border px-4 py-2 text-sm font-medium transition-colors
						{selectedProfile === profile.key
							? 'border-trans-pink bg-trans-pink/10 text-trans-pink'
							: 'border-gray-700 text-gray-400 hover:border-gray-600 hover:text-white'}"
					onclick={() => selectedProfile = profile.key}
				>
					{profile.label}
				</button>
			{/each}
		</div>
		<p class="mt-3 text-sm text-gray-500">
			{profiles.find(p => p.key === selectedProfile)?.description}
		</p>
	</section>

	<!-- Reference ranges table -->
	<section class="mb-8 rounded-xl border border-gray-800 bg-gray-800/30 p-6">
		<h2 class="mb-4 text-lg font-semibold">
			{profiles.find(p => p.key === selectedProfile)?.label} Reference Ranges
		</h2>

		{#each Object.entries(testsByCategory) as [category, tests] (category)}
			<div class="mb-6 last:mb-0">
				<h3 class="mb-3 text-sm font-medium text-gray-400">{category}</h3>
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b border-gray-700 text-left">
								<th class="pb-2 font-medium text-gray-300">Test</th>
								<th class="pb-2 font-medium text-gray-300">Range</th>
								<th class="pb-2 font-medium text-gray-300">Unit</th>
								{#if selectedProfile !== 'default'}
									<th class="pb-2 font-medium text-gray-300">Notes</th>
								{/if}
							</tr>
						</thead>
						<tbody>
							{#each tests as test (test.name)}
								{@const isSuppressionTarget = test.min === -Infinity}
								<tr class="border-b border-gray-800">
									<td class="py-3 text-gray-200">{getTestDisplayName(test.name)}</td>
									<td class="py-3">
										<span class="{isSuppressionTarget ? 'text-blue-400' : 'text-green-400'}">
											{formatRange(test.min, test.max)}
										</span>
									</td>
									<td class="py-3 text-gray-400">{test.unit || '—'}</td>
									{#if selectedProfile !== 'default'}
										<td class="py-3 text-xs text-gray-500">
											{#if isSuppressionTarget}
												Suppression target
											{:else if test.name === 'estradiol' && selectedProfile === 'transfeminine'}
												~100-200 pg/mL
											{:else if test.name === 'testosterone' && selectedProfile === 'transmasculine'}
												~300-1000 ng/dL
											{/if}
										</td>
									{/if}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		{/each}

		{#if selectedProfile === 'transfeminine'}
			<div class="mt-4 rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm">
				<p class="font-medium text-blue-400">Note on suppression targets</p>
				<p class="mt-1 text-gray-400">
					Tests marked with "<span class="text-blue-400">&lt;</span>" indicate suppression is desired.
					Values below the threshold are considered optimal, and there is no lower bound flagged as abnormal.
				</p>
			</div>
		{/if}
	</section>

	<!-- Unit conversions -->
	<section class="mb-8 rounded-xl border border-gray-800 bg-gray-800/30 p-6">
		<h2 class="mb-4 text-lg font-semibold">Unit Conversions</h2>
		<p class="mb-4 text-sm text-gray-400">
			Different labs use different units. Here are common conversions:
		</p>

		<div class="space-y-4">
			{#each unitConversions as { hormone, conversions } (hormone)}
				<div class="rounded-lg border border-gray-700 p-4">
					<h3 class="mb-2 font-medium text-gray-200">{hormone}</h3>
					<div class="space-y-2 text-sm">
						{#each conversions as conv (conv.from + conv.to)}
							<div class="flex flex-wrap items-center gap-2">
								<span class="text-gray-400">{conv.from}</span>
								<span class="text-gray-600">→</span>
								<span class="text-gray-400">{conv.to}</span>
								<span class="rounded bg-gray-800 px-2 py-0.5 font-mono text-xs text-trans-pink">{conv.factor}</span>
								<span class="text-xs text-gray-500">({conv.example})</span>
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</section>

	<!-- Academic references -->
	<section class="rounded-xl border border-gray-800 bg-gray-800/30 p-6">
		<h2 class="mb-4 text-lg font-semibold">Sources & References</h2>
		<p class="mb-4 text-sm text-gray-400">
			The reference ranges used in this application are based on the following clinical guidelines and resources:
		</p>

		<div class="space-y-4">
			{#each references as ref (ref.title)}
				<div class="rounded-lg border border-gray-700 p-4">
					<div class="flex items-start justify-between gap-4">
						<div class="flex-1">
							<h3 class="font-medium text-gray-200">{ref.title}</h3>
							<p class="mt-1 text-sm text-gray-400">{ref.description}</p>
							<p class="mt-2 text-xs text-gray-500">{ref.notes}</p>
						</div>
						<a
							href={ref.url}
							target="_blank"
							rel="noopener noreferrer"
							class="flex-shrink-0 rounded-lg border border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-400 transition-colors hover:border-trans-pink hover:text-trans-pink"
						>
							View source
						</a>
					</div>
				</div>
			{/each}
		</div>

		<div class="mt-6 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-4 text-sm">
			<p class="font-medium text-yellow-400">Medical Disclaimer</p>
			<p class="mt-1 text-gray-400">
				These reference ranges are provided for informational purposes only and should not replace
				professional medical advice. Always consult with your healthcare provider to interpret your
				results and determine appropriate target ranges for your individual care plan.
			</p>
		</div>
	</section>
</div>
