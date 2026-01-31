import type { BloodTestReport, BloodTestResult } from '$lib/types/blood-test';

// PDF.js is loaded dynamically to avoid SSR issues
let pdfjsLib: typeof import('pdfjs-dist') | null = null;

async function getPdfJs() {
	if (pdfjsLib) return pdfjsLib;
	if (typeof window === 'undefined') {
		throw new Error('PDF.js can only be used in the browser');
	}

	pdfjsLib = await import('pdfjs-dist');
	pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
		'pdfjs-dist/build/pdf.worker.min.mjs',
		import.meta.url
	).toString();

	return pdfjsLib;
}

interface RandoxTestResult {
	name: string;
	value: number;
	belowDetection: boolean;
	unit: string;
	optimalMin: number;
	optimalMax: number;
	status: 'low' | 'optimal' | 'high' | 'very high';
}

interface ReportMetadata {
	sampleId?: string;
	name?: string;
	dob?: string;
	reportDate?: string;
	programme?: string;
	collectionDate?: string;
}

// Normalize test names to internal format
const TEST_NAME_MAPPINGS: Record<string, string> = {
	'oestradiol': 'estradiol',
	'follicle stimulating hormone': 'fsh',
	'free androgen index': 'fai',
	'luteinising hormone': 'lh',
	'progesterone': 'progesterone',
	'prolactin': 'prolactin',
	'sex hormone binding globulin': 'shbg',
	'testosterone': 'testosterone',
	'free testosterone': 'freetestosterone',
	'albumin': 'albumin',
	'haemoglobin': 'hemoglobin',
	'haematocrit': 'hematocrit',
	'thyroid stimulating hormone': 'tsh',
	'vitamin d': 'vitamind',
	'25-hydroxyvitamin d': 'vitamind',
	'vitamin b12': 'vitaminb12',
	'ferritin': 'ferritin',
	'total cholesterol': 'cholesterol',
	'ldl cholesterol': 'ldl',
	'hdl cholesterol': 'hdl',
	'triglycerides': 'triglycerides',
	'glucose': 'glucose',
	'creatinine': 'creatinine',
	'alt': 'alt',
	'ast': 'ast'
};

function normalizeTestName(name: string): string {
	const lower = name.toLowerCase().trim();
	return TEST_NAME_MAPPINGS[lower] || lower.replace(/[^a-z0-9]/g, '');
}

function categorizeTest(normalizedName: string): string {
	const categories: Record<string, string[]> = {
		'Hormones': ['estradiol', 'testosterone', 'freetestosterone', 'progesterone', 'prolactin', 'fsh', 'lh', 'shbg', 'fai', 'tsh', 'dhea', 'cortisol'],
		'Blood Count': ['hemoglobin', 'hematocrit', 'rbc', 'wbc', 'platelets', 'mcv', 'mch', 'mchc'],
		'Vitamins & Minerals': ['vitamind', 'vitaminb12', 'ferritin', 'iron', 'potassium', 'sodium', 'calcium', 'magnesium', 'zinc', 'folate'],
		'Lipid Panel': ['cholesterol', 'ldl', 'hdl', 'triglycerides', 'vldl'],
		'Metabolic': ['glucose', 'hba1c', 'creatinine', 'bun', 'urea', 'uricacid'],
		'Liver Function': ['alt', 'ast', 'alp', 'ggt', 'bilirubin', 'albumin', 'totalprotein']
	};

	for (const [category, tests] of Object.entries(categories)) {
		if (tests.some(test => normalizedName.includes(test))) {
			return category;
		}
	}
	return 'Other';
}

