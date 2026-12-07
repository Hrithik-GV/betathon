export const DEFAULT_LIFESTYLE_INPUTS = {
  sleepHours: 7.5,
  waterIntakeLiters: 2.2,
  activityMinutes: 45,
  dietQuality: 'balanced',
  stressLevel: 3,
  screenTimeHours: 5.5,
  smokingHabit: 'none',
  alcoholConsumption: 'none',
};

export const SLIDER_CONTROLS = [
  {
    key: 'sleepHours',
    index: '01',
    label: 'Sleep Duration',
    unit: 'hrs',
    unitLabel: 'hrs/night',
    min: 2,
    max: 12,
    step: 0.5,
    optimalRange: [7, 9],
    caption: 'Nightly rest duration supporting cognitive recovery and circadian rhythm.',
  },
  {
    key: 'waterIntakeLiters',
    index: '02',
    label: 'Daily Water Intake',
    unit: 'L',
    unitLabel: 'L/day',
    min: 0.2,
    max: 5.0,
    step: 0.1,
    optimalRange: [2.0, 3.2],
    caption: 'Total fluid intake supporting renal filtration and cellular hydration.',
  },
  {
    key: 'activityMinutes',
    index: '03',
    label: 'Physical Activity',
    unit: 'min',
    unitLabel: 'min/day',
    min: 0,
    max: 180,
    step: 5,
    optimalRange: [30, 90],
    caption: 'Daily moderate-to-vigorous movement supporting circulation and motility.',
  },
  {
    key: 'stressLevel',
    index: '05',
    label: 'Stress Level',
    unit: '/ 10',
    unitLabel: 'scale 1–10',
    min: 1,
    max: 10,
    step: 1,
    optimalRange: [1, 4],
    caption: 'Self-reported daily mental and physiological tension load.',
  },
  {
    key: 'screenTimeHours',
    index: '06',
    label: 'Screen Time',
    unit: 'hrs',
    unitLabel: 'hrs/day',
    min: 0,
    max: 16,
    step: 0.5,
    optimalRange: [0, 6],
    caption: 'Total daily screen exposure influencing visual fatigue, posture, and sleep onset.',
  },
];

export const DIET_QUALITY_OPTIONS = [
  {
    value: 'processed',
    label: 'Processed',
    note: 'Frequent ultra-processed foods, refined sugars, and low dietary fiber.',
  },
  {
    value: 'mixed',
    label: 'Mixed',
    note: 'Alternates between whole ingredients and convenience meals.',
  },
  {
    value: 'balanced',
    label: 'Balanced',
    note: 'Regular vegetables, lean proteins, and steady whole-grain intake.',
  },
  {
    value: 'whole-food',
    label: 'Whole-Food',
    note: 'Minimally processed, high-fiber, micronutrient-dense daily meals.',
  },
];

export const SMOKING_OPTIONS = [
  {
    value: 'none',
    label: 'None',
    note: 'No tobacco or nicotine vapor exposure.',
  },
  {
    value: 'occasional',
    label: 'Occasional',
    note: 'Intermittent social smoking or light vaping exposure.',
  },
  {
    value: 'daily',
    label: 'Daily',
    note: 'Regular daily smoking or nicotine inhalation.',
  },
];

export const ALCOHOL_OPTIONS = [
  {
    value: 'none',
    label: 'None (0 drinks/wk)',
    shortLabel: 'None',
    note: 'No regular alcohol intake.',
  },
  {
    value: 'occasional',
    label: 'Occasional (1–3 drinks/wk)',
    shortLabel: 'Occasional',
    note: 'Light intermittent consumption.',
  },
  {
    value: 'moderate',
    label: 'Moderate (4–7 drinks/wk)',
    shortLabel: 'Moderate',
    note: 'Regular weekly hepatic processing demand.',
  },
  {
    value: 'frequent',
    label: 'Frequent (8+ drinks/wk)',
    shortLabel: 'Frequent',
    note: 'Sustained alcohol load across digestive and hepatic pathways.',
  },
];

export const HABIT_PRESETS = [
  {
    id: 'baseline',
    label: 'Balanced Baseline',
    code: 'PRE-01',
    habits: { ...DEFAULT_LIFESTYLE_INPUTS },
  },
  {
    id: 'sprint',
    label: 'Late-Night Sprint',
    code: 'PRE-02',
    habits: {
      sleepHours: 5.0,
      waterIntakeLiters: 1.1,
      activityMinutes: 10,
      dietQuality: 'processed',
      stressLevel: 8,
      screenTimeHours: 12.0,
      smokingHabit: 'none',
      alcoholConsumption: 'occasional',
    },
  },
  {
    id: 'sedentary',
    label: 'Desk-Bound Week',
    code: 'PRE-03',
    habits: {
      sleepHours: 6.5,
      waterIntakeLiters: 1.4,
      activityMinutes: 15,
      dietQuality: 'mixed',
      stressLevel: 6,
      screenTimeHours: 10.5,
      smokingHabit: 'none',
      alcoholConsumption: 'moderate',
    },
  },
  {
    id: 'endurance',
    label: 'Active Routine',
    code: 'PRE-04',
    habits: {
      sleepHours: 8.5,
      waterIntakeLiters: 3.1,
      activityMinutes: 75,
      dietQuality: 'whole-food',
      stressLevel: 2,
      screenTimeHours: 3.5,
      smokingHabit: 'none',
      alcoholConsumption: 'none',
    },
  },
];
