import {
  ALCOHOL_OPTIONS,
  DIET_QUALITY_OPTIONS,
  SMOKING_OPTIONS,
} from './habitPresets.js';

export const LIFESTYLE_BOUNDS = {
  sleepHours: { min: 2, max: 12, label: 'Sleep duration', unit: 'hrs' },
  waterIntakeLiters: { min: 0.2, max: 5.0, label: 'Daily water intake', unit: 'L' },
  activityMinutes: { min: 0, max: 180, label: 'Physical activity', unit: 'min' },
  stressLevel: { min: 1, max: 10, label: 'Stress level', unit: '/ 10' },
  screenTimeHours: { min: 0, max: 16, label: 'Screen time', unit: 'hrs' },
};

const VALID_DIETS = new Set(DIET_QUALITY_OPTIONS.map((o) => o.value));
const VALID_SMOKING = new Set(SMOKING_OPTIONS.map((o) => o.value));
const VALID_ALCOHOL = new Set(ALCOHOL_OPTIONS.map((o) => o.value));

/**
 * Validates all 8 lifestyle parameters and cross-field constraints.
 * Returns fieldErrors (key -> string) and formErrors (string[]).
 */
export function validateLifestyleInputs(rawInputs, draftNumbers = {}) {
  const fieldErrors = {};
  const formErrors = [];

  Object.entries(LIFESTYLE_BOUNDS).forEach(([key, rule]) => {
    const rawCandidate =
      Object.prototype.hasOwnProperty.call(draftNumbers, key) && draftNumbers[key] !== undefined
        ? draftNumbers[key]
        : rawInputs[key];

    if (rawCandidate === '' || rawCandidate === null || rawCandidate === undefined) {
      fieldErrors[key] = `${rule.label} is required.`;
      return;
    }

    const numeric = Number(rawCandidate);
    if (!Number.isFinite(numeric)) {
      fieldErrors[key] = `Enter a valid number for ${rule.label.toLowerCase()}.`;
      return;
    }

    if (numeric < rule.min || numeric > rule.max) {
      fieldErrors[key] = `Must be between ${rule.min} and ${rule.max} ${rule.unit}.`;
    }
  });

  if (!VALID_DIETS.has(rawInputs.dietQuality)) {
    fieldErrors.dietQuality = 'Select a valid diet quality option.';
  }

  if (!VALID_SMOKING.has(rawInputs.smokingHabit)) {
    fieldErrors.smokingHabit = 'Select a valid smoking habit option.';
  }

  if (!VALID_ALCOHOL.has(rawInputs.alcoholConsumption)) {
    fieldErrors.alcoholConsumption = 'Select a valid alcohol consumption option.';
  }

  const sleepVal = Number(
    draftNumbers.sleepHours !== undefined ? draftNumbers.sleepHours : rawInputs.sleepHours
  );
  const screenVal = Number(
    draftNumbers.screenTimeHours !== undefined
      ? draftNumbers.screenTimeHours
      : rawInputs.screenTimeHours
  );

  if (
    !fieldErrors.sleepHours &&
    !fieldErrors.screenTimeHours &&
    Number.isFinite(sleepVal) &&
    Number.isFinite(screenVal) &&
    sleepVal + screenVal > 24
  ) {
    formErrors.push(
      `Combined sleep (${sleepVal} hrs) and screen time (${screenVal} hrs) exceeds 24 hours in a day.`
    );
  }

  return {
    isValid: Object.keys(fieldErrors).length === 0 && formErrors.length === 0,
    fieldErrors,
    formErrors,
  };
}