export async function extractTextFromPDF(file: File): Promise<string> {
	const pdfjs = await getPdfJs();
	const arrayBuffer = await file.arrayBuffer();
	const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

	let fullText = '';

	for (let i = 1; i <= pdf.numPages; i++) {
		const page = await pdf.getPage(i);
		const textContent = await page.getTextContent();

		// Group items by Y position to preserve row structure
		const itemsByY: Map<number, Array<{ x: number; str: string }>> = new Map();

		for (const item of textContent.items) {
			if (!('str' in item) || !item.str.trim()) continue;

			// Round Y to group items on same line (within 2 units)
			const y = Math.round((item as { transform: number[] }).transform[5] / 2) * 2;
			const x = (item as { transform: number[] }).transform[4];

			if (!itemsByY.has(y)) {
				itemsByY.set(y, []);
			}
			itemsByY.get(y)!.push({ x, str: item.str });
		}

		// Sort by Y (descending - PDF coordinates start from bottom)
		// Then join items on each line by X position
		const sortedYs = Array.from(itemsByY.keys()).sort((a, b) => b - a);

		for (const y of sortedYs) {
			const items = itemsByY.get(y)!.sort((a, b) => a.x - b.x);
			const lineText = items.map((i) => i.str).join(' ');
			fullText += lineText + '\n';
		}
	}

	return fullText;
}

