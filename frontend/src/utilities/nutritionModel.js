export const MEAL_CATEGORIES = [
  { id: 'breakfast', code: 'M-01', label: 'Breakfast' },
  { id: 'lunch', code: 'M-02', label: 'Lunch' },
  { id: 'dinner', code: 'M-03', label: 'Dinner' },
  { id: 'snacks', code: 'M-04', label: 'Snacks' },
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

/**
 * Computes macro calorie shares (protein = 4 kcal/g, carbs = 4 kcal/g, fats = 9 kcal/g).
 */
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
      100 - Math.round((proteinCal / macroTotalCal) * 100) - Math.round((carbsCal / macroTotalCal) * 100)
    ),
    hasData: true,
  };
}

/**
 * Translates logged nutrition totals into the internal FastAPI contract tier
 * ('low' | 'moderate' | 'high') so the existing simulation endpoint remains
 * compatible without exposing generic diet selectors in the UI.
 */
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
