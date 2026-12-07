import { ENV } from '../utils/env';
import { toMultipartImagePart } from '../utils/imageValidation';
import {
  formatQuantityLabel,
  fromBackendNutrientValues,
  generateIdempotencyKey,
  mapBackendDailySummaryToUi,
  mapBackendFoodEntryToUi,
  normalizeQuantityUnit,
  resolvePackageQuantity,
  toBackendNutrientValues,
  validatePackagedPortionInputs,
} from '../utils/nutritionModel';
import {
  API_BASE_URL,
  apiClient,
  ensureNutritionSession,
  invalidateNutritionSession,
  normalizeApiError,
  SCANNER_TIMEOUT_MS,
} from './apiClient';

export const SESSION_ENDPOINT = ENV.ENDPOINTS.NUTRITION_SESSION;
export const SCAN_MEAL_ENDPOINT = ENV.ENDPOINTS.SCAN_MEAL;
export const SCAN_PACKAGE_ENDPOINT = ENV.ENDPOINTS.SCAN_PACKAGE;
export const CALCULATE_PORTION_ENDPOINT = ENV.ENDPOINTS.CALCULATE_PORTION;
export const ENTRIES_ENDPOINT = ENV.ENDPOINTS.NUTRITION_ENTRIES;
export const DAILY_NUTRITION_ENDPOINT = ENV.ENDPOINTS.NUTRITION_DAILY;
export const DAILY_COMPLETE_ENDPOINT = ENV.ENDPOINTS.NUTRITION_DAILY_COMPLETE;

export const ESTIMATION_NOTICE =
  'Meal photograph nutrition values are AI estimates and depend on actual portion sizes, ingredients, and preparation methods. Review and edit items before logging.';

export const LABEL_VERIFICATION_NOTICE =
  'Optical transcription from printed packaging can contain errors or omit optional rows. Verify all printed values—unknown nutrients remain Not Available until entered.';

function wrapNormalizedError(error, defaultMessage) {
  const normalized = normalizeApiError(error);
  const err = new Error(normalized.message || defaultMessage);
  err.isAborted = normalized.isAborted;
  err.code = normalized.code;
  err.status = normalized.status;
  err.retryable = normalized.retryable;
  err.manualEntryAvailable = normalized.manualEntryAvailable;
  return err;
}

async function postScannerMultipart(endpoint, imageAsset, signal) {
  const part = toMultipartImagePart(imageAsset);
  if (!part) {
    const err = new Error('Please select or capture a photograph first.');
    err.code = 'INVALID_IMAGE';
    throw err;
  }

  return executeWithSession(
    async (sessionId) => {
      const formData = new FormData();
      formData.append('image', part);

      const timeoutController = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        timeoutController.abort();
      }, SCANNER_TIMEOUT_MS);

      const onExternalAbort = () => timeoutController.abort();
      if (signal) {
        if (signal.aborted) {
          clearTimeout(timer);
          const cancelErr = new Error('Request cancelled.');
          cancelErr.name = 'AbortError';
          throw cancelErr;
        }
        signal.addEventListener('abort', onExternalAbort, { once: true });
      }

      try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'X-Session-Id': sessionId,
          },
          body: formData,
          signal: timeoutController.signal,
        });

        let data = null;
        try {
          data = await res.json();
        } catch {
          data = null;
        }

        if (!res.ok) {
          const httpErr = new Error(`HTTP ${res.status}`);
          httpErr.response = { status: res.status, data };
          throw httpErr;
        }

        return { data };
      } catch (err) {
        if (timedOut) {
          const timeoutErr = new Error('timeout exceeded');
          timeoutErr.code = 'ECONNABORTED';
          throw timeoutErr;
        }
        throw err;
      } finally {
        clearTimeout(timer);
        if (signal) {
          signal.removeEventListener('abort', onExternalAbort);
        }
      }
    },
    { signal }
  );
}

/**
 * Executes an authenticated nutrition endpoint request with `X-Session-Id`.
 * Automatically refreshes and retries once on HTTP 401 session expiry.
 */
