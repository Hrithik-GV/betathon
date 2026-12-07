export const MEAL_CATEGORIES = [
  { id: 'breakfast', code: 'M-01', label: 'Breakfast' },
  { id: 'lunch', code: 'M-02', label: 'Lunch' },
  { id: 'dinner', code: 'M-03', label: 'Dinner' },
  { id: 'snacks', code: 'M-04', label: 'Snacks' },
];

export const ENTRY_SOURCE_META = {
  meal_scan: {
    key: 'meal_scan',
    label: 'AI-Estimated Meal Photo',
    shortLabel: 'AI Meal Photo',
  },
  packaged_scan: {
    key: 'packaged_scan',
    label: 'Extracted Packaged Label',
    shortLabel: 'Packaged Label',
  },
  manual: {
    key: 'manual',
    label: 'Manually Entered Nutrition',
    shortLabel: 'Manual Entry',
  },
};

export function getEntrySourceMeta(sourceType) {
  return ENTRY_SOURCE_META[sourceType] || ENTRY_SOURCE_META.manual;
}

export const REFERENCE_BASIS_OPTIONS = [
  { value: 'per_100g', label: 'Per 100 g', defaultUnit: 'g' },
  { value: 'per_100ml', label: 'Per 100 ml', defaultUnit: 'ml' },
  { value: 'per_serving', label: 'Per Serving', defaultUnit: 'serving' },
];

// Matches backend schemas/lifestyle.py QuantityUnit: Literal["g", "ml", "serving"]
export const CONSUMED_UNIT_OPTIONS = [
  { value: 'g', label: 'Grams (g)' },
  { value: 'ml', label: 'Millilitres (ml)' },
  { value: 'serving', label: 'Servings' },
];

export function normalizeQuantityUnit(unit) {
  if (unit === 'servings') return 'serving';
  if (unit === 'g' || unit === 'ml' || unit === 'serving') return unit;
  return 'serving';
}

export function formatQuantityLabel(value, unit) {
  if (value === null || value === undefined) return '—';
  const normalized = normalizeQuantityUnit(unit);
  if (normalized === 'serving') {
    return `${value} ${Number(value) === 1 ? 'serving' : 'servings'}`;
  }
  return `${value} ${normalized}`;
}

export const PACKAGED_NUTRIENT_FIELDS = [
  { key: 'calories', backendKey: 'calories_kcal', label: 'Energy', unit: 'kcal', decimals: 0, step: 1 },
  { key: 'protein_g', backendKey: 'protein_g', label: 'Protein', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'carbs_g', backendKey: 'carbohydrates_g', label: 'Carbohydrates', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'fats_g', backendKey: 'fat_g', label: 'Total Fat', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'saturated_fat_g', backendKey: 'saturated_fat_g', label: 'Saturated Fat', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'trans_fat_g', backendKey: 'trans_fat_g', label: 'Trans Fat', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'sugar_g', backendKey: 'total_sugar_g', label: 'Total Sugar', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'added_sugar_g', backendKey: 'added_sugar_g', label: 'Added Sugar', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'fibre_g', backendKey: 'fibre_g', label: 'Dietary Fibre', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'sodium_mg', backendKey: 'sodium_mg', label: 'Sodium', unit: 'mg', decimals: 0, step: 1 },
];

export const DAILY_NUTRIENT_KEYS = [
  { key: 'calories', backendKey: 'calories_kcal', label: 'Total Calories', unit: 'kcal', decimals: 0 },
  { key: 'protein_g', backendKey: 'protein_g', label: 'Protein', unit: 'g', decimals: 1 },
  { key: 'carbs_g', backendKey: 'carbohydrates_g', label: 'Carbohydrates', unit: 'g', decimals: 1 },
  { key: 'fats_g', backendKey: 'fat_g', label: 'Total Fat', unit: 'g', decimals: 1 },
  { key: 'fibre_g', backendKey: 'fibre_g', label: 'Dietary Fibre', unit: 'g', decimals: 1 },
  { key: 'sugar_g', backendKey: 'total_sugar_g', label: 'Total Sugar', unit: 'g', decimals: 1 },
  { key: 'sodium_mg', backendKey: 'sodium_mg', label: 'Sodium', unit: 'mg', decimals: 0 },
];

