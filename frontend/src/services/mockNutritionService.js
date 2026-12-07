import { computeMockPackagedPortion } from '../utilities/nutritionModel.js';

/**
 * Development-only mock nutrition scanning & sample log service.
 * All records are explicitly tagged `isMockData: true` so they are never
 * mistaken for real user nutrition history or live Gemini backend results.
 */

const MOCK_SCAN_LATENCY_MS = 450;

export const ESTIMATION_NOTICE =
  'Meal photograph nutrition figures are approximations only and depend on actual portion sizes, ingredients, and preparation methods. Review and edit any item before logging.';

export const LABEL_VERIFICATION_NOTICE =
  'Optical extraction from printed packaging can misread small digits or omit optional rows. Verify all printed values—missing fields remain Not Available until entered.';

export const MOCK_MEAL_SCAN_PRESETS = [
  {
    id: 'mock-meal-bowl',
    label: 'Grilled Chicken, Quinoa & Greens Plate',
    suggestedMeal: 'lunch',
    detected_items: [
      {
        id: 'item-chicken',
        name: 'Grilled Chicken Breast',
        portion_size: '150 g',
        calories: 248,
        protein_g: 46.5,
        carbs_g: 0,
        fats_g: 5.4,
        fibre_g: 0,
        sugar_g: 0,
        sodium_mg: 320,
      },
      {
        id: 'item-quinoa',
        name: 'Cooked Quinoa',
        portion_size: '1 cup (185 g)',
        calories: 222,
        protein_g: 8.1,
        carbs_g: 39.4,
        fats_g: 3.6,
        fibre_g: 5.2,
        sugar_g: 1.6,
        sodium_mg: 13,
      },
      {
        id: 'item-greens',
        name: 'Steamed Broccoli & Olive Oil Drizzle',
        portion_size: '120 g',
        calories: 92,
        protein_g: 3.1,
        carbs_g: 7.4,
        fats_g: 6.2,
        fibre_g: 3.4,
        sugar_g: 1.8,
        sodium_mg: 145,
      },
    ],
  },
  {
    id: 'mock-meal-oats',
    label: 'Oatmeal Bowl with Almonds & Berries',
    suggestedMeal: 'breakfast',
    detected_items: [
      {
        id: 'item-oats',
        name: 'Rolled Oats (Cooked in Water)',
        portion_size: '1 bowl (230 g)',
        calories: 165,
        protein_g: 5.9,
        carbs_g: 28.0,
        fats_g: 3.2,
        fibre_g: 4.0,
        sugar_g: 1.1,
        sodium_mg: 75,
      },
      {
        id: 'item-almonds',
        name: 'Sliced Roasted Almonds',
        portion_size: '20 g',
        calories: 116,
        protein_g: 4.2,
        carbs_g: 4.3,
        fats_g: 10.0,
        fibre_g: 2.5,
        sugar_g: 0.9,
        sodium_mg: 1,
      },
      {
        id: 'item-berries',
        name: 'Fresh Blueberries',
        portion_size: '80 g',
        calories: 46,
        protein_g: 0.6,
        carbs_g: 11.6,
        fats_g: 0.3,
        fibre_g: 1.9,
        sugar_g: 8.0,
        sodium_mg: 1,
      },
    ],
  },
  {
    id: 'mock-meal-lentil',
    label: 'Lentil Curry, Brown Rice & Roasted Vegetables',
    suggestedMeal: 'dinner',
    detected_items: [
      {
        id: 'item-lentils',
        name: 'Spiced Red Lentils (Dal)',
        portion_size: '1 cup (210 g)',
        calories: 230,
        protein_g: 15.8,
        carbs_g: 36.2,
        fats_g: 2.8,
        fibre_g: 11.2,
        sugar_g: 3.1,
        sodium_mg: 380,
      },
      {
        id: 'item-rice',
        name: 'Steamed Brown Rice',
        portion_size: '1 cup (180 g)',
        calories: 215,
        protein_g: 4.5,
        carbs_g: 44.8,
        fats_g: 1.6,
        fibre_g: 3.2,
        sugar_g: 0.7,
        sodium_mg: 8,
      },
    ],
  },
];

/**
 * Mock printed backside nutrition labels using realistic `null` values
 * for nutrients omitted or unreadable on packaging.
 */
