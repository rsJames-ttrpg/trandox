import type { BloodTestReport, BloodTestResult, UserSettings, HormoneProfile, ReferenceRange } from '$lib/types/blood-test';
import { DEFAULT_REFERENCE_RANGES } from '$lib/types/blood-test';

const STORAGE_KEY_REPORTS = 'trandox_reports';
const STORAGE_KEY_SETTINGS = 'trandox_settings';

function loadFromStorage<T>(key: string, fallback: T): T {
	if (typeof localStorage === 'undefined') return fallback;
	try {
		const stored = localStorage.getItem(key);
		if (stored) {
			const parsed = JSON.parse(stored);
			// Handle date parsing for reports
			if (key === STORAGE_KEY_REPORTS && Array.isArray(parsed)) {
				return parsed.map((r: BloodTestReport) => ({
					...r,
					date: new Date(r.date)
				})) as T;
			}
			return parsed;
		}
	} catch {
		console.warn(`Failed to load ${key} from localStorage`);
	}
	return fallback;
}

function saveToStorage<T>(key: string, value: T): void {
	if (typeof localStorage === 'undefined') return;
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		console.warn(`Failed to save ${key} to localStorage`);
	}
}

const defaultSettings: UserSettings = {
	hormoneProfile: 'default',
	customRanges: {}
};

// Reactive state
let reports = $state<BloodTestReport[]>([]);
let settings = $state<UserSettings>(defaultSettings);
let initialized = $state(false);

// Initialize from localStorage on client
function initializeStore() {
	if (initialized || typeof window === 'undefined') return;

	reports = loadFromStorage<BloodTestReport[]>(STORAGE_KEY_REPORTS, []);
	settings = loadFromStorage<UserSettings>(STORAGE_KEY_SETTINGS, defaultSettings);
	initialized = true;
}

// Derived values
function getActiveReferenceRanges(): Record<string, ReferenceRange> {
	const profile = settings.hormoneProfile;

	if (profile === 'custom') {
		return {
			...DEFAULT_REFERENCE_RANGES.default,
			...settings.customRanges
		};
	}

	return DEFAULT_REFERENCE_RANGES[profile] || DEFAULT_REFERENCE_RANGES.default;
}

// Calculate status dynamically based on current profile settings
function getResultStatus(result: BloodTestResult): 'normal' | 'low' | 'high' {
	const ranges = getActiveReferenceRanges();
	const range = ranges[result.name];

	// If no range defined for this test, assume normal
	if (!range) return 'normal';

	// Only flag as low if there's a meaningful minimum (not -Infinity)
	// For tests where suppression is desired (e.g., T, FSH, LH on transfeminine), min is -Infinity
	const hasLowerBound = range.min > -Infinity;
	if (hasLowerBound && (result.belowDetection || result.value < range.min)) return 'low';
	if (result.value > range.max) return 'high';
	return 'normal';
}

// Get reference range for a specific test based on current profile
function getReferenceRange(testName: string): ReferenceRange | null {
	const ranges = getActiveReferenceRanges();
	return ranges[testName] || null;
}

interface TestHistoryPoint {
	date: Date;
	value: number;
	belowDetection?: boolean;
}

function getTestHistory(testName: string): TestHistoryPoint[] {
	const results: TestHistoryPoint[] = [];
	for (const report of reports) {
		const result = report.results.find((res) => res.name === testName);
		if (result) {
			results.push({
				date: report.date,
				value: result.value,
				belowDetection: result.belowDetection
			});
		}
	}
	return results.sort((a, b) => a.date.getTime() - b.date.getTime());
}

function getTrackedTestNames(): string[] {
	const testNames = new Set<string>();
	for (const report of reports) {
		for (const result of report.results) {
			testNames.add(result.name);
		}
	}
	return Array.from(testNames);
}

function getLatestReport(): BloodTestReport | null {
	if (reports.length === 0) return null;
	return reports.reduce((latest, current) =>
		current.date > latest.date ? current : latest
	);
}

function getReportStats() {
	const latest = getLatestReport();
	if (!latest) {
		return { normal: 0, attention: 0, total: 0 };
	}

	// Calculate status dynamically based on current profile
	const normal = latest.results.filter(r => getResultStatus(r) === 'normal').length;
	const attention = latest.results.filter(r => getResultStatus(r) !== 'normal').length;
	return { normal, attention, total: latest.results.length };
}

// Actions
function addReport(report: BloodTestReport) {
	reports = [...reports, report];
	saveToStorage(STORAGE_KEY_REPORTS, reports);
}

function removeReport(id: string) {
	reports = reports.filter(r => r.id !== id);
	saveToStorage(STORAGE_KEY_REPORTS, reports);
}

function updateSettings(newSettings: Partial<UserSettings>) {
	settings = { ...settings, ...newSettings };
	saveToStorage(STORAGE_KEY_SETTINGS, settings);
}

function setHormoneProfile(profile: HormoneProfile) {
	updateSettings({ hormoneProfile: profile });
}

function setCustomRanges(ranges: UserSettings['customRanges']) {
	updateSettings({ customRanges: ranges });
}

function clearAllData() {
	reports = [];
	settings = defaultSettings;
	saveToStorage(STORAGE_KEY_REPORTS, reports);
	saveToStorage(STORAGE_KEY_SETTINGS, settings);
}

export const bloodTestStore = {
	get reports() { return reports; },
	get settings() { return settings; },
	get initialized() { return initialized; },
	get activeReferenceRanges() { return getActiveReferenceRanges(); },
	get latestReport() { return getLatestReport(); },
	get stats() { return getReportStats(); },

	initialize: initializeStore,
	addReport,
	removeReport,
	updateSettings,
	setHormoneProfile,
	setCustomRanges,
	clearAllData,
	getResultStatus,
	getReferenceRange,
	getTestHistory,
	getTrackedTestNames
};
