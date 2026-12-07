import {
  PACKAGED_NUTRIENT_FIELDS,
  validatePackagedPortionInputs,
} from '../utilities/nutritionModel.js';
import { apiClient, normalizeApiError } from './apiClient.js';
import {
  ESTIMATION_NOTICE,
  LABEL_VERIFICATION_NOTICE,
  simulateMockMealScan,
  simulateMockPackagedLabelScan,
  simulateMockPackagedPortion,
} from './mockNutritionService.js';

export const MEAL_ANALYZE_ENDPOINT = '/api/nutrition/analyze-meal';
export const PACKAGED_LABEL_ENDPOINT = '/api/nutrition/analyze-packaged-label';
export const PACKAGED_PORTION_ENDPOINT = '/api/nutrition/calculate-packaged-portion';

function toNullableNonNegativeNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

/**
 * Validates and normalizes a FastAPI meal-photo analysis response.
 */
export function validateMealAnalysisResponse(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Meal analysis returned an empty response.');
  }

  if (payload.is_unclear === true || payload.error_code === 'UNCLEAR_PHOTOGRAPH') {
    const err = new Error(
      payload.message ||
        'The photograph appears too blurry, dark, or obscured to identify food items. Retake or upload a clearer photo.'
    );
    err.code = 'UNCLEAR_PHOTOGRAPH';
    throw err;
  }

  const items = payload.detected_items;
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error(
      'No food items could be identified in this photograph. Try a closer, well-lit image.'
    );
    err.code = 'UNCLEAR_PHOTOGRAPH';
    throw err;
  }

  const normalizedItems = items.map((item, idx) => ({
    id: String(item.id || `detected-${Date.now()}-${idx}`),
    name: String(item.name || 'Detected Food Item').trim(),
    portion_size: String(item.portion_size || '1 serving').trim(),
    calories: Math.max(0, Number(item.calories) || 0),
    protein_g: Math.max(0, Number(item.protein_g) || 0),
    carbs_g: Math.max(0, Number(item.carbs_g) || 0),
    fats_g: Math.max(0, Number(item.fats_g ?? item.fat_g) || 0),
    fibre_g: Math.max(0, Number(item.fibre_g ?? item.fiber_g) || 0),
    sugar_g: Math.max(0, Number(item.sugar_g) || 0),
    sodium_mg: Math.max(0, Number(item.sodium_mg) || 0),
  }));

  return {
    sourceType: 'meal_scan',
    isMockData: false,
    ai_source: payload.ai_source || 'fastapi_gemini',
    scanLabel: 'FastAPI Gemini Vision Analysis',
    suggestedMeal: payload.suggested_meal || 'lunch',
    estimationNotice: payload.disclaimer || ESTIMATION_NOTICE,
    detected_items: normalizedItems,
  };
}

/**
 * Submits a validated meal photograph to FastAPI (`POST /api/nutrition/analyze-meal`).
 */
export async function analyzeMealPhotograph(
  imageFile,
  { mockPresetId, signal, allowMockFallback = true } = {}
) {
  const formData = new FormData();
  formData.append('image', imageFile);

  try {
    const response = await apiClient.post(MEAL_ANALYZE_ENDPOINT, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 20000,
      signal,
    });

    return validateMealAnalysisResponse(response.data);
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isAborted) {
      const abortErr = new Error('Meal analysis cancelled.');
      abortErr.isAborted = true;
      throw abortErr;
    }

    if (error?.code === 'UNCLEAR_PHOTOGRAPH') {
      throw error;
    }

    const isEndpointMissingOrOffline =
      normalized.status === 404 || normalized.code === 'NETWORK_ERROR';

    if (isEndpointMissingOrOffline && allowMockFallback) {
      const mockResult = await simulateMockMealScan({
        presetId: mockPresetId,
        fileName: imageFile?.name,
        signal,
      });
      return {
        ...mockResult,
        fallbackReason:
          normalized.status === 404
            ? `Backend endpoint ${MEAL_ANALYZE_ENDPOINT} is not available yet — showing mock development estimate.`
            : 'FastAPI backend is offline — showing mock development estimate.',
      };
    }

    const wrapped = new Error(normalized.message);
    wrapped.code = normalized.code;
    wrapped.status = normalized.status;
    throw wrapped;
  }
}