async function executeWithSession(requestFn, { allow401Retry = true, signal } = {}) {
  const sessionId = await ensureNutritionSession({ signal });

  try {
    return await requestFn(sessionId);
  } catch (error) {
    const status = error?.response?.status;
    if (status === 401 && allow401Retry) {
      await invalidateNutritionSession();
      const freshSessionId = await ensureNutritionSession({ forceNew: true, signal });
      return requestFn(freshSessionId);
    }
    throw error;
  }
}

export function validateMealScanResponse(payload) {
  if (!payload || typeof payload !== 'object' || !payload.scan_id) {
    throw new Error('Backend meal scanner returned an invalid response structure.');
  }

  if (payload.status === 'unclear_image') {
    const msg =
      payload.warnings?.[0] ||
      payload.message ||
      'No recognizable food items were detected. Upload a clearer photograph or enter items manually.';
    const err = new Error(msg);
    err.code = 'UNCLEAR_PHOTOGRAPH';
    err.retryable = true;
    err.manualEntryAvailable = true;
    throw err;
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    const err = new Error(
      'No recognizable food items were detected in this photograph. Try a clearer photo or enter items manually.'
    );
    err.code = 'UNCLEAR_PHOTOGRAPH';
    err.retryable = true;
    err.manualEntryAvailable = true;
    throw err;
  }

  const normalizedItems = payload.items.map((item, idx) => {
    const qtyValue = Number(item?.quantity?.value) > 0 ? Number(item.quantity.value) : 1;
    const qtyUnit = normalizeQuantityUnit(item?.quantity?.unit);
    const uiNutrients = fromBackendNutrientValues(item.nutrients);

    return {
      item_id: String(item.item_id || `item-${idx}`),
      id: String(item.item_id || `item-${idx}`),
      name: String(item.name || 'Detected Food Item').trim(),
      quantity_value: qtyValue,
      quantity_unit: qtyUnit,
      portion_size: formatQuantityLabel(qtyValue, qtyUnit),
      nutrition_basis: item.nutrition_basis || 'per_portion',
      reference_quantity: item.reference_quantity || { value: qtyValue, unit: qtyUnit },
      nutrientsBackend: item.nutrients,
      nutrient_provenance: item.nutrient_provenance || null,
      source: item.source || 'ai_estimated',
      uncertainty: item.uncertainty || 'medium',
      assumptions: Array.isArray(item.assumptions) ? item.assumptions : [],
      missing_fields: Array.isArray(item.missing_fields) ? item.missing_fields : [],
      ...uiNutrients,
    };
  });

  return {
    sourceType: 'meal_scan',
    isMockData: false,
    scanId: payload.scan_id,
    scanLabel: 'FastAPI Gemini Vision Analysis',
    suggestedMeal: 'lunch',
    estimationNotice: payload.warnings?.[0] || payload.message || ESTIMATION_NOTICE,
    warnings: Array.isArray(payload.warnings) ? payload.warnings : [],
    combinedTotals: payload.combined_totals
      ? fromBackendNutrientValues(payload.combined_totals)
      : null,
    detected_items: normalizedItems,
  };
}

/**
 * Uploads a meal photograph to `POST /api/nutrition/scan/meal`.
 * Never falls back to mock nutritional values when the backend fails.
 */
export async function analyzeMealPhotograph(imageAsset, { signal } = {}) {
  try {
    const response = await postScannerMultipart(SCAN_MEAL_ENDPOINT, imageAsset, signal);
    return validateMealScanResponse(response.data);
  } catch (error) {
    if (error?.code === 'UNCLEAR_PHOTOGRAPH' || error?.code === 'INVALID_IMAGE') {
      throw error;
    }
    throw wrapNormalizedError(error, 'Unable to analyze meal photograph.');
  }
}

