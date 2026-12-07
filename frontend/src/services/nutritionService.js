import { apiClient, normalizeApiError } from './apiClient.js';
import { ESTIMATION_NOTICE, simulateMockMealScan } from './mockNutritionService.js';

export const MEAL_ANALYZE_ENDPOINT = '/api/nutrition/analyze-meal';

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
 * Falls back cleanly to clearly identified mock development data when the backend
 * endpoint is not yet deployed (`404`) or offline, while surfacing explicit errors
 * for invalid images, unclear photographs, timeouts, and 5xx failures.
 */
export async function analyzeMealPhotograph(
  imageFile,
  { mockPresetId, signal, allowMockFallback = true } = {}
) {
  const formData = new FormData();
  formData.append('image', imageFile);

  try {
    const response = await apiClient.post(MEAL_ANALYZE_ENDPOINT, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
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

    // Endpoint not yet implemented on backend (404) or backend server offline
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
