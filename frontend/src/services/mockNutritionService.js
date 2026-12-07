/**
 * Development-only mock nutrition scanning & sample log service.
 * All records are explicitly tagged `isMockData: true` so they are never
 * mistaken for real user nutrition history or live Gemini backend results.
 */

const MOCK_SCAN_LATENCY_MS = 450;

export const ESTIMATION_NOTICE =
  'Meal photograph nutrition figures are approximations only and depend on actual portion sizes, ingredients, and preparation methods. Review and edit any item before logging.';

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

export const MOCK_PACKAGED_FOOD_PRESETS = [
  {
    id: 'mock-pkg-yogurt',
    barcode: '8901000001012',
    name: 'Unsweetened Strained Yogurt',
    servingLabel: '1 tub (170 g)',
    suggestedMeal: 'snacks',
    calories: 130,
    protein_g: 17.0,
    carbs_g: 6.5,
    fats_g: 3.5,
    fibre_g: 0,
    sugar_g: 5.0,
    sodium_mg: 65,
  },
  {
    id: 'mock-pkg-crisps',
    barcode: '8901000002040',
    name: 'Kettle-Cooked Salted Potato Crisps',
    servingLabel: '1 pack (45 g)',
    suggestedMeal: 'snacks',
    calories: 240,
    protein_g: 3.0,
    carbs_g: 24.0,
    fats_g: 14.5,
    fibre_g: 2.0,
    sugar_g: 1.0,
    sodium_mg: 310,
  },
  {
    id: 'mock-pkg-bar',
    barcode: '8901000003092',
    name: 'Roasted Nut & Honey Oat Bar',
    servingLabel: '1 bar (40 g)',
    suggestedMeal: 'snacks',
    calories: 190,
    protein_g: 5.5,
    carbs_g: 22.0,
    fats_g: 9.0,
    fibre_g: 3.2,
    sugar_g: 9.5,
    sodium_mg: 125,
  },
];

export const MOCK_SAMPLE_DAY_LOG = [
  {
    ...MOCK_MEAL_SCAN_PRESETS[1].detected_items[0],
    servingLabel: MOCK_MEAL_SCAN_PRESETS[1].detected_items[0].portion_size,
    entryId: 'demo-entry-1',
    mealCategory: 'breakfast',
    sourceType: 'meal_scan',
    isMockData: true,
    servings: 1,
  },
  {
    ...MOCK_MEAL_SCAN_PRESETS[0].detected_items[0],
    servingLabel: MOCK_MEAL_SCAN_PRESETS[0].detected_items[0].portion_size,
    entryId: 'demo-entry-2',
    mealCategory: 'lunch',
    sourceType: 'meal_scan',
    isMockData: true,
    servings: 1,
  },
  {
    ...MOCK_PACKAGED_FOOD_PRESETS[0],
    entryId: 'demo-entry-3',
    mealCategory: 'snacks',
    sourceType: 'packaged_scan',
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

/**
 * Simulates multi-item AI meal photo analysis using clearly labeled mock data
 * until Member 2 exposes the FastAPI meal-analysis endpoint.
 */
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

/**
 * Simulates a Packaged Food barcode/label scan using clearly labeled mock data.
 */
export async function simulateMockPackagedScan({ presetId, barcode, fileName, signal } = {}) {
  await waitWithSignal(MOCK_SCAN_LATENCY_MS, signal);

  const byBarcode = barcode
    ? MOCK_PACKAGED_FOOD_PRESETS.find((item) => item.barcode === barcode.trim())
    : null;
  const selected =
    byBarcode ||
    MOCK_PACKAGED_FOOD_PRESETS.find((item) => item.id === presetId) ||
    MOCK_PACKAGED_FOOD_PRESETS[0];

  return {
    ...selected,
    barcode: barcode?.trim() || selected.barcode,
    sourceType: 'packaged_scan',
    scanLabel: fileName
      ? `Mock label for "${fileName}"`
      : barcode?.trim()
        ? `Mock lookup for barcode ${barcode.trim()}`
        : 'Mock Packaged Food Sample',
    isMockData: true,
  };
}
