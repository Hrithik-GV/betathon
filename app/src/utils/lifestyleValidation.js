import {
  ALCOHOL_OPTIONS,
  SLEEP_QUALITY_OPTIONS,
  STRESS_LEVEL_OPTIONS,
} from './habitPresets.js';

export const LIFESTYLE_BOUNDS = {
  sleep_hours: { min: 0, max: 24, isInteger: false, label: 'Sleep duration', unit: 'hrs' },
  water_intake_liters: { min: 0, max: 10, isInteger: false, label: 'Daily water intake', unit: 'L' },
  exercise_minutes: { min: 0, max: 1440, isInteger: true, label: 'Physical activity', unit: 'min' },
  screen_time_hours: { min: 0, max: 24, isInteger: false, label: 'Screen time', unit: 'hrs' },
  sitting_hours: { min: 0, max: 24, isInteger: false, label: 'Sitting duration', unit: 'hrs' },
};

const VALID_STRESS = new Set(STRESS_LEVEL_OPTIONS.map((o) => o.value));
const VALID_ALCOHOL = new Set(ALCOHOL_OPTIONS.map((o) => o.value));
const VALID_SLEEP_QUALITY = new Set(SLEEP_QUALITY_OPTIONS.map((o) => o.value));

export const STANDARD_ORGAN_IDS = ['brain', 'heart', 'lungs', 'liver', 'kidneys', 'stomach'];
const VALID_STATES = new Set(['normal', 'warning', 'critical']);
const VALID_ANIMATIONS = new Set(['idle', 'pulse', 'intense_pulse']);
const VALID_AI_SOURCES = new Set(['gemini', 'rule_based_fallback', 'demo_offline']);

/**
 * Validates all user-facing lifestyle parameters against backend Pydantic constraints.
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

    if (rule.isInteger && !Number.isInteger(numeric)) {
      fieldErrors[key] = `${rule.label} must be a whole number of minutes.`;
      return;
    }

    if (numeric < rule.min || numeric > rule.max) {
      fieldErrors[key] = `Must be between ${rule.min} and ${rule.max} ${rule.unit}.`;
    }
  });

  if (rawInputs.sleep_quality && !VALID_SLEEP_QUALITY.has(rawInputs.sleep_quality)) {
    fieldErrors.sleep_quality = 'Select poor, fair, good, or excellent.';
  }

  if (!VALID_STRESS.has(rawInputs.stress_level)) {
    fieldErrors.stress_level = 'Select low, moderate, or high.';
  }

  if (typeof rawInputs.smoking !== 'boolean') {
    fieldErrors.smoking = 'Smoking must be a boolean value.';
  }

  if (!VALID_ALCOHOL.has(rawInputs.alcohol_consumption)) {
    fieldErrors.alcohol_consumption = 'Select none, occasional, or frequent.';
  }

  return {
    isValid: Object.keys(fieldErrors).length === 0 && formErrors.length === 0,
    fieldErrors,
    formErrors,
  };
}

/**
 * Builds the `LifestyleInput` JSON payload expected by `POST /api/lifestyle/analyze`.
 * Passes `nutrition_date` (YYYY-MM-DD) so the backend reads confirmed nutrition entries
 * from `X-Session-Id` along with sleep_quality, sitting_hours, and is_what_if.
 */
export function buildApiPayload(inputs, { nutritionDate = null } = {}) {
  const payload = {
    sleep_hours: Number(inputs.sleep_hours),
    water_intake_liters: Number(inputs.water_intake_liters),
    exercise_minutes: Math.round(Number(inputs.exercise_minutes)),
    stress_level: String(inputs.stress_level),
    screen_time_hours: Number(inputs.screen_time_hours),
    smoking: Boolean(inputs.smoking),
    alcohol_consumption: String(inputs.alcohol_consumption),
  };

  if (nutritionDate) {
    payload.nutrition_date = String(nutritionDate);
  }
  if (inputs.sleep_quality) {
    payload.sleep_quality = String(inputs.sleep_quality);
  }
  if (inputs.sitting_hours !== undefined && inputs.sitting_hours !== null) {
    payload.sitting_hours = Number(inputs.sitting_hours);
  }
  payload.is_what_if = Boolean(inputs.is_what_if);

  return payload;
}

/**
 * Validates that a response object conforms to backend LifestyleAnalysis schema.
 */
export function validateBackendAnalysisResponse(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Backend returned an empty or non-object response.');
  }

  if (payload.success !== true) {
    throw new Error('Backend reported an unsuccessful analysis result.');
  }

  if (
    typeof payload.overall_score !== 'number' ||
    !Number.isFinite(payload.overall_score) ||
    payload.overall_score < 0 ||
    payload.overall_score > 100
  ) {
    throw new Error('Backend response missing a valid overall_score (0–100).');
  }

  if (!payload.organs || typeof payload.organs !== 'object') {
    throw new Error('Backend response missing organs dictionary.');
  }

  for (const organId of STANDARD_ORGAN_IDS) {
    const organ = payload.organs[organId];
    if (!organ || typeof organ !== 'object') {
      throw new Error(`Backend response missing required organ "${organId}".`);
    }
    if (!VALID_STATES.has(organ.status)) {
      throw new Error(`Organ "${organId}" has invalid status "${organ.status}".`);
    }
    if (
      typeof organ.impact_score !== 'number' ||
      organ.impact_score < 0 ||
      organ.impact_score > 100
    ) {
      throw new Error(`Organ "${organId}" has invalid impact_score.`);
    }
    if (!VALID_ANIMATIONS.has(organ.animation)) {
      throw new Error(`Organ "${organId}" has invalid animation "${organ.animation}".`);
    }
    if (!Array.isArray(organ.reasons)) {
      throw new Error(`Organ "${organId}" missing reasons array.`);
    }
    if (typeof organ.explanation !== 'string') {
      throw new Error(`Organ "${organId}" missing explanation string.`);
    }
  }

  if (typeof payload.summary !== 'string' || !payload.summary.trim()) {
    throw new Error('Backend response missing summary text.');
  }

  if (!Array.isArray(payload.recommendations)) {
    throw new Error('Backend response missing recommendations list.');
  }

  if (typeof payload.motivational_message !== 'string') {
    throw new Error('Backend response missing motivational_message.');
  }

  if (!VALID_AI_SOURCES.has(payload.ai_source)) {
    throw new Error(`Unexpected ai_source "${payload.ai_source}".`);
  }

  if (typeof payload.disclaimer !== 'string') {
    throw new Error('Backend response missing disclaimer.');
  }

  return payload;
}
