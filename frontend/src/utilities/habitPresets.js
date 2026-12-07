export const DEFAULT_HABITS = {
  sleepHours: 7.5,
  hydrationLiters: 2.3,
  activityMinutes: 45,
  nutritionScore: 76,
  stressLevel: 3,
  exposureLevel: 0, // 0 = None, 1 = Occasional, 2 = Regular
};

export const HABIT_CONTROLS = [
  {
    key: 'sleepHours',
    index: '01',
    label: 'Sleep Duration',
    unit: 'hrs/night',
    min: 4,
    max: 10,
    step: 0.5,
    optimalRange: [7, 9],
    caption: 'Governs glymphatic clearance, autonomic recovery, and cortisol reset.',
  },
  {
    key: 'hydrationLiters',
    index: '02',
    label: 'Daily Hydration',
    unit: 'L/day',
    min: 0.5,
    max: 4.0,
    step: 0.1,
    optimalRange: [2.0, 3.2],
    caption: 'Regulates renal filtration pressure, plasma volume, and mucosal transport.',
  },
  {
    key: 'activityMinutes',
    index: '03',
    label: 'Physical Activity',
    unit: 'min/day',
    min: 0,
    max: 120,
    step: 5,
    optimalRange: [30, 75],
    caption: 'Drives stroke volume efficiency, VO2 capacity, and gut motility.',
  },
  {
    key: 'nutritionScore',
    index: '04',
    label: 'Whole-Food Index',
    unit: '%',
    min: 15,
    max: 100,
    step: 5,
    optimalRange: [70, 100],
    caption: 'Reflects fiber density, micronutrient intake, and glycemic stability.',
  },
  {
    key: 'stressLevel',
    index: '05',
    label: 'Perceived Stress',
    unit: '/ 10',
    min: 1,
    max: 10,
    step: 1,
    optimalRange: [1, 4],
    caption: 'Tracks sympathetic tone, resting heart variability, and visceral tension.',
  },
];

export const EXPOSURE_OPTIONS = [
  { value: 0, label: 'None', note: 'Zero alcohol or smoke exposure' },
  { value: 1, label: 'Occasional', note: 'Intermittent social alcohol / mild irritant' },
  { value: 2, label: 'Regular', note: 'Frequent alcohol or tobacco load' },
];

export const HABIT_PRESETS = [
  {
    id: 'baseline',
    label: 'Balanced Baseline',
    code: 'PRE-01',
    habits: { ...DEFAULT_HABITS },
  },
  {
    id: 'sprint',
    label: 'Late-Night Sprint',
    code: 'PRE-02',
    habits: {
      sleepHours: 5.0,
      hydrationLiters: 1.1,
      activityMinutes: 10,
      nutritionScore: 40,
      stressLevel: 8,
      exposureLevel: 1,
    },
  },
  {
    id: 'sedentary',
    label: 'Desk-Bound Week',
    code: 'PRE-03',
    habits: {
      sleepHours: 6.5,
      hydrationLiters: 1.4,
      activityMinutes: 15,
      nutritionScore: 55,
      stressLevel: 6,
      exposureLevel: 0,
    },
  },
  {
    id: 'endurance',
    label: 'Endurance Protocol',
    code: 'PRE-04',
    habits: {
      sleepHours: 8.5,
      hydrationLiters: 3.1,
      activityMinutes: 70,
      nutritionScore: 90,
      stressLevel: 2,
      exposureLevel: 0,
    },
  },
];