export const MOCK_PACKAGED_LABEL_PRESETS = [
  {
    id: 'mock-label-granola',
    product_name: 'Whole-Grain Oat & Almond Granola',
    reference_basis: 'per_100g',
    serving_size_value: 45,
    serving_size_unit: 'g',
    serving_size_text: '45 g (1/2 cup)',
    net_weight_text: '450 g',
    suggestedMeal: 'breakfast',
    calories: 432,
    protein_g: 11.2,
    carbs_g: 61.5,
    fats_g: 15.8,
    saturated_fat_g: 2.4,
    trans_fat_g: 0,
    sugar_g: 14.2,
    added_sugar_g: 11.0,
    fibre_g: 8.6,
    sodium_mg: 185,
  },
  {
    id: 'mock-label-drink',
    product_name: 'Sparkling Botanical Citrus Drink',
    reference_basis: 'per_100ml',
    serving_size_value: 250,
    serving_size_unit: 'ml',
    serving_size_text: '250 ml (1 can)',
    net_weight_text: '250 ml',
    suggestedMeal: 'snacks',
    calories: 38,
    protein_g: 0,
    carbs_g: 9.2,
    fats_g: 0,
    saturated_fat_g: null,
    trans_fat_g: null,
    sugar_g: 8.8,
    added_sugar_g: 8.5,
    fibre_g: null,
    sodium_mg: 18,
  },
  {
    id: 'mock-label-bar',
    product_name: 'Roasted Peanut & Dark Cocoa Bar',
    reference_basis: 'per_serving',
    serving_size_value: 40,
    serving_size_unit: 'g',
    serving_size_text: '1 bar (40 g)',
    net_weight_text: '160 g (4 bars)',
    suggestedMeal: 'snacks',
    calories: 196,
    protein_g: 7.4,
    carbs_g: 17.8,
    fats_g: 10.6,
    saturated_fat_g: 3.1,
    trans_fat_g: null,
    sugar_g: 6.4,
    added_sugar_g: null,
    fibre_g: 3.8,
    sodium_mg: 92,
  },
];

export const MOCK_SAMPLE_DAY_LOG = [
  {
    ...MOCK_MEAL_SCAN_PRESETS[1].detected_items[0],
    servingLabel: MOCK_MEAL_SCAN_PRESETS[1].detected_items[0].portion_size,
    entryId: 'demo-entry-1',
    mealCategory: 'breakfast',
    mealTime: '08:15',
    sourceType: 'meal_scan',
    isMockData: true,
    servings: 1,
  },
  {
    ...MOCK_MEAL_SCAN_PRESETS[0].detected_items[0],
    servingLabel: MOCK_MEAL_SCAN_PRESETS[0].detected_items[0].portion_size,
    entryId: 'demo-entry-2',
    mealCategory: 'lunch',
    mealTime: '13:05',
    sourceType: 'meal_scan',
    isMockData: true,
    servings: 1,
  },
  {
    id: 'demo-pkg-drink',
    name: 'Sparkling Botanical Citrus Drink',
    servingLabel: '250 ml',
    entryId: 'demo-entry-3',
    mealCategory: 'snacks',
    mealTime: '16:30',
    sourceType: 'packaged_scan',
    isMockData: true,
    servings: 1,
    calories: 95,
    protein_g: 0,
    carbs_g: 23.0,
    fats_g: 0,
    fibre_g: null,
    sugar_g: 22.0,
    sodium_mg: 45,
  },
];

export const MOCK_PREVIOUS_DAY_LOG = [
  {
    ...MOCK_MEAL_SCAN_PRESETS[2].detected_items[0],
    servingLabel: MOCK_MEAL_SCAN_PRESETS[2].detected_items[0].portion_size,
    entryId: 'demo-prev-1',
    mealCategory: 'dinner',
    mealTime: '19:45',
    sourceType: 'manual',
    isMockData: true,
    servings: 1,
  },
  {
    ...MOCK_MEAL_SCAN_PRESETS[2].detected_items[1],
    servingLabel: MOCK_MEAL_SCAN_PRESETS[2].detected_items[1].portion_size,
    entryId: 'demo-prev-2',
    mealCategory: 'dinner',
    mealTime: '19:45',
    sourceType: 'meal_scan',
    isMockData: true,
    servings: 1,
  },
];

function waitWithSignal(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
        return;
      }
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true }
      );
    }
  });
}

export async function simulateMockMealScan({ presetId, fileName, signal } = {}) {
  await waitWithSignal(MOCK_SCAN_LATENCY_MS, signal);

  const selected =
    MOCK_MEAL_SCAN_PRESETS.find((item) => item.id === presetId) ||
    MOCK_MEAL_SCAN_PRESETS[0];

  return {
    sourceType: 'meal_scan',
    isMockData: true,
    ai_source: 'mock_development',
    scanLabel: fileName ? `Mock analysis for "${fileName}"` : `Mock sample: ${selected.label}`,
    suggestedMeal: selected.suggestedMeal,
    estimationNotice: ESTIMATION_NOTICE,
    detected_items: selected.detected_items.map((item, idx) => ({
      ...item,
      id: `${item.id}-${Date.now()}-${idx}`,
    })),
  };
}

export async function simulateMockPackagedLabelScan({ presetId, fileName, signal } = {}) {
  await waitWithSignal(MOCK_SCAN_LATENCY_MS, signal);

  const selected =
    MOCK_PACKAGED_LABEL_PRESETS.find((item) => item.id === presetId) ||
    MOCK_PACKAGED_LABEL_PRESETS[0];

  return {
    sourceType: 'packaged_scan',
    isMockData: true,
    ai_source: 'mock_development',
    scanLabel: fileName
      ? `Mock label extraction for "${fileName}"`
      : `Mock label: ${selected.product_name}`,
    verificationNotice: LABEL_VERIFICATION_NOTICE,
    labelData: { ...selected },
  };
}

export async function simulateMockPackagedPortion({ label, quantity, unit, signal } = {}) {
  await waitWithSignal(120, signal);
  return computeMockPackagedPortion(label, quantity, unit);
}
