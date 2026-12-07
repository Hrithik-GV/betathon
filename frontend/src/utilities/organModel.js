import { ALCOHOL_OPTIONS, DIET_QUALITY_OPTIONS, SMOKING_OPTIONS } from './habitPresets.js';

export const ORGANS_CATALOG = [
  {
    id: 'brain',
    code: '01',
    name: 'Brain',
    fullName: 'Brain & Cognitive Axis',
    system: 'Nervous System',
    biologicalFunction:
      'Coordinates executive attention, memory consolidation, circadian timing, and overnight metabolic waste clearance across neural networks.',
    anchor: [0, 1.56, 0.01],
    focusTarget: [0, 1.54, 0],
    cameraOffset: [0.35, 1.62, 1.35],
    meshKeywords: ['brain', 'cranium', 'head', 'neural', 'encephalon'],
    radius: 0.09,
  },
  {
    id: 'heart',
    code: '02',
    name: 'Heart',
    fullName: 'Heart & Vascular Network',
    system: 'Cardiovascular System',
    biologicalFunction:
      'Maintains continuous blood circulation, oxygen delivery, and autonomic heart-rate adaptability across changing physical and mental demands.',
    anchor: [0.035, 1.15, 0.06],
    focusTarget: [0, 1.14, 0.02],
    cameraOffset: [0.45, 1.22, 1.45],
    meshKeywords: ['heart', 'cardio', 'myocardium', 'cor'],
    radius: 0.068,
  },
  {
    id: 'lungs',
    code: '03',
    name: 'Lungs',
    fullName: 'Lungs & Respiratory Airways',
    system: 'Respiratory System',
    biologicalFunction:
      'Facilitates oxygen uptake and carbon dioxide release across delicate alveolar membranes while clearing inhaled particles via mucosal cilia.',
    anchor: [0, 1.17, 0.01],
    focusTarget: [0, 1.17, 0],
    cameraOffset: [0.55, 1.24, 1.55],
    meshKeywords: ['lung', 'pulmonary', 'respiratory', 'bronch'],
    radius: 0.11,
  },
  {
    id: 'liver',
    code: '04',
    name: 'Liver',
    fullName: 'Liver & Metabolic Processing',
    system: 'Digestive & Hepatic System',
    biologicalFunction:
      'Processes absorbed nutrients, regulates glycogen and lipid balance, and metabolizes alcohol and environmental compounds.',
    anchor: [-0.075, 0.96, 0.045],
    focusTarget: [-0.04, 0.96, 0.02],
    cameraOffset: [-0.55, 1.04, 1.45],
    meshKeywords: ['liver', 'hepatic', 'hepar'],
    radius: 0.072,
  },
  {
    id: 'kidneys',
    code: '05',
    name: 'Kidneys',
    fullName: 'Kidneys & Fluid Filtration',
    system: 'Urinary System',
    biologicalFunction:
      'Filters metabolic byproducts from the bloodstream, balances electrolytes, and adjusts fluid conservation to stabilize hydration.',
    anchor: [0, 0.91, -0.055],
    focusTarget: [0, 0.91, -0.02],
    cameraOffset: [-0.7, 0.98, 1.4],
    meshKeywords: ['kidney', 'renal', 'nephr'],
    radius: 0.055,
  },
  {
    id: 'gut',
    code: '06',
    name: 'Gut',
    fullName: 'Stomach & Intestinal Tract',
    system: 'Digestive System',
    biologicalFunction:
      'Breaks down meals, absorbs micronutrients and water, and coordinates enteric signaling with beneficial gut microbiota.',
    anchor: [0.01, 0.84, 0.055],
    focusTarget: [0, 0.84, 0.02],
    cameraOffset: [0.4, 0.9, 1.48],
    meshKeywords: ['gut', 'stomach', 'intestine', 'digestive', 'colon', 'enteric'],
    radius: 0.088,
  },
];

const OPTION_LABEL = {
  diet: Object.fromEntries(DIET_QUALITY_OPTIONS.map((o) => [o.value, o.label])),
  smoking: Object.fromEntries(SMOKING_OPTIONS.map((o) => [o.value, o.label])),
  alcohol: Object.fromEntries(ALCOHOL_OPTIONS.map((o) => [o.value, o.shortLabel || o.label])),
};