// Parse Randox-specific PDF format
export function parseRandoxResults(text: string): RandoxTestResult[] {
	const results: RandoxTestResult[] = [];

	// Debug: log raw text to understand structure
	console.log('=== RAW PDF TEXT ===');
	console.log(text);
	console.log('=== END RAW TEXT ===');

	// Reference ranges from Randox Female Hormone panel
	const randoxRanges: Record<string, { optimalMin: number; optimalMax: number }> = {
		'Oestradiol': { optimalMin: 41.5, optimalMax: 159.0 },
		'Follicle Stimulating Hormone': { optimalMin: 1.51, optimalMax: 12.4 },
		'Free Androgen Index': { optimalMin: 35.01, optimalMax: 92.6 },
		'Luteinising Hormone': { optimalMin: 1.8, optimalMax: 8.6 },
		'Progesterone': { optimalMin: 0, optimalMax: 0.47 },
		'Prolactin': { optimalMin: 86, optimalMax: 324 },
		'Sex Hormone Binding Globulin': { optimalMin: 18.31, optimalMax: 54.1 },
		'Testosterone': { optimalMin: 8.641, optimalMax: 29.0 },
		'Free Testosterone': { optimalMin: 0.162, optimalMax: 0.628 },
		'Albumin': { optimalMin: 35.1, optimalMax: 50.0 },
	};

	// Helper to check if a value is a reference range boundary (with tolerance for float comparison)
	function isReferenceValue(value: number, testName: string): boolean {
		const ranges = randoxRanges[testName];
		if (!ranges) return false;

		const tolerance = 0.01;
		const isMin = Math.abs(value - ranges.optimalMin) < tolerance;
		const isMax = Math.abs(value - ranges.optimalMax) < tolerance;

		// Also check common range boundary values that appear in the PDF
		const commonBoundaries = [41.4, 159, 1.5, 35, 1.7, 325, 700, 18.3, 8.64, 0.161, 50];
		const isCommon = commonBoundaries.some((b) => Math.abs(value - b) < tolerance);

		return isMin || isMax || isCommon;
	}

	// Test configurations - Free Testosterone must come BEFORE Testosterone in the array
	const testConfigs = [
		{ name: 'Oestradiol', unit: 'pmol/l', pattern: /Oestradiol/i, excludePattern: null },
		{ name: 'Follicle Stimulating Hormone', unit: 'U/l', pattern: /Follicle Stimulating Hormone/i, excludePattern: null },
		{ name: 'Free Androgen Index', unit: '', pattern: /Free Androgen Index/i, excludePattern: null },
		{ name: 'Luteinising Hormone', unit: 'U/l', pattern: /Luteinising Hormone/i, excludePattern: null },
		{ name: 'Progesterone', unit: 'nmol/l', pattern: /Progesterone/i, excludePattern: null },
		{ name: 'Prolactin', unit: 'mIU/l', pattern: /Prolactin/i, excludePattern: null },
		{ name: 'Sex Hormone Binding Globulin', unit: 'nmol/l', pattern: /Sex Hormone Binding Globulin/i, excludePattern: null },
		{ name: 'Free Testosterone', unit: 'nmol/l', pattern: /Free\s*Testosterone/i, excludePattern: null },
		{ name: 'Testosterone', unit: 'nmol/l', pattern: /Testosterone/i, excludePattern: /Free\s*Testosterone/i },
		{ name: 'Albumin', unit: 'g/l', pattern: /Albumin/i, excludePattern: null },
	];

	// Split text into lines for line-based parsing
	const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

	const processedTests = new Set<string>();

	// In Randox PDFs, the structure is:
	// Line N: Test Name (e.g., "Oestradiol")
	// Line N+1: Value (e.g., "1481" or "<0.30")
	// Line N+2: Reference ranges (e.g., "≤41.4 41.5 - 159.0 >159.0")
	// Line N+3: Unit (e.g., "pmol/l")
	// Line N+4: Status labels (e.g., "Low Optimal High")

	for (const config of testConfigs) {
		const ranges = randoxRanges[config.name];
		if (!ranges) continue;

		// Find the line index where the test name appears (exact match or near-exact)
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];

			// Check if this line is the test name (should be a short line matching the pattern)
			if (!config.pattern.test(line)) continue;

			// Skip if this line matches the exclude pattern
			if (config.excludePattern && config.excludePattern.test(line)) {
				continue;
			}

			// The test name line should be relatively short (not a description paragraph)
			// Skip lines that are too long (likely descriptions in the glossary)
			if (line.length > 50) {
				continue;
			}

			console.log(`\n${config.name} found at line ${i}: "${line}"`);

			// Look at the next few lines for the value
			let foundValue = false;
			for (let j = i + 1; j < Math.min(i + 5, lines.length) && !foundValue; j++) {
				const valueLine = lines[j];

				// Skip lines that look like reference ranges (contain ≤ or multiple dashes)
				if (valueLine.includes('≤') || valueLine.includes('≥') || /\d+\s*-\s*\d+/.test(valueLine)) {
					console.log(`  Skipping reference range line: "${valueLine}"`);
					continue;
				}

				// Skip lines that are status labels
				if (/^(Low|Optimal|High|Very High)\s*(Low|Optimal|High|Very High)*\s*$/i.test(valueLine)) {
					console.log(`  Skipping status label line: "${valueLine}"`);
					continue;
				}

				// Skip lines that are just units
				if (/^[a-zA-Z/%]+\/[a-zA-Z]+$/.test(valueLine) || valueLine === '-') {
					console.log(`  Skipping unit line: "${valueLine}"`);
					continue;
				}

				console.log(`  Checking line ${j}: "${valueLine}"`);

				// Try to extract a number from this line
				const valueMatch = valueLine.match(/^(<?\s*)(\d+(?:\.\d+)?)$/);
				if (valueMatch) {
					const belowDetection = valueMatch[1].includes('<');
					const value = parseFloat(valueMatch[2]);

					if (!isNaN(value)) {
						console.log(`  Found value: ${belowDetection ? '<' : ''}${value}`);

						let status: 'low' | 'optimal' | 'high' | 'very high' = 'optimal';
						if (belowDetection || value < ranges.optimalMin) {
							status = 'low';
						} else if (value > ranges.optimalMax) {
							status = config.name === 'Prolactin' && value > 700 ? 'very high' : 'high';
						}

						results.push({
							name: config.name,
							value,
							belowDetection,
							unit: config.unit,
							optimalMin: ranges.optimalMin,
							optimalMax: ranges.optimalMax,
							status
						});

						processedTests.add(config.name);
						foundValue = true;
					}
				}
			}

			if (foundValue) break; // Move to next test
		}
	}

	console.log('\n=== PARSED RESULTS ===');
	console.log(results);

	return results;
}