/**
 * Validates and normalizes a printed packaged nutrition label extraction response.
 * Missing or unreadable values remain strictly `null` (displayed as Not Available, never 0).
 */
export function validatePackagedLabelResponse(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Label scan returned an empty response.');
  }

  if (payload.is_blurred === true || payload.error_code === 'BLURRED_PHOTOGRAPH') {
    const err = new Error(
      payload.message ||
        'The label photograph is too blurred to read printed values accurately. Retake a steady, in-focus close-up.'
    );
    err.code = 'BLURRED_PHOTOGRAPH';
    throw err;
  }

  if (
    payload.has_nutrition_label === false ||
    payload.error_code === 'MISSING_NUTRITION_LABEL'
  ) {
    const err = new Error(
      payload.message ||
        'No printed nutritional information label was detected in this image. Photograph the nutrition facts table on the back of the package.'
    );
    err.code = 'MISSING_NUTRITION_LABEL';
    throw err;
  }

  if (payload.is_unclear === true || payload.error_code === 'UNCLEAR_PHOTOGRAPH') {
    const err = new Error(
      payload.message ||
        'Unable to read the nutritional label clearly. Avoid glare and keep the full nutrition table visible.'
    );
    err.code = 'UNCLEAR_PHOTOGRAPH';
    throw err;
  }

  const rawLabel = payload.label_data && typeof payload.label_data === 'object'
    ? payload.label_data
    : payload;

  const validBasis = new Set(['per_100g', 'per_100ml', 'per_serving']);
  const basis = validBasis.has(rawLabel.reference_basis)
    ? rawLabel.reference_basis
    : 'per_100g';

  const normalizedLabel = {
    product_name:
      typeof rawLabel.product_name === 'string' && rawLabel.product_name.trim()
        ? rawLabel.product_name.trim()
        : null,
    reference_basis: basis,
    serving_size_value: toNullableNonNegativeNumber(rawLabel.serving_size_value),
    serving_size_unit:
      rawLabel.serving_size_unit === 'g' || rawLabel.serving_size_unit === 'ml'
        ? rawLabel.serving_size_unit
        : null,
    serving_size_text:
      typeof rawLabel.serving_size_text === 'string' && rawLabel.serving_size_text.trim()
        ? rawLabel.serving_size_text.trim()
        : null,
    net_weight_text:
      typeof rawLabel.net_weight_text === 'string' && rawLabel.net_weight_text.trim()
        ? rawLabel.net_weight_text.trim()
        : null,
    suggestedMeal: rawLabel.suggested_meal || 'snacks',
    calories: toNullableNonNegativeNumber(rawLabel.calories ?? rawLabel.energy_kcal),
    protein_g: toNullableNonNegativeNumber(rawLabel.protein_g),
    carbs_g: toNullableNonNegativeNumber(rawLabel.carbs_g ?? rawLabel.carbohydrates_g),
    fats_g: toNullableNonNegativeNumber(rawLabel.fats_g ?? rawLabel.total_fat_g),
    saturated_fat_g: toNullableNonNegativeNumber(rawLabel.saturated_fat_g),
    trans_fat_g: toNullableNonNegativeNumber(rawLabel.trans_fat_g),
    sugar_g: toNullableNonNegativeNumber(rawLabel.sugar_g ?? rawLabel.total_sugar_g),
    added_sugar_g: toNullableNonNegativeNumber(rawLabel.added_sugar_g),
    fibre_g: toNullableNonNegativeNumber(rawLabel.fibre_g ?? rawLabel.dietary_fibre_g),
    sodium_mg: toNullableNonNegativeNumber(rawLabel.sodium_mg),
  };

  return {
    sourceType: 'packaged_scan',
    isMockData: false,
    ai_source: payload.ai_source || 'fastapi_gemini_ocr',
    scanLabel: 'FastAPI Packaged Label OCR',
    verificationNotice: payload.disclaimer || LABEL_VERIFICATION_NOTICE,
    labelData: normalizedLabel,
  };
}

