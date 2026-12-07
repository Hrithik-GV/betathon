export const MEAL_CATEGORIES = [
  { id: 'breakfast', code: 'M-01', label: 'Breakfast' },
  { id: 'lunch', code: 'M-02', label: 'Lunch' },
  { id: 'dinner', code: 'M-03', label: 'Dinner' },
  { id: 'snacks', code: 'M-04', label: 'Snacks' },
];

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

export const EMPTY_NUTRITION_TOTALS = {
  calories: 0,
  protein_g: 0,
  carbs_g: 0,
  fats_g: 0,
  fibre_g: 0,
  sugar_g: 0,
  sodium_mg: 0,
};

export function computeNutritionTotals(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return { ...EMPTY_NUTRITION_TOTALS };
  }

  const raw = entries.reduce(
    (acc, item) => {
      const servings = Number(item.servings) > 0 ? Number(item.servings) : 1;
      acc.calories += (Number(item.calories) || 0) * servings;
      acc.protein_g += (Number(item.protein_g) || 0) * servings;
      acc.carbs_g += (Number(item.carbs_g) || 0) * servings;
      acc.fats_g += (Number(item.fats_g) || 0) * servings;
      acc.fibre_g += (Number(item.fibre_g) || 0) * servings;
      acc.sugar_g += (Number(item.sugar_g) || 0) * servings;
      acc.sodium_mg += (Number(item.sodium_mg) || 0) * servings;
      return acc;
    },
    { ...EMPTY_NUTRITION_TOTALS }
  );

  return {
    calories: Math.round(raw.calories),
    protein_g: Number(raw.protein_g.toFixed(1)),
    carbs_g: Number(raw.carbs_g.toFixed(1)),
    fats_g: Number(raw.fats_g.toFixed(1)),
    fibre_g: Number(raw.fibre_g.toFixed(1)),
    sugar_g: Number(raw.sugar_g.toFixed(1)),
    sodium_mg: Math.round(raw.sodium_mg),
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
  const proteinCal = totals.protein_g * 4;
  const carbsCal = totals.carbs_g * 4;
  const fatsCal = totals.fats_g * 9;
  const macroTotalCal = proteinCal + carbsCal + fatsCal;

  if (macroTotalCal <= 0) {
    return {
      proteinPct: 0,
      carbsPct: 0,
      fatsPct: 0,
      hasData: false,
    };
  }

  return {
    proteinPct: Math.round((proteinCal / macroTotalCal) * 100),
    carbsPct: Math.round((carbsCal / macroTotalCal) * 100),
    fatsPct: Math.max(
      0,
      100 -
        Math.round((proteinCal / macroTotalCal) * 100) -
        Math.round((carbsCal / macroTotalCal) * 100)
    ),
    hasData: true,
  };
}

export function deriveApiDietTierFromNutrition(totals, entryCount) {
  if (!entryCount || entryCount === 0) {
    return 'low';
  }
  if (totals.sugar_g > 60 || totals.sodium_mg > 2400) {
    return 'high';
  }
  if (totals.sugar_g > 36 || totals.sodium_mg > 1700) {
    return 'moderate';
  }
  return 'low';
}

/**
 * Validates consumed quantity and unit compatibility against the extracted label basis.
 */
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

  // Unit compatibility checks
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

/**
 * Computes scaling multiplier from extracted label basis and consumed quantity/unit.
 * Preserves null ('Not Available') values rather than fabricating zeros.
 */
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