function normalizeLabelColumnToUi(col, productMeta) {
  const uiNutrients = fromBackendNutrientValues(col.nutrients);
  const validBasis = new Set(['per_100g', 'per_100ml', 'per_serving', 'per_portion', 'unknown']);
  const basis = validBasis.has(col.basis) ? col.basis : 'per_100g';

  const servingValue =
    productMeta.serving_size && Number(productMeta.serving_size.value) > 0
      ? Number(productMeta.serving_size.value)
      : null;
  const servingUnit =
    productMeta.serving_size && ['g', 'ml'].includes(productMeta.serving_size.unit)
      ? productMeta.serving_size.unit
      : null;

  const pkgQty = productMeta.package_quantity || null;

  return {
    column_id: String(col.column_id || 'column-1'),
    basis,
    reference_quantity: col.reference_quantity || null,
    original_energy_kj: col.original_energy_kj ?? null,
    original_salt_g: col.original_salt_g ?? null,
    sodium_calculated_from_salt: Boolean(col.sodium_calculated_from_salt),
    uncertain_fields: Array.isArray(col.uncertain_fields) ? col.uncertain_fields : [],
    warnings: Array.isArray(col.warnings) ? col.warnings : [],
    labelData: {
      product_name: productMeta.product_name || null,
      brand: productMeta.brand || null,
      reference_basis: basis,
      reference_quantity: col.reference_quantity || null,
      serving_size_value: servingValue,
      serving_size_unit: servingUnit,
      serving_size_text:
        servingValue !== null && servingUnit ? `${servingValue} ${servingUnit}` : null,
      package_quantity: pkgQty,
      net_weight_text: pkgQty ? `${pkgQty.value} ${pkgQty.unit}` : null,
      servings_per_package: productMeta.servings_per_package ?? null,
      suggestedMeal: 'snacks',
      ...uiNutrients,
    },
  };
}

export function validatePackageScanResponse(payload) {
  if (!payload || typeof payload !== 'object' || !payload.scan_id) {
    throw new Error('Backend label scanner returned an invalid response structure.');
  }

  if (
    payload.status === 'unclear_image' ||
    !Array.isArray(payload.nutrition_columns) ||
    payload.nutrition_columns.length === 0
  ) {
    const msg =
      payload.warnings?.[0] ||
      payload.message ||
      'Nutrition label could not be read reliably. Capture a clearer close-up of the nutrition facts table or enter values manually.';
    const err = new Error(msg);
    err.code = 'UNCLEAR_PHOTOGRAPH';
    err.retryable = true;
    err.manualEntryAvailable = true;
    throw err;
  }

  const productMeta = {
    product_name:
      typeof payload.product_name === 'string' && payload.product_name.trim()
        ? payload.product_name.trim()
        : null,
    brand:
      typeof payload.brand === 'string' && payload.brand.trim()
        ? payload.brand.trim()
        : null,
    package_quantity: payload.package_quantity || null,
    serving_size: payload.serving_size || null,
    servings_per_package: payload.servings_per_package ?? null,
  };

  const columns = payload.nutrition_columns.map((col) =>
    normalizeLabelColumnToUi(col, productMeta)
  );

  return {
    sourceType: 'packaged_scan',
    isMockData: false,
    scanId: payload.scan_id,
    scanLabel: 'FastAPI Packaged Label OCR',
    verificationNotice: LABEL_VERIFICATION_NOTICE,
    warnings: Array.isArray(payload.warnings) ? payload.warnings : [],
    missing_fields: Array.isArray(payload.missing_fields) ? payload.missing_fields : [],
    columns,
    labelData: columns[0].labelData,
  };
}

/**
 * Uploads a packaged nutrition label photograph to `POST /api/nutrition/scan/package`.
 */
export async function analyzePackagedLabelPhotograph(imageAsset, { signal } = {}) {
  try {
    const response = await postScannerMultipart(SCAN_PACKAGE_ENDPOINT, imageAsset, signal);
    return validatePackageScanResponse(response.data);
  } catch (error) {
    if (error?.code === 'UNCLEAR_PHOTOGRAPH' || error?.code === 'INVALID_IMAGE') {
      throw error;
    }
    throw wrapNormalizedError(error, 'Unable to extract nutritional information from this label.');
  }
}

/**
 * Calls deterministic backend portion calculation (`POST /api/nutrition/calculate`).
 */
