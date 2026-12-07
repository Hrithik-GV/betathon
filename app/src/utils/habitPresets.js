export const DEFAULT_LIFESTYLE_INPUTS = {
  sleep_hours: 7.5,
  sleep_quality: 'good',
  water_intake_liters: 2.2,
  exercise_minutes: 45,
  stress_level: 'low',
  sitting_hours: 6.0,
  screen_time_hours: 5.5,
  smoking: false,
  alcohol_consumption: 'none',
  is_what_if: false,
};

export const SLIDER_CONTROLS = [
  {
    key: 'sleep_hours',
    index: '01',
    label: 'Sleep Duration',
    unit: 'hrs',
    min: 0,
    max: 24,
    sliderMin: 3,
    sliderMax: 12,
    step: 0.5,
    optimalRange: [7, 9],
    caption: 'Average nightly sleep duration (0–24 hours).',
  },
  {
    key: 'water_intake_liters',
    index: '02',
    label: 'Daily Water Intake',
    unit: 'L',
    min: 0,
    max: 10,
    sliderMin: 0.2,
    sliderMax: 5.0,
    step: 0.1,
    optimalRange: [2.0, 3.5],
    caption: 'Total daily water intake in liters (0–10 L).',
  },
  {
    key: 'exercise_minutes',
    index: '03',
    label: 'Physical Activity',
    unit: 'min',
    min: 0,
    max: 1440,
    sliderMin: 0,
    sliderMax: 180,
    step: 5,
    isInteger: true,
    optimalRange: [30, 90],
    caption: 'Daily moderate-to-vigorous activity in integer minutes (0–1440 min).',
  },
  {
    key: 'screen_time_hours',
    index: '05',
    label: 'Screen Time',
    unit: 'hrs',
    min: 0,
    max: 24,
    sliderMin: 0,
    sliderMax: 16,
    step: 0.5,
    optimalRange: [0, 6],
    caption: 'Daily work and recreational screen exposure in hours (0–24 hours).',
  },
  {
    key: 'sitting_hours',
    index: '06',
    label: 'Sitting Duration',
    unit: 'hrs',
    min: 0,
    max: 24,
    sliderMin: 0,
    sliderMax: 16,
    step: 0.5,
    optimalRange: [0, 8],
    caption: 'Daily sedentary sitting time in hours (0–24 hours).',
  },
];

export const SLEEP_QUALITY_OPTIONS = [
  { value: 'poor', label: 'Poor', note: 'Fragmented or unrefreshing rest.' },
  { value: 'fair', label: 'Fair', note: 'Inconsistent or light sleep.' },
  { value: 'good', label: 'Good', note: 'Steady, mostly restful sleep.' },
  { value: 'excellent', label: 'Excellent', note: 'Deep, restorative sleep.' },
];

export const STRESS_LEVEL_OPTIONS = [
  {
    value: 'low',
    label: 'Low',
    note: 'Generally calm baseline with manageable daily pressure.',
  },
  {
    value: 'moderate',
    label: 'Moderate',
    note: 'Recurring daily deadlines or moderate mental tension.',
  },
  {
    value: 'high',
    label: 'High',
    note: 'Sustained high pressure or persistent mental strain.',
  },
];

export const SMOKING_OPTIONS = [
  {
    value: false,
    label: 'Non-Smoker',
    note: 'No current smoking habit.',
  },
  {
    value: true,
    label: 'Smoker',
    note: 'Current smoking exposure.',
  },
];

export const ALCOHOL_OPTIONS = [
  {
    value: 'none',
    label: 'None (0 drinks/wk)',
    shortLabel: 'None',
    note: 'No regular alcohol consumption.',
  },
  {
    value: 'occasional',
    label: 'Occasional (light / social)',
    shortLabel: 'Occasional',
    note: 'Light intermittent alcohol consumption.',
  },
  {
    value: 'frequent',
    label: 'Frequent (regular weekly)',
    shortLabel: 'Frequent',
    note: 'Regular or frequent weekly alcohol intake.',
  },
];

export const HABIT_PRESETS = [
  {
    id: 'baseline',
    label: 'Standard Baseline',
    code: 'PRE-01',
    habits: { ...DEFAULT_LIFESTYLE_INPUTS },
  },
  {
    id: 'sprint',
    label: 'Late-Night Sprint',
    code: 'PRE-02',
    habits: {
      sleep_hours: 5.0,
      sleep_quality: 'poor',
      water_intake_liters: 1.2,
      exercise_minutes: 15,
      stress_level: 'high',
      sitting_hours: 10.0,
      screen_time_hours: 9.0,
      smoking: false,
      alcohol_consumption: 'none',
      is_what_if: false,
    },
  },
  {
    id: 'sedentary',
    label: 'Desk-Bound Week',
    code: 'PRE-03',
    habits: {
      sleep_hours: 6.5,
      sleep_quality: 'fair',
      water_intake_liters: 1.6,
      exercise_minutes: 15,
      stress_level: 'moderate',
      sitting_hours: 11.0,
      screen_time_hours: 10.5,
      smoking: false,
      alcohol_consumption: 'occasional',
      is_what_if: false,
    },
  },
  {
    id: 'high-load',
    label: 'High Irritant Load',
    code: 'PRE-04',
    habits: {
      sleep_hours: 5.5,
      sleep_quality: 'poor',
      water_intake_liters: 1.3,
      exercise_minutes: 10,
      stress_level: 'high',
      sitting_hours: 9.5,
      screen_time_hours: 8.5,
      smoking: true,
      alcohol_consumption: 'frequent',
      is_what_if: false,
    },
  },
];