export const CANONICAL_NUTRIENT_KEYS = PACKAGED_NUTRIENT_FIELDS.map((f) => f.backendKey);

export const EMPTY_NUTRITION_TOTALS = {
  calories: 0,
  protein_g: 0,
  carbs_g: 0,
  fats_g: 0,
  saturated_fat_g: 0,
  trans_fat_g: 0,
  fibre_g: 0,
  sugar_g: 0,
  added_sugar_g: 0,
  sodium_mg: 0,
  incompleteFields: {},
  hasIncompleteTotals: false,
};

export function toNullableNonNegativeNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

/**
 * Converts a UI nutrient object or partial backend NutrientValues object into
 * the strict 10-field backend `NutrientValues` payload (`extra="forbid"`).
 * Unknown fields remain `null` and are NEVER converted to `0`.
 */
export function toBackendNutrientValues(source = {}) {
  const safe = source || {};
  return {
    calories_kcal: toNullableNonNegativeNumber(safe.calories_kcal ?? safe.calories),
    protein_g: toNullableNonNegativeNumber(safe.protein_g),
    carbohydrates_g: toNullableNonNegativeNumber(safe.carbohydrates_g ?? safe.carbs_g),
    fat_g: toNullableNonNegativeNumber(safe.fat_g ?? safe.fats_g),
    saturated_fat_g: toNullableNonNegativeNumber(safe.saturated_fat_g),
    trans_fat_g: toNullableNonNegativeNumber(safe.trans_fat_g),
    fibre_g: toNullableNonNegativeNumber(safe.fibre_g ?? safe.fiber_g),
    total_sugar_g: toNullableNonNegativeNumber(safe.total_sugar_g ?? safe.sugar_g),
    added_sugar_g: toNullableNonNegativeNumber(safe.added_sugar_g),
    sodium_mg: toNullableNonNegativeNumber(safe.sodium_mg),
  };
}

/**
 * Converts backend `NutrientValues` into UI keys (`calories`, `carbs_g`, `fats_g`, `sugar_g`, etc.),
 * strictly preserving `null` values.
 */
export function fromBackendNutrientValues(backendNutrients = {}) {
  const safe = backendNutrients || {};
  return {
    calories: toNullableNonNegativeNumber(safe.calories_kcal),
    protein_g: toNullableNonNegativeNumber(safe.protein_g),
    carbs_g: toNullableNonNegativeNumber(safe.carbohydrates_g),
    fats_g: toNullableNonNegativeNumber(safe.fat_g),
    saturated_fat_g: toNullableNonNegativeNumber(safe.saturated_fat_g),
    trans_fat_g: toNullableNonNegativeNumber(safe.trans_fat_g),
    fibre_g: toNullableNonNegativeNumber(safe.fibre_g),
    sugar_g: toNullableNonNegativeNumber(safe.total_sugar_g),
    added_sugar_g: toNullableNonNegativeNumber(safe.added_sugar_g),
    sodium_mg: toNullableNonNegativeNumber(safe.sodium_mg),
  };
}