/**
 * Submits a printed nutrition label photograph to FastAPI (`POST /api/nutrition/analyze-packaged-label`).
 */
export async function analyzePackagedLabelPhotograph(
  imageFile,
  { mockPresetId, signal, allowMockFallback = true } = {}
) {
  const formData = new FormData();
  formData.append('image', imageFile);

  try {
    const response = await apiClient.post(PACKAGED_LABEL_ENDPOINT, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 20000,
      signal,
    });

    return validatePackagedLabelResponse(response.data);
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isAborted) {
      const abortErr = new Error('Label scan cancelled.');
      abortErr.isAborted = true;
      throw abortErr;
    }

    if (
      error?.code === 'BLURRED_PHOTOGRAPH' ||
      error?.code === 'MISSING_NUTRITION_LABEL' ||
      error?.code === 'UNCLEAR_PHOTOGRAPH'
    ) {
      throw error;
    }

    const isEndpointMissingOrOffline =
      normalized.status === 404 || normalized.code === 'NETWORK_ERROR';

    if (isEndpointMissingOrOffline && allowMockFallback) {
      const mockResult = await simulateMockPackagedLabelScan({
        presetId: mockPresetId,
        fileName: imageFile?.name,
        signal,
      });
      return {
        ...mockResult,
        fallbackReason:
          normalized.status === 404
            ? `Backend endpoint ${PACKAGED_LABEL_ENDPOINT} is not available yet — showing mock label extraction.`
            : 'FastAPI backend is offline — showing mock label extraction.',
      };
    }

    const wrapped = new Error(normalized.message);
    wrapped.code = normalized.code;
    wrapped.status = normalized.status;
    throw wrapped;
  }
}

/**
 * Requests authoritative portion calculation from FastAPI
 * (`POST /api/nutrition/calculate-packaged-portion`), falling back cleanly to
 * the mock portion calculator during development if the endpoint is not yet live.
 */
export async function calculatePackagedPortion({
  labelData,
  consumedQuantity,
  consumedUnit,
  signal,
  allowMockFallback = true,
}) {
  const check = validatePackagedPortionInputs(labelData, consumedQuantity, consumedUnit);
  if (!check.valid) {
    const validationErr = new Error(check.error);
    validationErr.code = check.code || 'INVALID_PORTION';
    throw validationErr;
  }

  try {
    const response = await apiClient.post(
      PACKAGED_PORTION_ENDPOINT,
      {
        label_data: labelData,
        consumed_quantity: check.quantity,
        consumed_unit: consumedUnit,
      },
      { timeout: 10000, signal }
    );

    const payload = response.data;
    if (!payload || typeof payload !== 'object' || !payload.calculated_nutrients) {
      throw new Error('Backend returned an invalid portion calculation payload.');
    }

    const sanitizedCalculated = {};
    PACKAGED_NUTRIENT_FIELDS.forEach((field) => {
      sanitizedCalculated[field.key] = toNullableNonNegativeNumber(
        payload.calculated_nutrients[field.key]
      );
    });

    return {
      multiplier: Number(payload.multiplier) || 1,
      consumedQuantity: check.quantity,
      consumedUnit,
      calculatedNutrients: sanitizedCalculated,
      isMockCalculation: false,
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (normalized.isAborted) {
      const abortErr = new Error('Portion calculation cancelled.');
      abortErr.isAborted = true;
      throw abortErr;
    }

    const isEndpointMissingOrOffline =
      normalized.status === 404 || normalized.code === 'NETWORK_ERROR';

    if (isEndpointMissingOrOffline && allowMockFallback) {
      return simulateMockPackagedPortion({
        label: labelData,
        quantity: check.quantity,
        unit: consumedUnit,
        signal,
      });
    }

    const wrapped = new Error(normalized.message);
    wrapped.code = normalized.code;
    wrapped.status = normalized.status;
    throw wrapped;
  }
}