export async function calculatePackagedPortion({
  labelData,
  consumedQuantity,
  consumedUnit,
  source = 'label_extracted',
  nutrientProvenance = null,
  signal,
}) {
  const check = validatePackagedPortionInputs(labelData, consumedQuantity, consumedUnit);
  if (!check.valid) {
    const validationErr = new Error(check.error);
    validationErr.code = check.code || 'INVALID_PORTION';
    throw validationErr;
  }

  const servingSize =
    labelData.serving_size_value && labelData.serving_size_unit
      ? {
          value: Number(labelData.serving_size_value),
          unit: normalizeQuantityUnit(labelData.serving_size_unit),
        }
      : null;

  const packageQty = resolvePackageQuantity(
    labelData.package_quantity,
    labelData.net_weight_text
  );

  let referenceQty = labelData.reference_quantity || null;
  if (!referenceQty) {
    if (labelData.reference_basis === 'per_100g') {
      referenceQty = { value: 100, unit: 'g' };
    } else if (labelData.reference_basis === 'per_100ml') {
      referenceQty = { value: 100, unit: 'ml' };
    } else if (labelData.reference_basis === 'per_serving' && servingSize) {
      referenceQty = servingSize;
    }
  }

  const payload = {
    nutrition_basis: labelData.reference_basis || 'per_100g',
    reference_quantity: referenceQty,
    reference_nutrients: toBackendNutrientValues(labelData),
    consumed_quantity: {
      value: check.quantity,
      unit: check.unit,
    },
    serving_size: servingSize,
    package_quantity: packageQty,
    packages_consumed: null,
    source,
    nutrient_provenance: nutrientProvenance,
    composition_unchanged: true,
  };

  try {
    const response = await apiClient.post(CALCULATE_PORTION_ENDPOINT, payload, {
      timeout: 12000,
      signal,
    });

    const data = response.data;
    if (!data || !data.consumed_nutrients) {
      throw new Error('Backend portion calculation returned an invalid payload.');
    }

    return {
      consumedQuantity: Number(data.consumed_quantity?.value ?? check.quantity),
      consumedUnit: normalizeQuantityUnit(data.consumed_quantity?.unit ?? check.unit),
      nutritionBasis: data.nutrition_basis,
      calculatedNutrients: fromBackendNutrientValues(data.consumed_nutrients),
      calculatedNutrientsBackend: data.consumed_nutrients,
      nutrientProvenance: data.nutrient_provenance || null,
      warnings: Array.isArray(data.warnings) ? data.warnings : [],
      isMockCalculation: false,
    };
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to calculate portion intake on backend.');
  }
}

export async function createFoodEntry(
  {
    scanId = null,
    sourceItemId = null,
    consumptionEventId = null,
    foodName,
    mealCategory,
    consumptionDate,
    consumedQuantity,
    consumedUnit,
    nutritionBasis = 'per_portion',
    referenceQuantity = null,
    referenceNutrients,
    servingSize = null,
    source = 'user_entered',
    nutrientProvenance = null,
    acknowledgeMissingNutrients = true,
  },
  { idempotencyKey = generateIdempotencyKey(), signal } = {}
) {
  const unit = normalizeQuantityUnit(consumedUnit);
  const qtyVal = Number(consumedQuantity);

  const payload = {
    scan_id: scanId || null,
    source_item_id: sourceItemId || null,
    consumption_event_id: consumptionEventId || null,
    food_name: String(foodName || '').trim(),
    meal_category: mealCategory || 'lunch',
    consumption_date: consumptionDate,
    consumed_quantity: { value: qtyVal, unit },
    nutrition_basis: nutritionBasis,
    reference_quantity: referenceQuantity,
    reference_nutrients: toBackendNutrientValues(referenceNutrients),
    serving_size: servingSize,
    source,
    nutrient_provenance: nutrientProvenance,
    acknowledge_missing_nutrients: Boolean(acknowledgeMissingNutrients),
    composition_unchanged: true,
  };

  try {
    const allow401Retry = !payload.scan_id;
    const response = await executeWithSession(
      (sessionId) =>
        apiClient.post(ENTRIES_ENDPOINT, payload, {
          headers: {
            'X-Session-Id': sessionId,
            'Idempotency-Key': idempotencyKey,
          },
          signal,
        }),
      { allow401Retry, signal }
    );

    return mapBackendFoodEntryToUi(response.data);
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to save food entry.');
  }
}