export function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  const ry = dt.getFullYear();
  const rm = String(dt.getMonth() + 1).padStart(2, '0');
  const rd = String(dt.getDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function formatIsoTimeHHMM(isoTimestamp) {
  if (!isoTimestamp) return '—';
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return '—';
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

/**
 * Infers primary UI entry source category from backend per-nutrient provenance.
 */
export function inferEntrySourceType(entry) {
  const provValues = Object.values(entry?.nutrient_provenance || {}).filter(Boolean);
  if (provValues.includes('ai_estimated')) return 'meal_scan';
  if (provValues.includes('label_extracted')) return 'packaged_scan';
  if (
    entry?.nutrition_basis &&
    ['per_100g', 'per_100ml', 'per_serving'].includes(entry.nutrition_basis) &&
    entry?.scan_id
  ) {
    return 'packaged_scan';
  }
  return 'manual';
}

/**
 * Maps a confirmed backend `FoodEntry` schema object to UI entry shape.
 */
export function mapBackendFoodEntryToUi(entry) {
  const consumedUi = fromBackendNutrientValues(entry.calculated_consumed_nutrients);
  const referenceUi = fromBackendNutrientValues(entry.original_reference_nutrients);
  const provValues = Object.values(entry.nutrient_provenance || {}).filter(Boolean);

  return {
    entryId: entry.entry_id,
    revision: entry.revision,
    scanId: entry.scan_id || null,
    sourceItemId: entry.source_item_id || null,
    name: entry.food_name,
    mealCategory: entry.meal_category,
    consumptionDate: entry.consumption_date,
    consumedQuantity: entry.consumed_quantity,
    consumedUnit: entry.consumed_unit,
    servingLabel: formatQuantityLabel(entry.consumed_quantity, entry.consumed_unit),
    nutritionBasis: entry.nutrition_basis,
    referenceQuantity: entry.reference_quantity || null,
    originalReferenceNutrients: entry.original_reference_nutrients,
    referenceNutrientsUi: referenceUi,
    calculatedNutrientsBackend: entry.calculated_consumed_nutrients,
    nutrientProvenance: entry.nutrient_provenance || {},
    sourceType: inferEntrySourceType(entry),
    hasUserCorrections: provValues.includes('user_corrected'),
    warnings: Array.isArray(entry.warnings) ? entry.warnings : [],
    mealTime: formatIsoTimeHHMM(entry.created_at),
    createdAt: entry.created_at,
    updatedAt: entry.updated_at,
    isMockData: false,
    ...consumedUi,
  };
}

/**
 * Converts backend `DailyNutritionSummary` (`GET /api/nutrition/daily`) into UI totals.
 * Never treats missing (`null`) nutrients as zero when entries exist.
 */
export function mapBackendDailySummaryToUi(summary) {
  if (!summary || summary.entry_count === 0) {
    return {
      totals: {
        ...EMPTY_NUTRITION_TOTALS,
        incompleteFields: {},
        hasIncompleteTotals: false,
      },
      entryCount: 0,
      dayComplete: Boolean(summary?.day_complete),
      containsEstimates: false,
      estimatedEntryCount: 0,
      labelDerivedEntryCount: 0,
      estimatedEnergyExpenditureKcal: summary?.estimated_energy_expenditure_kcal ?? null,
      estimatedEnergyBalanceKcal: null,
      warnings: Array.isArray(summary?.warnings) ? summary.warnings : [],
      meals: summary?.meals || null,
    };
  }

  const mappedTotals = fromBackendNutrientValues(summary.totals);
  const incompleteFields = {};

  PACKAGED_NUTRIENT_FIELDS.forEach(({ key, backendKey }) => {
    const cov = summary.nutrient_coverage?.[backendKey];
    if (cov && cov.unknown_entries > 0) {
      incompleteFields[key] = cov.unknown_entries;
    }
  });

  return {
    totals: {
      ...mappedTotals,
      incompleteFields,
      hasIncompleteTotals: Object.keys(incompleteFields).length > 0,
    },
    entryCount: summary.entry_count,
    dayComplete: Boolean(summary.day_complete),
    containsEstimates: Boolean(summary.contains_estimates),
    estimatedEntryCount: summary.estimated_entry_count || 0,
    labelDerivedEntryCount: summary.label_derived_entry_count || 0,
    estimatedEnergyExpenditureKcal: summary.estimated_energy_expenditure_kcal ?? null,
    estimatedEnergyBalanceKcal: summary.estimated_energy_balance_kcal ?? null,
    warnings: Array.isArray(summary.warnings) ? summary.warnings : [],
    meals: summary.meals || null,
  };
}

/**
 * Fallback client-side summation across UI entries when daily summary hasn't loaded yet,
 * preserving `null` values cleanly.
 */
export function computeNutritionTotals(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return {
      ...EMPTY_NUTRITION_TOTALS,
      incompleteFields: {},
      hasIncompleteTotals: false,
    };
  }

  const result = {};
  const incompleteFields = {};

  DAILY_NUTRIENT_KEYS.forEach(({ key, decimals }) => {
    let knownCount = 0;
    let missingCount = 0;
    let sum = 0;

    entries.forEach((item) => {
      const rawVal = item[key];
      if (rawVal === null || rawVal === undefined || rawVal === '') {
        missingCount += 1;
        return;
      }
      const num = Number(rawVal);
      if (!Number.isFinite(num)) {
        missingCount += 1;
        return;
      }
      knownCount += 1;
      sum += num;
    });

    if (missingCount > 0) {
      incompleteFields[key] = missingCount;
    }

    if (knownCount === 0) {
      result[key] = null;
    } else {
      result[key] = decimals === 0 ? Math.round(sum) : Number(sum.toFixed(decimals));
    }
  });

  return {
    ...result,
    incompleteFields,
    hasIncompleteTotals: Object.keys(incompleteFields).length > 0,
  };
}

export function groupEntriesByMeal(entries) {
  const grouped = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: [],
  };

  if (!Array.isArray(entries)) return grouped;

  entries.forEach((entry) => {
    const key = Object.prototype.hasOwnProperty.call(grouped, entry.mealCategory)
      ? entry.mealCategory
      : 'snacks';
    grouped[key].push(entry);
  });

  return grouped;
}

