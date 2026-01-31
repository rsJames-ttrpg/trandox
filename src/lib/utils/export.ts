/**
 * Export utilities for blood test reports
 */

import type { BloodTestReport, BloodTestResult, HormoneProfile, ReferenceRange } from '$lib/types/blood-test';
import { encryptData, type EncryptedExport } from './encryption';

export interface ExportedResult {
	name: string;
	value: number;
	unit: string;
	category: string;
	belowDetection?: boolean;
	referenceRange?: { min: number; max: number; unit: string };
	status?: 'normal' | 'low' | 'high';
}

export interface ExportedReport {
	exportDate: string;
	version: '1.0';
	profile: HormoneProfile;
	reports: Array<{
		id: string;
		date: string;
		source: string;
		results: ExportedResult[];
	}>;
}

export interface ExportOptions {
	reports: BloodTestReport[];
	profile: HormoneProfile;
	includeRanges: boolean;
	getReferenceRange: (testName: string) => ReferenceRange | null;
	getResultStatus: (result: BloodTestResult) => 'normal' | 'low' | 'high';
}

export function exportReports(options: ExportOptions): ExportedReport {
	const { reports, profile, includeRanges, getReferenceRange, getResultStatus } = options;

	return {
		exportDate: new Date().toISOString(),
		version: '1.0',
		profile,
		reports: reports.map((report) => ({
			id: report.id,
			date: report.date.toISOString(),
			source: report.source,
			results: report.results.map((result) => {
				const exportedResult: ExportedResult = {
					name: result.name,
					value: result.value,
					unit: result.unit,
					category: result.category
				};

				if (result.belowDetection) {
					exportedResult.belowDetection = true;
				}

				if (includeRanges) {
					const range = getReferenceRange(result.name);
					if (range) {
						exportedResult.referenceRange = {
							min: range.min === -Infinity ? 0 : range.min,
							max: range.max,
							unit: range.unit
						};
					}
					exportedResult.status = getResultStatus(result);
				}

				return exportedResult;
			})
		}))
	};
}

function formatDate(date: Date): string {
	return date.toISOString().split('T')[0];
}

export function downloadExport(
	data: ExportedReport | EncryptedExport,
	encrypted: boolean = false
): void {
	const json = JSON.stringify(data, null, 2);
	const blob = new Blob([json], { type: 'application/json' });
	const url = URL.createObjectURL(blob);

	const date = formatDate(new Date());
	const filename = encrypted
		? `trandox-export-${date}.encrypted.json`
		: `trandox-export-${date}.json`;

	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

export async function exportWithEncryption(
	data: ExportedReport,
	password: string
): Promise<EncryptedExport> {
	return encryptData(JSON.stringify(data), password);
}