function combineCategories(categories) {
  if (categories.includes('adverse')) {
    return 'adverse';
  }
  const improvableCount = categories.filter((c) => c === 'improvable').length;
  if (improvableCount >= 2) {
    return 'adverse';
  }
  if (improvableCount === 1) {
    return 'improvable';
  }
  return 'supportive';
}

/**
 * Educational lifestyle impact model designed to be seamlessly replaceable
 * by Member 2's FastAPI backend response using the same JSON contract.
 */
export function buildEducationalAnalysis(habits) {
  const {
    sleepHours,
    waterIntakeLiters,
    activityMinutes,
    dietQuality,
    stressLevel,
    screenTimeHours,
    smokingHabit,
    alcoholConsumption,
  } = habits;

  // Classify each individual lifestyle input
  const sleepCat =
    sleepHours >= 7 && sleepHours <= 9.5
      ? 'supportive'
      : sleepHours >= 6
        ? 'improvable'
        : 'adverse';

  const waterCat =
    waterIntakeLiters >= 2.0
      ? 'supportive'
      : waterIntakeLiters >= 1.4
        ? 'improvable'
        : 'adverse';

  const activityCat =
    activityMinutes >= 30
      ? 'supportive'
      : activityMinutes >= 15
        ? 'improvable'
        : 'adverse';

  const dietCat =
    dietQuality === 'whole-food' || dietQuality === 'balanced'
      ? 'supportive'
      : dietQuality === 'mixed'
        ? 'improvable'
        : 'adverse';

  const stressCat =
    stressLevel <= 4 ? 'supportive' : stressLevel <= 6 ? 'improvable' : 'adverse';

  const screenCat =
    screenTimeHours <= 6 ? 'supportive' : screenTimeHours <= 9 ? 'improvable' : 'adverse';

  const smokingCat =
    smokingHabit === 'none'
      ? 'supportive'
      : smokingHabit === 'occasional'
        ? 'improvable'
        : 'adverse';

  const alcoholCat =
    alcoholConsumption === 'none'
      ? 'supportive'
      : alcoholConsumption === 'occasional'
        ? 'improvable'
        : 'adverse';

  const organs = {};

  // 01 Brain
  const brainCategory = combineCategories([sleepCat, screenCat, stressCat]);
  organs.brain = {
    ...ORGANS_CATALOG[0],
    impactCategory: brainCategory,
    potentialEffectsSummary:
      brainCategory === 'supportive'
        ? 'Adequate sleep duration, moderate screen hours, and manageable stress support daytime focus and overnight neural recovery.'
        : brainCategory === 'improvable'
          ? 'Borderline sleep duration or extended screen exposure may contribute to mild daytime mental fatigue and fragmented rest.'
          : 'Insufficient sleep combined with high screen time or elevated stress can impair attention, memory consolidation, and circadian recovery.',
    relevantFactors: [
      {
        factorKey: 'sleepHours',
        factorLabel: 'Sleep Duration',
        observedValue: `${sleepHours} hrs/night`,
        category: sleepCat,
        effectExplanation:
          sleepCat === 'supportive'
            ? 'Seven to nine hours of sleep aligns with restorative slow-wave and REM cycles that support memory and cognitive clarity.'
            : 'Insufficient sleep restricts overnight neural recovery, often reducing attention span, reaction consistency, and mood stability.',
      },
      {
        factorKey: 'screenTimeHours',
        factorLabel: 'Screen Time',
        observedValue: `${screenTimeHours} hrs/day`,
        category: screenCat,
        effectExplanation:
          screenCat === 'supportive'
            ? 'Controlled daily screen exposure helps preserve visual comfort and natural evening melatonin signaling.'
            : 'Prolonged screen exposure—especially late in the evening—adds cognitive fatigue and can delay sleep onset.',
      },
      {
        factorKey: 'stressLevel',
        factorLabel: 'Stress Level',
        observedValue: `${stressLevel} / 10`,
        category: stressCat,
        effectExplanation:
          stressCat === 'supportive'
            ? 'Low daily mental tension keeps stress-hormone signaling balanced and preserves prefrontal focus.'
            : 'Sustained psychological stress keeps alertness pathways active, making deep rest and sustained concentration harder.',
      },
    ],
    practicalSuggestions: [
      ...(sleepHours < 7.5
        ? [
            {
              id: 'sug-brain-sleep',
              text: 'Aim for a consistent 7.5–8 hour sleep window with a fixed wake time.',
              actionLabel: `Set sleep to ${Math.min(8.0, Number((sleepHours + 1).toFixed(1)))} hrs`,
              patch: { sleepHours: Math.min(8.0, Number((sleepHours + 1).toFixed(1))) },
            },
          ]
        : []),
      ...(screenTimeHours > 6.5
        ? [
            {
              id: 'sug-brain-screen',
              text: 'Insert brief visual breaks every hour and dim screens 60 minutes before bed.',
              actionLabel: `Reduce screen time to ${Math.max(5.5, Number((screenTimeHours - 2).toFixed(1)))} hrs`,
              patch: { screenTimeHours: Math.max(5.5, Number((screenTimeHours - 2).toFixed(1))) },
            },
          ]
        : []),
      ...(sleepHours >= 7.5 && screenTimeHours <= 6.5
        ? [
            {
              id: 'sug-brain-maintain',
              text: 'Maintain your current sleep regularity and screen boundaries.',
              actionLabel: null,
              patch: null,
            },
          ]
        : []),
    ],
  };

  // 02 Heart
  const heartCategory = combineCategories([activityCat, stressCat, smokingCat]);
  organs.heart = {
    ...ORGANS_CATALOG[1],
    impactCategory: heartCategory,
    potentialEffectsSummary:
      heartCategory === 'supportive'
        ? 'Regular physical movement, low stress, and smoke-free habits encourage steady circulatory efficiency and vascular responsiveness.'
        : heartCategory === 'improvable'
          ? 'Modest daily movement or intermittent stress leaves room to strengthen everyday cardiovascular conditioning.'
          : 'Low physical activity alongside elevated stress or smoking places sustained extra demand on vascular and circulatory function.',
    relevantFactors: [
      {
        factorKey: 'activityMinutes',
        factorLabel: 'Physical Activity',
        observedValue: `${activityMinutes} min/day`,
        category: activityCat,
        effectExplanation:
          activityCat === 'supportive'
            ? 'Daily moderate movement encourages healthy blood flow, vascular elasticity, and efficient resting heart work.'
            : 'Low physical activity reduces regular aerobic conditioning, making everyday exertion require higher relative cardiovascular effort.',
      },
      {
        factorKey: 'stressLevel',
        factorLabel: 'Stress Level',
        observedValue: `${stressLevel} / 10`,
        category: stressCat,
        effectExplanation:
          stressCat === 'supportive'
            ? 'Calm baseline stress supports balanced parasympathetic recovery between daily activities.'
            : 'Repeated stress responses elevate heart rate and vascular tension throughout the day.',
      },
      {
        factorKey: 'smokingHabit',
        factorLabel: 'Smoking Habits',
        observedValue: OPTION_LABEL.smoking[smokingHabit] || smokingHabit,
        category: smokingCat,
        effectExplanation:
          smokingCat === 'supportive'
            ? 'Avoiding tobacco and nicotine vapor protects blood vessel linings from oxidative irritation.'
            : 'Nicotine and smoke compounds constrict peripheral blood vessels and add direct strain to circulation.',
      },
    ],
    practicalSuggestions: [
      ...(activityMinutes < 35
        ? [
            {
              id: 'sug-heart-activity',
              text: 'Build up to 30–45 minutes of brisk walking, cycling, or rhythmic movement most days.',
              actionLabel: `Set activity to ${Math.min(45, activityMinutes + 20)} min`,
              patch: { activityMinutes: Math.min(45, activityMinutes + 20) },
            },
          ]
        : []),
      ...(stressLevel >= 5
        ? [
            {
              id: 'sug-heart-stress',
              text: 'Use short midday decompression walks or paced breathing to lower tension.',
              actionLabel: `Lower stress to ${Math.max(3, stressLevel - 2)}/10`,
              patch: { stressLevel: Math.max(3, stressLevel - 2) },
            },
          ]
        : []),
      ...(activityMinutes >= 35 && stressLevel < 5 && smokingHabit === 'none'
        ? [
            {
              id: 'sug-heart-maintain',
              text: 'Continue regular aerobic movement and smoke-free daily habits.',
              actionLabel: null,
              patch: null,
            },
          ]
        : []),
    ],
  };

  // 03 Lungs
  const lungsCategory = combineCategories([smokingCat, activityCat]);
  organs.lungs = {
    ...ORGANS_CATALOG[2],
    impactCategory: lungsCategory,
    potentialEffectsSummary:
      lungsCategory === 'supportive'
        ? 'Smoke-free airways and regular physical movement support clear breathing and efficient oxygen exchange.'
        : lungsCategory === 'improvable'
          ? 'Occasional inhalant exposure or low daily aerobic movement can limit respiratory reserve.'
          : 'Smoking habits directly irritate airway linings and reduce mucociliary clearance efficiency.',
    relevantFactors: [
      {
        factorKey: 'smokingHabit',
        factorLabel: 'Smoking Habits',
        observedValue: OPTION_LABEL.smoking[smokingHabit] || smokingHabit,
        category: smokingCat,
        effectExplanation:
          smokingCat === 'supportive'
            ? 'Keeping airways free of smoke preserves delicate alveolar surfaces and natural ciliary clearance.'
            : 'Smoke inhalation irritates bronchial tissue, increases mucus production, and makes gas exchange less efficient.',
      },
      {
        factorKey: 'activityMinutes',
        factorLabel: 'Physical Activity',
        observedValue: `${activityMinutes} min/day`,
        category: activityCat,
        effectExplanation:
          activityCat === 'supportive'
            ? 'Regular exercise encourages deeper diaphragmatic breathing and expands functional lung recruitment.'
            : 'Sedentary habits rely on shallow breathing, engaging less of the lungs’ natural ventilatory capacity.',
      },
      {
        factorKey: 'waterIntakeLiters',
        factorLabel: 'Water Intake',
        observedValue: `${waterIntakeLiters.toFixed(1)} L/day`,
        category: waterCat,
        effectExplanation:
          waterCat === 'supportive'
            ? 'Consistent hydration keeps respiratory tract secretions thin and easier to clear.'
            : 'Lower fluid intake can make airway mucus thicker and less responsive to clearance.',
      },
    ],
    practicalSuggestions: [
      ...(smokingHabit !== 'none'
        ? [
            {
              id: 'sug-lungs-smoke',
              text: 'Reduce or step down smoking frequency to allow bronchial cilia to recover.',
              actionLabel:
                smokingHabit === 'daily' ? 'Reduce smoking to Occasional' : 'Set smoking to None',
              patch: { smokingHabit: smokingHabit === 'daily' ? 'occasional' : 'none' },
            },
          ]
        : []),
      ...(activityMinutes < 30
        ? [
            {
              id: 'sug-lungs-activity',
              text: 'Add 20–30 minutes of steady aerobic movement to deepen daily breathing.',
              actionLabel: 'Set activity to 35 min',
              patch: { activityMinutes: 35 },
            },
          ]
        : []),
      ...(smokingHabit === 'none' && activityMinutes >= 30
        ? [
            {
              id: 'sug-lungs-maintain',
              text: 'Maintain smoke-free habits and regular endurance movement.',
              actionLabel: null,
              patch: null,
            },
          ]
        : []),
    ],
  };

  // 04 Liver
  const liverCategory = combineCategories([alcoholCat, dietCat]);
  organs.liver = {
    ...ORGANS_CATALOG[3],
    impactCategory: liverCategory,
    potentialEffectsSummary:
      liverCategory === 'supportive'
        ? 'Minimal alcohol intake and balanced nutrition keep hepatic metabolic pathways steady and unburdened.'
        : liverCategory === 'improvable'
          ? 'Occasional alcohol or mixed processed meals increase routine hepatic metabolic workload.'
          : 'Frequent alcohol consumption or heavily processed diets require sustained liver detoxification and lipid processing.',
    relevantFactors: [
      {
        factorKey: 'alcoholConsumption',
        factorLabel: 'Alcohol Consumption',
        observedValue: OPTION_LABEL.alcohol[alcoholConsumption] || alcoholConsumption,
        category: alcoholCat,
        effectExplanation:
          alcoholCat === 'supportive'
            ? 'Avoiding regular alcohol frees liver enzymes for normal nutrient storage and metabolic balance.'
            : 'Excessive or frequent alcohol consumption prioritizes alcohol oxidation in the liver, adding metabolic strain and altering fat processing.',
      },
      {
        factorKey: 'dietQuality',
        factorLabel: 'Diet Quality',
        observedValue: OPTION_LABEL.diet[dietQuality] || dietQuality,
        category: dietCat,
        effectExplanation:
          dietCat === 'supportive'
            ? 'Whole-food meals provide balanced micronutrients without excess refined sugars.'
            : 'Diets high in refined sugars and ultra-processed fats increase hepatic triglyceride synthesis.',
      },
      {
        factorKey: 'sleepHours',
        factorLabel: 'Sleep Duration',
        observedValue: `${sleepHours} hrs/night`,
        category: sleepCat,
        effectExplanation:
          sleepCat === 'supportive'
            ? 'Consistent overnight sleep supports circadian liver glycogen and enzyme cycles.'
            : 'Short sleep disrupts metabolic timing and insulin responsiveness.',
      },
    ],
    practicalSuggestions: [
      ...(alcoholConsumption !== 'none'
        ? [
            {
              id: 'sug-liver-alcohol',
              text: 'Add alcohol-free days each week to lower hepatic processing demand.',
              actionLabel:
                alcoholConsumption === 'frequent'
                  ? 'Shift alcohol to Moderate'
                  : alcoholConsumption === 'moderate'
                    ? 'Shift alcohol to Occasional'
                    : 'Set alcohol to None',
              patch: {
                alcoholConsumption:
                  alcoholConsumption === 'frequent'
                    ? 'moderate'
                    : alcoholConsumption === 'moderate'
                      ? 'occasional'
                      : 'none',
              },
            },
          ]
        : []),
      ...(dietQuality === 'processed' || dietQuality === 'mixed'
        ? [
            {
              id: 'sug-liver-diet',
              text: 'Replace refined snacks and sweetened drinks with whole-food fiber and greens.',
              actionLabel: dietQuality === 'processed' ? 'Shift diet to Mixed' : 'Shift diet to Balanced',
              patch: { dietQuality: dietQuality === 'processed' ? 'mixed' : 'balanced' },
            },
          ]
        : []),
      ...(alcoholConsumption === 'none' &&
      (dietQuality === 'balanced' || dietQuality === 'whole-food')
        ? [
            {
              id: 'sug-liver-maintain',
              text: 'Keep alcohol minimal and favor minimally processed whole meals.',
              actionLabel: null,
              patch: null,
            },
          ]
        : []),
    ],
  };

  // 05 Kidneys
  const kidneysCategory = combineCategories([
    waterCat,
    alcoholCat === 'adverse' ? 'improvable' : 'supportive',
  ]);
  organs.kidneys = {
    ...ORGANS_CATALOG[4],
    impactCategory: kidneysCategory,
    potentialEffectsSummary:
      kidneysCategory === 'supportive'
        ? 'Steady daily water intake supports smooth renal filtration and balanced electrolyte concentration.'
        : kidneysCategory === 'improvable'
          ? 'Moderately low fluid intake asks the kidneys to conserve water more actively during filtration.'
          : 'Inadequate daily hydration concentrates metabolic solutes and increases renal water-conservation load.',
    relevantFactors: [
      {
        factorKey: 'waterIntakeLiters',
        factorLabel: 'Daily Water Intake',
        observedValue: `${waterIntakeLiters.toFixed(1)} L/day`,
        category: waterCat,
        effectExplanation:
          waterCat === 'supportive'
            ? 'Adequate fluid intake helps the kidneys clear daily metabolic solutes without concentrating urine.'
            : 'Inadequate hydration triggers fluid-conserving hormones, forcing the kidneys to filter wastes in a smaller water volume.',
      },
      {
        factorKey: 'dietQuality',
        factorLabel: 'Diet Quality',
        observedValue: OPTION_LABEL.diet[dietQuality] || dietQuality,
        category: dietCat,
        effectExplanation:
          dietCat === 'supportive'
            ? 'Whole-food diets typically carry lower sodium loads and richer mineral balance.'
            : 'Processed foods tend to be sodium-dense, increasing renal electrolyte-balancing work.',
      },
      {
        factorKey: 'alcoholConsumption',
        factorLabel: 'Alcohol Consumption',
        observedValue: OPTION_LABEL.alcohol[alcoholConsumption] || alcoholConsumption,
        category: alcoholCat,
        effectExplanation:
          alcoholCat === 'supportive'
            ? 'Minimal alcohol avoids unnecessary diuretic fluid swings.'
            : 'Alcohol acts as a diuretic, contributing to fluid loss and shifting hydration balance.',
      },
    ],
    practicalSuggestions: [
      ...(waterIntakeLiters < 2.2
        ? [
            {
              id: 'sug-kidneys-water',
              text: 'Spread 2.2–2.5 L of water steadily across morning and afternoon hours.',
              actionLabel: `Set water to ${Math.min(2.4, Number((waterIntakeLiters + 0.6).toFixed(1)))} L`,
              patch: {
                waterIntakeLiters: Math.min(2.4, Number((waterIntakeLiters + 0.6).toFixed(1))),
              },
            },
          ]
        : [
            {
              id: 'sug-kidneys-maintain',
              text: 'Continue consistent hydration throughout the day.',
              actionLabel: null,
              patch: null,
            },
          ]),
    ],
  };

  // 06 Gut
  const gutCategory = combineCategories([dietCat, stressCat, waterCat]);
  organs.gut = {
    ...ORGANS_CATALOG[5],
    impactCategory: gutCategory,
    potentialEffectsSummary:
      gutCategory === 'supportive'
        ? 'Fiber-rich nutrition, calm stress levels, and steady hydration support smooth digestion and microbiome balance.'
        : gutCategory === 'improvable'
          ? 'Lower fiber variety, mild dehydration, or daily stress can slow digestive comfort and motility.'
          : 'Highly processed meals paired with high stress or low hydration can disrupt gut motility and mucosal balance.',
    relevantFactors: [
      {
        factorKey: 'dietQuality',
        factorLabel: 'Diet Quality',
        observedValue: OPTION_LABEL.diet[dietQuality] || dietQuality,
        category: dietCat,
        effectExplanation:
          dietCat === 'supportive'
            ? 'Intact plant fibers nourish beneficial gut microbes and support regular bowel transit.'
            : 'Low-fiber processed foods offer less prebiotic substrate and can slow digestive regularity.',
      },
      {
        factorKey: 'stressLevel',
        factorLabel: 'Stress Level',
        observedValue: `${stressLevel} / 10`,
        category: stressCat,
        effectExplanation:
          stressCat === 'supportive'
            ? 'Balanced stress allows restful digestive enzyme secretion and steady motility.'
            : 'The gut-brain axis is highly stress-sensitive; high tension can alter gut motility and sensitivity.',
      },
      {
        factorKey: 'activityMinutes',
        factorLabel: 'Physical Activity',
        observedValue: `${activityMinutes} min/day`,
        category: activityCat,
        effectExplanation:
          activityCat === 'supportive'
            ? 'Daily movement naturally stimulates intestinal peristalsis.'
            : 'Extended sitting reduces gentle abdominal motion that aids digestion.',
      },
    ],
    practicalSuggestions: [
      ...(dietQuality === 'processed' || dietQuality === 'mixed'
        ? [
            {
              id: 'sug-gut-diet',
              text: 'Include whole vegetables, legumes, or intact grains at each main meal.',
              actionLabel: dietQuality === 'processed' ? 'Shift diet to Mixed' : 'Shift diet to Balanced',
              patch: { dietQuality: dietQuality === 'processed' ? 'mixed' : 'balanced' },
            },
          ]
        : [
            {
              id: 'sug-gut-maintain',
              text: 'Maintain fiber variety, daily walking, and adequate water intake.',
              actionLabel: null,
              patch: null,
            },
          ]),
    ],
  };

  const organList = ORGANS_CATALOG.map((item) => organs[item.id]);

  const categoryCounts = organList.reduce(
    (acc, item) => {
      acc[item.impactCategory] += 1;
      return acc;
    },
    { supportive: 0, improvable: 0, adverse: 0 }
  );

  const overallCategory =
    categoryCounts.adverse > 0
      ? 'adverse'
      : categoryCounts.improvable >= 2
        ? 'improvable'
        : 'supportive';

  const recommendations = buildSystemicRecommendations(habits, organs);

  return {
    simulationMode: 'educational-mock',
    isEducationalSimulation: true,
    dataLabel: 'EDUCATIONAL SIMULATION · ILLUSTRATIVE HABIT MODEL',
    disclaimer:
      'Educational simulation only. Illustrates general lifestyle-organ relationships and does not fabricate medical diagnoses, disease probabilities, or clinical organ health scores.',
    overallCategory,
    categoryCounts,
    overviewSummary: buildOverviewSummary(categoryCounts, organList),
    organs,
    organList,
    recommendations,
  };
}

