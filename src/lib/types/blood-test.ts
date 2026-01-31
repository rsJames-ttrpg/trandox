export type HormoneProfile = 'default' | 'transfeminine' | 'transmasculine' | 'custom';

export interface ReferenceRange {
	min: number;
	max: number;
	unit: string;
}

export interface BloodTestResult {
	name: string;
	value: number;
	unit: string;
	category: string;
	belowDetection?: boolean;
	// Deprecated: status is now calculated at display time based on active profile
	referenceRange?: ReferenceRange;
	status?: 'normal' | 'low' | 'high';
}

export interface BloodTestReport {
	id: string;
	date: Date;
	source: string;
	results: BloodTestResult[];
	rawText?: string;
}

export interface UserSettings {
	hormoneProfile: HormoneProfile;
	customRanges: {
		estradiol?: ReferenceRange;
		testosterone?: ReferenceRange;
	};
}

// Reference ranges - using Randox units (pmol/L, nmol/L) for hormones
// Transfeminine ranges based on Endocrine Society guidelines for feminizing HRT
export const DEFAULT_REFERENCE_RANGES: Record<HormoneProfile, Record<string, ReferenceRange>> = {
	default: {
		// Randox Female Hormone panel ranges (cisgender female)
		estradiol: { min: 41.5, max: 159.0, unit: 'pmol/l' },
		testosterone: { min: 8.641, max: 29.0, unit: 'nmol/l' },
		freetestosterone: { min: 0.162, max: 0.628, unit: 'nmol/l' },
		fsh: { min: 1.51, max: 12.4, unit: 'U/l' },
		lh: { min: 1.8, max: 8.6, unit: 'U/l' },
		progesterone: { min: 0, max: 0.47, unit: 'nmol/l' },
		prolactin: { min: 86, max: 324, unit: 'mIU/l' },
		shbg: { min: 18.31, max: 54.1, unit: 'nmol/l' },
		fai: { min: 35.01, max: 92.6, unit: '' },
		albumin: { min: 35.1, max: 50.0, unit: 'g/l' },
		hemoglobin: { min: 12, max: 16, unit: 'g/dL' },
		hematocrit: { min: 36, max: 46, unit: '%' },
		tsh: { min: 0.4, max: 4.0, unit: 'mIU/L' }
	},
	transfeminine: {
		// Target ranges for transfeminine individuals on feminizing HRT
		// Estradiol: 367-734 pmol/L (100-200 pg/mL) per Endocrine Society
		// Testosterone: <1.7 nmol/L (<50 ng/dL) per Endocrine Society
		// For suppressed values (T, FSH, LH, FAI), min: -Infinity means no lower bound (suppression is desired)
		estradiol: { min: 367, max: 734, unit: 'pmol/l' },
		testosterone: { min: -Infinity, max: 1.7, unit: 'nmol/l' },
		freetestosterone: { min: -Infinity, max: 0.05, unit: 'nmol/l' },
		fsh: { min: -Infinity, max: 5.0, unit: 'U/l' },
		lh: { min: -Infinity, max: 5.0, unit: 'U/l' },
		progesterone: { min: 0, max: 5.0, unit: 'nmol/l' },
		prolactin: { min: 86, max: 500, unit: 'mIU/l' }, // Slightly elevated on HRT is common
		shbg: { min: 30, max: 100, unit: 'nmol/l' }, // Often elevated on oral estrogen
		fai: { min: -Infinity, max: 5.0, unit: '' },
		albumin: { min: 35.1, max: 50.0, unit: 'g/l' },
		hemoglobin: { min: 12, max: 16, unit: 'g/dL' },
		hematocrit: { min: 36, max: 46, unit: '%' },
		tsh: { min: 0.4, max: 4.0, unit: 'mIU/L' },
		potassium: { min: 3.5, max: 5.0, unit: 'mEq/L' } // Important if on spironolactone
	},
	transmasculine: {
		// Target ranges for transmasculine individuals on masculinizing HRT
		// Testosterone: 10-35 nmol/L (300-1000 ng/dL) per Endocrine Society
		// Estradiol: <183 pmol/L (<50 pg/mL) per Endocrine Society
		estradiol: { min: 0, max: 183, unit: 'pmol/l' },
		testosterone: { min: 10, max: 35, unit: 'nmol/l' },
		freetestosterone: { min: 0.3, max: 1.0, unit: 'nmol/l' },
		fsh: { min: 1.5, max: 12.4, unit: 'U/l' },
		lh: { min: 1.7, max: 8.6, unit: 'U/l' },
		progesterone: { min: 0, max: 0.47, unit: 'nmol/l' },
		prolactin: { min: 50, max: 350, unit: 'mIU/l' },
		shbg: { min: 10, max: 50, unit: 'nmol/l' },
		fai: { min: 35, max: 100, unit: '' },
		albumin: { min: 35.1, max: 50.0, unit: 'g/l' },
		hemoglobin: { min: 14, max: 18, unit: 'g/dL' },
		hematocrit: { min: 40, max: 54, unit: '%' },
		tsh: { min: 0.4, max: 4.0, unit: 'mIU/L' }
	},
	custom: {}
};

export const BLOOD_TEST_CATEGORIES: Record<string, string[]> = {
	'Hormones': ['estradiol', 'testosterone', 'freetestosterone', 'prolactin', 'progesterone', 'tsh', 'fsh', 'lh', 'shbg', 'fai'],
	'Blood Count': ['hemoglobin', 'hematocrit', 'rbc', 'wbc', 'platelets'],
	'Vitamins & Minerals': ['vitamind', 'vitaminb12', 'ferritin', 'iron', 'potassium', 'sodium'],
	'Lipid Panel': ['cholesterol', 'ldl', 'hdl', 'triglycerides'],
	'Metabolic': ['glucose', 'hba1c', 'creatinine', 'bun'],
	'Liver Function': ['alt', 'ast', 'alp', 'bilirubin', 'albumin']
};
