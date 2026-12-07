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
  { value: 'per_serving', label: 'Per Serving', defaultUnit: 'servings' },
];

export const CONSUMED_UNIT_OPTIONS = [
  { value: 'g', label: 'Grams (g)' },
  { value: 'ml', label: 'Millilitres (ml)' },
  { value: 'servings', label: 'Servings' },
];

export const PACKAGED_NUTRIENT_FIELDS = [
  { key: 'calories', label: 'Energy', unit: 'kcal', decimals: 0, step: 1 },
  { key: 'protein_g', label: 'Protein', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'carbs_g', label: 'Carbohydrates', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'fats_g', label: 'Total Fat', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'saturated_fat_g', label: 'Saturated Fat', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'trans_fat_g', label: 'Trans Fat', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'sugar_g', label: 'Total Sugar', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'added_sugar_g', label: 'Added Sugar', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'fibre_g', label: 'Dietary Fibre', unit: 'g', decimals: 1, step: 0.1 },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg', decimals: 0, step: 1 },
];

export const DAILY_NUTRIENT_KEYS = [
  { key: 'calories', label: 'Total Calories', unit: 'kcal', decimals: 0 },
  { key: 'protein_g', label: 'Protein', unit: 'g', decimals: 1 },
  { key: 'carbs_g', label: 'Carbohydrates', unit: 'g', decimals: 1 },
  { key: 'fats_g', label: 'Total Fat', unit: 'g', decimals: 1 },
  { key: 'fibre_g', label: 'Dietary Fibre', unit: 'g', decimals: 1 },
  { key: 'sugar_g', label: 'Total Sugar', unit: 'g', decimals: 1 },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg', decimals: 0 },
];

export const EMPTY_NUTRITION_TOTALS = {
  calories: 0,
  protein_g: 0,
  carbs_g: 0,
  fats_g: 0,
  fibre_g: 0,
  sugar_g: 0,
  sodium_mg: 0,
  incompleteFields: {},
  hasIncompleteTotals: false,
};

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

export function getCurrentTimeHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

/**
 * Sums daily nutrition totals across logged entries without ever treating
 * missing (`null` / `undefined`) nutrient values as zero.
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
      const servings = Number(item.servings) > 0 ? Number(item.servings) : 1;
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
      sum += num * servings;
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

export function deriveApiDietTierFromNutrition(totals, entryCount) {
  if (!entryCount || entryCount === 0) {
    return 'low';
  }
  const sugar = totals.sugar_g ?? 0;
  const sodium = totals.sodium_mg ?? 0;
  if (sugar > 60 || sodium > 2400) {
    return 'high';
  }
  if (sugar > 36 || sodium > 1700) {
    return 'moderate';
  }
  return 'low';
}

export function validatePackagedPortionInputs(label, rawQuantity, unit) {
  if (!label) {
    return { valid: false, error: 'Missing label data.' };
  }

  const basis = label.reference_basis;
  const servingVal =
    label.serving_size_value !== null && label.serving_size_value !== undefined
      ? Number(label.serving_size_value)
      : null;
  const servingUnit = label.serving_size_unit || null;

  if (!['g', 'ml', 'servings'].includes(unit)) {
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
    if (unit === 'servings' && (!servingVal || servingVal <= 0 || servingUnit !== 'g')) {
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
    if (unit === 'servings' && (!servingVal || servingVal <= 0 || servingUnit !== 'ml')) {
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

  const maxAllowed = unit === 'servings' ? 50 : 5000;
  if (qty > maxAllowed) {
    return {
      valid: false,
      code: 'INVALID_QUANTITY',
      error: `Consumed quantity exceeds maximum limit (${maxAllowed} ${unit}).`,
    };
  }

  return { valid: true, error: null, quantity: qty };
}

export function computeMockPackagedPortion(label, rawQuantity, unit) {
  const check = validatePackagedPortionInputs(label, rawQuantity, unit);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const qty = check.quantity;
  const basis = label.reference_basis;
  const servingVal = Number(label.serving_size_value);

  let multiplier = 1;
  if (basis === 'per_100g' || basis === 'per_100ml') {
    if (unit === 'servings') {
      multiplier = (qty * servingVal) / 100;
    } else {
      multiplier = qty / 100;
    }
  } else if (basis === 'per_serving') {
    if (unit === 'servings') {
      multiplier = qty;
    } else {
      multiplier = qty / servingVal;
    }
  }

  const calculated = {};
  PACKAGED_NUTRIENT_FIELDS.forEach((field) => {
    const raw = label[field.key];
    if (raw === null || raw === undefined || raw === '') {
      calculated[field.key] = null;
      return;
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      calculated[field.key] = null;
      return;
    }
    const scaled = num * multiplier;
    calculated[field.key] =
      field.decimals === 0 ? Math.round(scaled) : Number(scaled.toFixed(field.decimals));
  });

  return {
    multiplier: Number(multiplier.toFixed(4)),
    consumedQuantity: qty,
    consumedUnit: unit,
    calculatedNutrients: calculated,
    isMockCalculation: true,
  };
}