export function computeMacroDistribution(totals) {
  const proteinVal = totals.protein_g ?? 0;
  const carbsVal = totals.carbs_g ?? 0;
  const fatsVal = totals.fats_g ?? 0;

  const proteinCal = proteinVal * 4;
  const carbsCal = carbsVal * 4;
  const fatsCal = fatsVal * 9;
  const macroTotalCal = proteinCal + carbsCal + fatsCal;

  const hasIncompleteMacros = Boolean(
    totals.incompleteFields?.protein_g ||
      totals.incompleteFields?.carbs_g ||
      totals.incompleteFields?.fats_g
  );

  if (macroTotalCal <= 0) {
    return {
      proteinPct: 0,
      carbsPct: 0,
      fatsPct: 0,
      hasData: false,
      hasIncompleteMacros,
    };
  }

  const proteinPct = Math.round((proteinCal / macroTotalCal) * 100);
  const carbsPct = Math.round((carbsCal / macroTotalCal) * 100);

  return {
    proteinPct,
    carbsPct,
    fatsPct: Math.max(0, 100 - proteinPct - carbsPct),
    hasData: true,
    hasIncompleteMacros,
  };
}

/**
 * Validates consumed quantity + unit against label basis & serving size before
 * calling `POST /api/nutrition/calculate`. Matches `backend/services/health_engine.py`.
 */