export async function fetchFoodEntries({ date, mealCategory, signal } = {}) {
  try {
    const params = {};
    if (date) params.date = date;
    if (mealCategory) params.meal_category = mealCategory;

    const response = await executeWithSession(
      (sessionId) =>
        apiClient.get(ENTRIES_ENDPOINT, {
          params,
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );

    if (!Array.isArray(response.data)) {
      throw new Error('Backend returned unexpected entries payload.');
    }

    return response.data.map(mapBackendFoodEntryToUi);
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to load daily food entries.');
  }
}

export async function updateFoodEntry(entryId, patchPayload, { signal } = {}) {
  try {
    const response = await executeWithSession(
      (sessionId) =>
        apiClient.patch(`${ENTRIES_ENDPOINT}/${encodeURIComponent(entryId)}`, patchPayload, {
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );

    return mapBackendFoodEntryToUi(response.data);
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to update food entry.');
  }
}

export async function deleteFoodEntry(entryId, { signal } = {}) {
  try {
    await executeWithSession(
      (sessionId) =>
        apiClient.delete(`${ENTRIES_ENDPOINT}/${encodeURIComponent(entryId)}`, {
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );
    return true;
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to delete food entry.');
  }
}

export async function fetchDailyNutritionSummary(dateKey, { signal } = {}) {
  try {
    const response = await executeWithSession(
      (sessionId) =>
        apiClient.get(DAILY_NUTRITION_ENDPOINT, {
          params: { date: dateKey },
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );

    return mapBackendDailySummaryToUi(response.data);
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to load daily nutrition summary.');
  }
}

export async function updateDayCompletionStatus(dateKey, complete, { signal } = {}) {
  try {
    const response = await executeWithSession(
      (sessionId) =>
        apiClient.put(DAILY_COMPLETE_ENDPOINT, null, {
          params: { date: dateKey, complete: Boolean(complete) },
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );
    return Boolean(response?.data?.day_complete);
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to update day completion status.');
  }
}

export async function fetchEnergyProfile({ signal } = {}) {
  try {
    const response = await executeWithSession(
      (sessionId) =>
        apiClient.get(ENV.ENDPOINTS.NUTRITION_PROFILE, {
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );
    return response.data || null;
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to load energy profile.');
  }
}

export async function saveEnergyProfile(profile, { signal } = {}) {
  try {
    const response = await executeWithSession(
      (sessionId) =>
        apiClient.put(ENV.ENDPOINTS.NUTRITION_PROFILE, profile, {
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );
    return response.data;
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to save energy profile.');
  }
}

export async function fetchDailyLifestyle(dateKey, { signal } = {}) {
  try {
    const response = await executeWithSession(
      (sessionId) =>
        apiClient.get(ENV.ENDPOINTS.LIFESTYLE_DAILY, {
          params: { date: dateKey },
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );
    return response.data || null;
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to load daily lifestyle record.');
  }
}

export async function fetchSimulationHistory(dateKey, { signal } = {}) {
  try {
    const response = await executeWithSession(
      (sessionId) =>
        apiClient.get(ENV.ENDPOINTS.LIFESTYLE_HISTORY, {
          params: { date: dateKey },
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );
    if (!Array.isArray(response.data)) {
      throw new Error('Unable to read saved simulation history.');
    }
    return response.data;
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to load simulation history.');
  }
}

export async function saveDailyLifestyle(payload, { signal } = {}) {
  try {
    const response = await executeWithSession(
      (sessionId) =>
        apiClient.put(ENV.ENDPOINTS.LIFESTYLE_DAILY, payload, {
          headers: { 'X-Session-Id': sessionId },
          signal,
        }),
      { signal }
    );
    return response.data;
  } catch (error) {
    throw wrapNormalizedError(error, 'Failed to save daily lifestyle record.');
  }
}