// Extract metadata from Randox PDF
export function parseRandoxMetadata(text: string): ReportMetadata {
	const metadata: ReportMetadata = {};

	const sampleIdMatch = text.match(/Sample ID\s+([A-Z0-9-]+)/i);
	if (sampleIdMatch) metadata.sampleId = sampleIdMatch[1];

	const nameMatch = text.match(/Name\s+([A-Za-z\s]+?)(?=DOB|$)/i);
	if (nameMatch) metadata.name = nameMatch[1].trim();

	const dobMatch = text.match(/DOB\s+([\d-]+[A-Za-z]+-\d{4})/i);
	if (dobMatch) metadata.dob = dobMatch[1];

	const reportDateMatch = text.match(/Date of Report\s+([\d-]+[A-Za-z]+-\d{4})/i);
	if (reportDateMatch) metadata.reportDate = reportDateMatch[1];

	const programmeMatch = text.match(/Programme\s+([A-Za-z\s]+?)(?=Sample|$)/i);
	if (programmeMatch) metadata.programme = programmeMatch[1].trim();

	const collectionMatch = text.match(/Sample Collection Date\s+([\d-]+[A-Za-z]+-\d{4}\s+\d{2}:\d{2})/i);
	if (collectionMatch) metadata.collectionDate = collectionMatch[1];

	return metadata;
}

export function createBloodTestReport(
	randoxResults: RandoxTestResult[],
	fileName: string,
	metadata: ReportMetadata
): BloodTestReport {
	// Store only raw values - status is calculated at display time based on active profile
	const results: BloodTestResult[] = randoxResults.map((r) => {
		const normalizedName = normalizeTestName(r.name);

		return {
			name: normalizedName,
			value: r.value,
			unit: r.unit,
			category: categorizeTest(normalizedName),
			belowDetection: r.belowDetection || undefined
		};
	});

	// Parse date from metadata or use current date
	let reportDate = new Date();
	if (metadata.collectionDate) {
		const parsed = parseRandoxDate(metadata.collectionDate);
		if (parsed) reportDate = parsed;
	} else if (metadata.reportDate) {
		const parsed = parseRandoxDate(metadata.reportDate);
		if (parsed) reportDate = parsed;
	}

	return {
		id: crypto.randomUUID(),
		date: reportDate,
		source: fileName,
		results
	};
}

function parseRandoxDate(dateStr: string): Date | null {
	// Format: "20-Jan-2026 11:00" or "20-Jan-2026"
	const match = dateStr.match(/(\d{1,2})-([A-Za-z]+)-(\d{4})/);
	if (!match) return null;

	const [, day, month, year] = match;
	const monthIndex = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
		.indexOf(month.toLowerCase());

	if (monthIndex === -1) return null;

	return new Date(parseInt(year), monthIndex, parseInt(day));
}

export async function processBloodTestPDF(file: File): Promise<BloodTestReport> {
	const text = await extractTextFromPDF(file);

	// Check if this is a Randox PDF
	const isRandox = text.includes('RANDOX') || text.includes('randoxhealth.com');

	let report: BloodTestReport;

	if (isRandox) {
		const randoxResults = parseRandoxResults(text);
		const metadata = parseRandoxMetadata(text);
		report = createBloodTestReport(randoxResults, file.name, metadata);
	} else {
		// Fallback to generic parsing for non-Randox PDFs
		const genericResults = parseGenericResults(text);
		report = {
			id: crypto.randomUUID(),
			date: new Date(),
			source: file.name,
			results: genericResults.map(r => ({
				name: normalizeTestName(r.name),
				value: r.value,
				unit: r.unit,
				category: categorizeTest(normalizeTestName(r.name))
			}))
		};
	}

	report.rawText = text;
	return report;
}

// Generic parser for non-Randox PDFs
function parseGenericResults(text: string): Array<{ name: string; value: number; unit: string }> {
	const results: Array<{ name: string; value: number; unit: string }> = [];

	// Generic pattern: "Test Name: Value Unit" or "Test Name Value Unit"
	const pattern = /([A-Za-z][A-Za-z\s\-()]+?)\s*[:.]?\s*([\d.]+)\s*([a-zA-Z/%]+(?:\/[a-zA-Z]+)?)/g;

	let match;
	while ((match = pattern.exec(text)) !== null) {
		const [, rawName, rawValue, unit] = match;
		const value = parseFloat(rawValue);

		if (!isNaN(value) && rawName.length < 50) {
			results.push({
				name: rawName.trim(),
				value,
				unit
			});
		}
	}

	return results;
}