function buildOverviewSummary(counts, organList) {
  const adverseOrgans = organList
    .filter((o) => o.impactCategory === 'adverse')
    .map((o) => o.name);
  const improvableOrgans = organList
    .filter((o) => o.impactCategory === 'improvable')
    .map((o) => o.name);

  if (counts.adverse === 0 && counts.improvable === 0) {
    return 'All six illustrated organ systems align with supportive daily lifestyle habits across sleep, hydration, movement, nutrition, and low irritant exposure.';
  }

  const parts = [];
  if (adverseOrgans.length > 0) {
    parts.push(
      `${adverseOrgans.join(', ')} ${adverseOrgans.length === 1 ? 'shows' : 'show'} potentially adverse lifestyle pressure`
    );
  }
  if (improvableOrgans.length > 0) {
    parts.push(
      `${improvableOrgans.join(', ')} ${improvableOrgans.length === 1 ? 'has' : 'have'} habits worth improving`
    );
  }

  return `${parts.join('; ')}. Select any organ in the 3D exhibit or below to read detailed educational observations.`;
}

function buildSystemicRecommendations(habits) {
  const items = [];

  if (habits.smokingHabit !== 'none') {
    const next = habits.smokingHabit === 'daily' ? 'occasional' : 'none';
    items.push({
      id: 'rec-smoking',
      priority: 100,
      category: habits.smokingHabit === 'daily' ? 'adverse' : 'improvable',
      title: 'Step Down Smoking Exposure',
      targetOrgans: ['Lungs', 'Heart'],
      rationale:
        'Smoking directly irritates respiratory airways and constricts blood vessels. Reducing exposure offers immediate relief to pulmonary and cardiovascular systems.',
      actionLabel: next === 'none' ? 'Set smoking to None' : 'Reduce to Occasional',
      patch: { smokingHabit: next },
    });
  }

  if (habits.sleepHours < 7.0) {
    const next = Math.min(8.0, Number((habits.sleepHours + 1.0).toFixed(1)));
    items.push({
      id: 'rec-sleep',
      priority: 90 - habits.sleepHours * 5,
      category: habits.sleepHours < 6 ? 'adverse' : 'improvable',
      title: 'Prioritize Restorative Nightly Sleep',
      targetOrgans: ['Brain', 'Heart'],
      rationale:
        'Insufficient sleep limits overnight cognitive restoration and elevates next-day mental fatigue. Moving toward 7–8 hours supports brain and autonomic balance.',
      actionLabel: `Set sleep to ${next} hrs`,
      patch: { sleepHours: next },
    });
  }

  if (habits.alcoholConsumption === 'moderate' || habits.alcoholConsumption === 'frequent') {
    const next = habits.alcoholConsumption === 'frequent' ? 'moderate' : 'occasional';
    items.push({
      id: 'rec-alcohol',
      priority: habits.alcoholConsumption === 'frequent' ? 88 : 65,
      category: 'adverse',
      title: 'Moderate Weekly Alcohol Intake',
      targetOrgans: ['Liver', 'Kidneys'],
      rationale:
        'Excessive alcohol shifts hepatic enzymatic priorities and increases fluid loss. Spacing alcohol-free days supports healthy liver metabolism.',
      actionLabel: `Shift alcohol to ${next === 'moderate' ? 'Moderate' : 'Occasional'}`,
      patch: { alcoholConsumption: next },
    });
  }

  if (habits.waterIntakeLiters < 2.0) {
    const next = Math.min(2.3, Number((habits.waterIntakeLiters + 0.6).toFixed(1)));
    items.push({
      id: 'rec-water',
      priority: 82 - habits.waterIntakeLiters * 15,
      category: habits.waterIntakeLiters < 1.4 ? 'adverse' : 'improvable',
      title: 'Improve Daily Hydration Consistency',
      targetOrgans: ['Kidneys', 'Gut', 'Brain'],
      rationale:
        'Inadequate hydration increases renal solute-concentration effort and slows digestive transit. Consistent water intake supports filtration.',
      actionLabel: `Set water to ${next.toFixed(1)} L`,
      patch: { waterIntakeLiters: next },
    });
  }

  if (habits.activityMinutes < 30) {
    const next = Math.min(40, habits.activityMinutes + 20);
    items.push({
      id: 'rec-activity',
      priority: 75 - habits.activityMinutes,
      category: habits.activityMinutes < 15 ? 'adverse' : 'improvable',
      title: 'Add Daily Moderate Movement',
      targetOrgans: ['Heart', 'Lungs', 'Gut'],
      rationale:
        'Low physical activity leaves cardiovascular conditioning and lung recruitment under-stimulated. Thirty minutes of brisk daily movement supports circulation.',
      actionLabel: `Set activity to ${next} min`,
      patch: { activityMinutes: next },
    });
  }

  if (habits.dietQuality === 'processed' || habits.dietQuality === 'mixed') {
    const next = habits.dietQuality === 'processed' ? 'mixed' : 'balanced';
    items.push({
      id: 'rec-diet',
      priority: habits.dietQuality === 'processed' ? 72 : 48,
      category: habits.dietQuality === 'processed' ? 'adverse' : 'improvable',
      title: 'Increase Whole-Food & Fiber Variety',
      targetOrgans: ['Gut', 'Liver'],
      rationale:
        'Ultra-processed diets provide less prebiotic fiber and more refined sugars. Shifting toward whole meals supports gut regularity and liver processing.',
      actionLabel: `Shift diet to ${next === 'mixed' ? 'Mixed' : 'Balanced'}`,
      patch: { dietQuality: next },
    });
  }

  if (habits.stressLevel >= 5) {
    const next = Math.max(3, habits.stressLevel - 2);
    items.push({
      id: 'rec-stress',
      priority: habits.stressLevel * 7,
      category: habits.stressLevel >= 7 ? 'adverse' : 'improvable',
      title: 'Introduce Daily Stress Decompression',
      targetOrgans: ['Brain', 'Heart', 'Gut'],
      rationale:
        'Persistent stress keeps sympathetic arousal elevated, affecting focus, resting heart demand, and digestive comfort.',
      actionLabel: `Set stress to ${next}/10`,
      patch: { stressLevel: next },
    });
  }

  if (habits.screenTimeHours > 7.0) {
    const next = Math.max(5.5, Number((habits.screenTimeHours - 2.0).toFixed(1)));
    items.push({
      id: 'rec-screen',
      priority: habits.screenTimeHours * 4.5,
      category: habits.screenTimeHours > 9 ? 'adverse' : 'improvable',
      title: 'Reduce Prolonged Screen Exposure',
      targetOrgans: ['Brain'],
      rationale:
        'Extended daily screen hours increase visual strain and can interfere with evening wind-down and sleep quality.',
      actionLabel: `Set screen time to ${next} hrs`,
      patch: { screenTimeHours: next },
    });
  }

  if (items.length === 0) {
    items.push({
      id: 'rec-maintain',
      priority: 10,
      category: 'supportive',
      title: 'Maintain Supportive Daily Rhythm',
      targetOrgans: ['All Systems'],
      rationale:
        'Your current simulated habits fall within supportive educational ranges across rest, hydration, movement, and nutrition.',
      actionLabel: 'Supportive Baseline Active',
      patch: null,
    });
  }

  return items.sort((a, b) => b.priority - a.priority).slice(0, 4);
}
