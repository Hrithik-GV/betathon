/**
 * Development-only mock nutrition scanning & sample log service.
 * All records are explicitly tagged `isMockData: true` so they are never
 * mistaken for real user nutrition history or live CV/barcode backend results.
 */

const MOCK_SCAN_LATENCY_MS = 420;

export const MOCK_MEAL_SCAN_PRESETS = [
  {
    id: 'mock-meal-oats',
    name: 'Rolled Oats, Almonds & Blueberries',
    servingLabel: '1 bowl (310 g)',
    suggestedMeal: 'breakfast',
    calories: 385,
    protein_g: 13.5,
    carbs_g: 52.0,
    fats_g: 13.0,
    fibre_g: 8.2,
    sugar_g: 11.4,
    sodium_mg: 95,
  },
  {
    id: 'mock-meal-bowl',
    name: 'Grilled Chicken, Quinoa & Greens',
    servingLabel: '1 plate (420 g)',
    suggestedMeal: 'lunch',
    calories: 560,
    protein_g: 42.0,
    carbs_g: 48.5,
    fats_g: 19.5,
    fibre_g: 9.0,
    sugar_g: 5.2,
    sodium_mg: 540,
  },
  {
    id: 'mock-meal-lentil',
    name: 'Roasted Vegetables, Lentils & Brown Rice',
    servingLabel: '1 plate (450 g)',
    suggestedMeal: 'dinner',
    calories: 510,
    protein_g: 21.0,
    carbs_g: 74.0,
    fats_g: 12.5,
    fibre_g: 14.5,
    sugar_g: 8.0,
    sodium_mg: 480,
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
    ...MOCK_MEAL_SCAN_PRESETS[0],
    entryId: 'demo-entry-1',
    mealCategory: 'breakfast',
    sourceType: 'meal_scan',
    isMockData: true,
    servings: 1,
  },
  {
    ...MOCK_MEAL_SCAN_PRESETS[1],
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
 * Simulates a Meal Scan result using clearly labeled mock development data.
 */
export async function simulateMockMealScan({ presetId, fileName, signal } = {}) {
  await waitWithSignal(MOCK_SCAN_LATENCY_MS, signal);

  const selected =
    MOCK_MEAL_SCAN_PRESETS.find((item) => item.id === presetId) ||
    MOCK_MEAL_SCAN_PRESETS[0];

  return {
    ...selected,
    sourceType: 'meal_scan',
    scanLabel: fileName ? `Mock preview from "${fileName}"` : 'Mock Meal Scan Sample',
    isMockData: true,
  };
}

/**
 * Simulates a Packaged Food barcode/label scan using clearly labeled mock development data.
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
      ? `Mock label from "${fileName}"`
      : barcode?.trim()
        ? `Mock lookup for barcode ${barcode.trim()}`
        : 'Mock Packaged Food Sample',
    isMockData: true,
  };
}