export function validatePackagedPortionInputs(label, rawQuantity, rawUnit) {
  if (!label) {
    return { valid: false, error: 'Missing label data.' };
  }

  const unit = normalizeQuantityUnit(rawUnit);
  const basis = label.reference_basis;
  const servingVal =
    label.serving_size_value !== null && label.serving_size_value !== undefined
      ? Number(label.serving_size_value)
      : null;
  const servingUnit = label.serving_size_unit || null;

  if (!['g', 'ml', 'serving'].includes(unit)) {
    return { valid: false, error: 'Select grams (g), millilitres (ml), or servings.' };
  }

  if (basis === 'per_100g') {
    if (unit === 'ml') {
      return {
        valid: false,
        code: 'INCOMPATIBLE_UNIT',
        error:
          'Incompatible unit: This label uses a "per 100 g" basis and cannot be converted from millilitres (ml). Choose grams (g) or servings.',
      };
    }
    if (unit === 'serving' && (!servingVal || servingVal <= 0 || servingUnit !== 'g')) {
      return {
        valid: false,
        code: 'INCOMPATIBLE_UNIT',
        error:
          'Cannot calculate by servings because a gram-based serving size is Not Available on this label. Enter grams (g) or fill in the serving size in grams.',
      };
    }
  } else if (basis === 'per_100ml') {
    if (unit === 'g') {
      return {
        valid: false,
        code: 'INCOMPATIBLE_UNIT',
        error:
          'Incompatible unit: This liquid label uses a "per 100 ml" basis and cannot be converted from grams (g). Choose millilitres (ml) or servings.',
      };
    }
    if (unit === 'serving' && (!servingVal || servingVal <= 0 || servingUnit !== 'ml')) {
      return {
        valid: false,
        code: 'INCOMPATIBLE_UNIT',
        error:
          'Cannot calculate by servings because a millilitre-based serving size is Not Available on this label. Enter millilitres (ml) or fill in the serving size in ml.',
      };
    }
  } else if (basis === 'per_serving') {
    if (unit === 'g' && (!servingVal || servingVal <= 0 || servingUnit !== 'g')) {
      return {
        valid: false,
        code: 'INCOMPATIBLE_UNIT',
        error:
          'Incompatible unit: This "per serving" label does not specify a valid serving weight in grams (g). Choose servings or provide serving size in grams.',
      };
    }
    if (unit === 'ml' && (!servingVal || servingVal <= 0 || servingUnit !== 'ml')) {
      return {
        valid: false,
        code: 'INCOMPATIBLE_UNIT',
        error:
          'Incompatible unit: This "per serving" label does not specify a valid serving volume in millilitres (ml). Choose servings or provide serving size in ml.',
      };
    }
  } else if (basis === 'unknown') {
    if (
      label.reference_quantity &&
      label.reference_quantity.unit !== unit
    ) {
      return {
        valid: false,
        code: 'UNKNOWN_NUTRITION_BASIS',
        error: `Select a known reference basis (Per 100 g, Per 100 ml, or Per Serving) or match unit (${label.reference_quantity.unit}).`,
      };
    }
    if (!label.reference_quantity && unit !== 'serving') {
      return {
        valid: false,
        code: 'UNKNOWN_NUTRITION_BASIS',
        error: 'Select a valid reference basis (Per 100 g, Per 100 ml, or Per Serving) before scaling by weight or volume.',
      };
    }
  }

  if (rawQuantity === '' || rawQuantity === null || rawQuantity === undefined) {
    return { valid: false, code: 'INVALID_QUANTITY', error: 'Consumed quantity is required.' };
  }

  const qty = Number(rawQuantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    return {
      valid: false,
      code: 'INVALID_QUANTITY',
      error: 'Consumed quantity must be greater than 0.',
    };
  }

  const maxAllowed = unit === 'serving' ? 100 : 10000;
  if (qty > maxAllowed) {
    return {
      valid: false,
      code: 'INVALID_QUANTITY',
      error: `Consumed quantity exceeds maximum limit (${maxAllowed} ${unit}).`,
    };
  }

  return { valid: true, error: null, quantity: qty, unit };
}

/**
 * Parses package quantity from structured backend object or text like "450 g".
 */
export function resolvePackageQuantity(structuredPkgQty, netWeightText) {
  if (
    structuredPkgQty &&
    Number(structuredPkgQty.value) > 0 &&
    ['g', 'ml', 'serving'].includes(structuredPkgQty.unit)
  ) {
    return { value: Number(structuredPkgQty.value), unit: structuredPkgQty.unit };
  }
  if (typeof netWeightText === 'string' && netWeightText.trim()) {
    const match = netWeightText.trim().match(/(\d+(?:\.\d+)?)\s*(g|ml)\b/i);
    if (match) {
      const val = Number(match[1]);
      const unit = match[2].toLowerCase();
      if (Number.isFinite(val) && val > 0 && (unit === 'g' || unit === 'ml')) {
        return { value: val, unit };
      }
    }
  }
  return null;
}

export function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `bv-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
