import { scoreToStatus } from './formatters.js';

export const ORGANS_CATALOG = [
  {
    id: 'brain',
    code: 'ORG-01',
    name: 'Neurological & Cognitive',
    shortName: 'Brain',
    latinName: 'Encephalon · Rest & Focus Axis',
    anchor: [0, 1.56, 0.01],
    focusTarget: [0, 1.54, 0],
    cameraOffset: [0.35, 1.62, 1.35],
    meshKeywords: ['brain', 'cranium', 'head', 'neural', 'encephalon'],
    radius: 0.09,
    summary:
      'Responds closely to nightly sleep duration, screen exposure, hydration, and daily mental stress.',
  },
  {
    id: 'heart',
    code: 'ORG-02',
    name: 'Cardiovascular System',
    shortName: 'Heart',
    latinName: 'Cor · Circulation & Rhythm',
    anchor: [0.035, 1.15, 0.06],
    focusTarget: [0, 1.14, 0.02],
    cameraOffset: [0.45, 1.22, 1.45],
    meshKeywords: ['heart', 'cardio', 'myocardium', 'cor'],
    radius: 0.068,
    summary:
      'Reflects daily movement habits, perceived stress load, restorative sleep, and smoking exposure.',
  },
  {
    id: 'lungs',
    code: 'ORG-03',
    name: 'Pulmonary System',
    shortName: 'Lungs',
    latinName: 'Pulmones · Ventilation & Airways',
    anchor: [0, 1.17, 0.01],
    focusTarget: [0, 1.17, 0],
    cameraOffset: [0.55, 1.24, 1.55],
    meshKeywords: ['lung', 'pulmonary', 'respiratory', 'bronch'],
    radius: 0.11,
    summary:
      'Sensitive to inhaled irritants, aerobic activity frequency, and daily hydration.',
  },
  {
    id: 'liver',
    code: 'ORG-04',
    name: 'Hepatic Metabolism',
    shortName: 'Liver',
    latinName: 'Hepar · Nutrient & Alcohol Processing',
    anchor: [-0.075, 0.96, 0.045],
    focusTarget: [-0.04, 0.96, 0.02],
    cameraOffset: [-0.55, 1.04, 1.45],
    meshKeywords: ['liver', 'hepatic', 'hepar'],
    radius: 0.072,
    summary:
      'Processes dietary nutrients and alcohol intake while supporting energy storage.',
  },
  {
    id: 'kidneys',
    code: 'ORG-05',
    name: 'Renal Filtration',
    shortName: 'Kidneys',
    latinName: 'Renes · Fluid & Electrolyte Balance',
    anchor: [0, 0.91, -0.055],
    focusTarget: [0, 0.91, -0.02],
    cameraOffset: [-0.7, 0.98, 1.4],
    meshKeywords: ['kidney', 'renal', 'nephr'],
    radius: 0.055,
    summary:
      'Primarily influenced by daily water intake, overall diet quality, and hydration consistency.',
  },
  {
    id: 'gut',
    code: 'ORG-06',
    name: 'Digestive Tract',
    shortName: 'Gut',
    latinName: 'Tractus Digestivus · Diet & Stress Axis',
    anchor: [0.01, 0.84, 0.055],
    focusTarget: [0, 0.84, 0.02],
    cameraOffset: [0.4, 0.9, 1.48],
    meshKeywords: ['gut', 'stomach', 'intestine', 'digestive', 'colon', 'enteric'],
    radius: 0.088,
    summary:
      'Shapes nutrient absorption and motility in response to diet quality, stress, hydration, and movement.',
  },
];

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(value)));

const DIET_FACTOR = {
  processed: -16,
  mixed: -3,
  balanced: 10,
  'whole-food': 18,
};

const SMOKING_PENALTY = {
  none: 6,
  occasional: -12,
  daily: -28,
};

const ALCOHOL_PENALTY = {
  none: 6,
  occasional: -4,
  moderate: -12,
  frequent: -24,
};

function buildDriver(label, impact, detail) {
  return {
    label,
    direction: impact >= 0 ? 'positive' : 'negative',
    detail,
  };
}

function qualitativeLevel(score, labels = ['High Load', 'Moderate', 'Well Supported']) {
  if (score >= 74) return labels[2];
  if (score >= 52) return labels[1];
  return labels[0];
}

/**
 * Generates illustrative demonstration data mapping the 8 lifestyle inputs
 * to general organ-habit relationships. Not a medical diagnosis or clinical score.
 */
export function buildDemonstrationAnalysis(habits) {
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

  const sleepDelta =
    sleepHours >= 7 && sleepHours <= 9
      ? 15
      : sleepHours < 7
        ? (sleepHours - 7) * 11
        : -(sleepHours - 9) * 4;

  const waterFactor =
    waterIntakeLiters >= 2.0 && waterIntakeLiters <= 3.4
      ? 14
      : waterIntakeLiters < 2.0
        ? (waterIntakeLiters - 2.0) * 16
        : -(waterIntakeLiters - 3.4) * 5;

  const activityFactor =
    activityMinutes >= 30
      ? Math.min(18, 6 + (activityMinutes - 30) * 0.24)
      : (activityMinutes - 30) * 0.6;

  const dietFactor = DIET_FACTOR[dietQuality] ?? 0;
  const stressPenalty = (stressLevel - 3) * -4.0;
  const screenFactor =
    screenTimeHours <= 6 ? 6 : Math.max(-18, -(screenTimeHours - 6) * 2.4);
  const smokeFactor = SMOKING_PENALTY[smokingHabit] ?? 0;
  const alcoholFactor = ALCOHOL_PENALTY[alcoholConsumption] ?? 0;

  const organs = {};

  // 1. Brain
  const brainScore = clamp(
    64 +
      sleepDelta * 1.1 +
      screenFactor * 0.95 +
      waterFactor * 0.55 +
      stressPenalty * 0.85 +
      activityFactor * 0.4
  );
  organs.brain = {
    ...ORGANS_CATALOG[0],
    score: brainScore,
    status: scoreToStatus(brainScore),
    metrics: [
      {
        label: 'Rest Recovery Link',
        value: sleepHours >= 7 ? 'Supportive' : 'Truncated',
      },
      {
        label: 'Screen Fatigue Link',
        value: screenTimeHours <= 6 ? 'Low' : screenTimeHours <= 9 ? 'Moderate' : 'High',
      },
      {
        label: 'Stress Tension',
        value: stressLevel >= 7 ? 'Elevated' : stressLevel >= 4 ? 'Moderate' : 'Low',
      },
    ],
    drivers: [
      buildDriver(
        'Sleep duration',
        sleepDelta,
        sleepHours >= 7
          ? `${sleepHours} hrs/night aligns with typical restorative rest patterns.`
          : `${sleepHours} hrs/night leaves limited time for overnight cognitive recovery.`
      ),
      buildDriver(
        'Daily screen exposure',
        screenFactor,
        screenTimeHours <= 6
          ? `${screenTimeHours} hrs/day keeps visual and mental screen load moderate.`
          : `${screenTimeHours} hrs/day increases sustained cognitive and visual demand.`
      ),
      buildDriver(
        'Stress & hydration',
        stressPenalty + waterFactor * 0.5,
        stressLevel <= 4 && waterIntakeLiters >= 2.0
          ? 'Calm stress level and steady water intake support daily focus.'
          : 'Elevated tension or lower fluid intake adds to perceived mental fatigue.'
      ),
    ],
  };

  // 2. Heart
  const heartScore = clamp(
    65 +
      activityFactor * 1.15 +
      sleepDelta * 0.7 +
      stressPenalty * 0.95 +
      dietFactor * 0.5 +
      smokeFactor * 0.65 +
      alcoholFactor * 0.45
  );
  organs.heart = {
    ...ORGANS_CATALOG[1],
    score: heartScore,
    status: scoreToStatus(heartScore),
    metrics: [
      {
        label: 'Activity Support',
        value: activityMinutes >= 30 ? 'Active' : 'Sedentary',
      },
      {
        label: 'Habit Strain',
        value: qualitativeLevel(heartScore, ['Elevated', 'Moderate', 'Low']),
      },
      {
        label: 'Irritant Load',
        value: smokingHabit === 'none' && alcoholConsumption === 'none' ? 'Minimal' : 'Present',
      },
    ],
    drivers: [
      buildDriver(
        'Daily movement',
        activityFactor,
        activityMinutes >= 30
          ? `${activityMinutes} min/day supports regular circulatory conditioning.`
          : `${activityMinutes} min/day offers minimal daily aerobic stimulation.`
      ),
      buildDriver(
        'Stress & sleep balance',
        stressPenalty + sleepDelta * 0.6,
        stressLevel <= 4 && sleepHours >= 7
          ? 'Restrained stress and full rest support calm resting demand.'
          : 'Higher stress or shorter sleep increases daily cardiovascular workload.'
      ),
      buildDriver(
        'Smoking & alcohol habits',
        smokeFactor + alcoholFactor * 0.5,
        smokingHabit === 'none' && alcoholConsumption === 'none'
          ? 'No smoking or regular alcohol load detected in current inputs.'
          : 'Tobacco or frequent alcohol exposure adds avoidable vascular strain.'
      ),
    ],
  };

  // 3. Lungs
  const lungsScore = clamp(
    68 +
      activityFactor * 1.05 +
      smokeFactor * 1.3 +
      waterFactor * 0.35 +
      screenFactor * 0.2
  );
  organs.lungs = {
    ...ORGANS_CATALOG[2],
    score: lungsScore,
    status: scoreToStatus(lungsScore),
    metrics: [
      {
        label: 'Airway Exposure',
        value: smokingHabit === 'none' ? 'Clear' : smokingHabit === 'occasional' ? 'Mild Load' : 'High Load',
      },
      {
        label: 'Aerobic Demand',
        value: activityMinutes >= 30 ? 'Engaged' : 'Low',
      },
      {
        label: 'Hydration Support',
        value: waterIntakeLiters >= 2.0 ? 'Adequate' : 'Low',
      },
    ],
    drivers: [
      buildDriver(
        'Smoking habit',
        smokeFactor,
        smokingHabit === 'none'
          ? 'Zero smoking exposure keeps airway surfaces free of smoke irritants.'
          : 'Inhaled smoke directly irritates respiratory lining and slows clearance.'
      ),
      buildDriver(
        'Physical activity',
        activityFactor,
        activityMinutes >= 30
          ? `${activityMinutes} min/day encourages deeper breathing and ventilatory engagement.`
          : 'Sedentary routines keep breathing shallow through most of the day.'
      ),
      buildDriver(
        'Fluid intake',
        waterFactor,
        waterIntakeLiters >= 2.0
          ? 'Steady fluid intake supports normal airway moisture.'
          : 'Lower hydration can leave respiratory secretions thicker.'
      ),
    ],
  };

  // 4. Liver
  const liverScore = clamp(
    66 +
      dietFactor * 1.0 +
      alcoholFactor * 1.3 +
      waterFactor * 0.4 +
      activityFactor * 0.4 +
      sleepDelta * 0.35
  );
  organs.liver = {
    ...ORGANS_CATALOG[3],
    score: liverScore,
    status: scoreToStatus(liverScore),
    metrics: [
      {
        label: 'Alcohol Processing',
        value:
          alcoholConsumption === 'none'
            ? 'Unburdened'
            : alcoholConsumption === 'occasional'
              ? 'Light'
              : 'Elevated',
      },
      {
        label: 'Dietary Load',
        value:
          dietQuality === 'whole-food' || dietQuality === 'balanced' ? 'Balanced' : 'Heavy',
      },
      {
        label: 'Overall Support',
        value: qualitativeLevel(liverScore),
      },
    ],
    drivers: [
      buildDriver(
        'Alcohol consumption',
        alcoholFactor,
        alcoholConsumption === 'none'
          ? 'No alcohol intake keeps hepatic processing focused on normal metabolism.'
          : 'Alcohol requires dedicated enzymatic clearance ahead of other nutrients.'
      ),
      buildDriver(
        'Diet quality',
        dietFactor,
        dietQuality === 'whole-food' || dietQuality === 'balanced'
          ? 'Balanced whole-food meals ease routine metabolic processing.'
          : 'Highly processed foods increase refined sugar and fat processing demand.'
      ),
      buildDriver(
        'Activity & rest',
        activityFactor + sleepDelta,
        activityMinutes >= 30 && sleepHours >= 7
          ? 'Movement and consistent sleep support healthy daily metabolic rhythm.'
          : 'Low movement or short sleep can slow daily metabolic turnover.'
      ),
    ],
  };

  // 5. Kidneys
  const kidneysScore = clamp(
    65 +
      waterFactor * 1.55 +
      dietFactor * 0.45 +
      alcoholFactor * 0.5 +
      stressPenalty * 0.35 +
      activityFactor * 0.3
  );
  organs.kidneys = {
    ...ORGANS_CATALOG[4],
    score: kidneysScore,
    status: scoreToStatus(kidneysScore),
    metrics: [
      {
        label: 'Hydration Status',
        value: waterIntakeLiters >= 2.0 ? 'Adequate' : waterIntakeLiters >= 1.3 ? 'Borderline' : 'Low',
      },
      {
        label: 'Fluid Turnover',
        value: `${waterIntakeLiters.toFixed(1)} L/day`,
      },
      {
        label: 'Dietary Balance',
        value: dietQuality === 'processed' ? 'Salty/Dense' : 'Balanced',
      },
    ],
    drivers: [
      buildDriver(
        'Daily water intake',
        waterFactor,
        waterIntakeLiters >= 2.0
          ? `${waterIntakeLiters.toFixed(1)} L/day supports steady fluid filtration without concentration.`
          : `${waterIntakeLiters.toFixed(1)} L/day requires greater water conservation during filtration.`
      ),
      buildDriver(
        'Diet & alcohol balance',
        dietFactor + alcoholFactor,
        dietQuality !== 'processed' && alcoholConsumption === 'none'
          ? 'Balanced meals and minimal alcohol reduce extra solute concentration.'
          : 'Processed foods or alcohol increase fluid conservation demand.'
      ),
      buildDriver(
        'Daily movement',
        activityFactor,
        activityMinutes >= 30
          ? 'Consistent movement supports healthy systemic circulation.'
          : 'Prolonged sitting slows peripheral fluid circulation.'
      ),
    ],
  };

  // 6. Gut
  const gutScore = clamp(
    65 +
      dietFactor * 1.15 +
      stressPenalty * 0.85 +
      waterFactor * 0.55 +
      activityFactor * 0.55 +
      alcoholFactor * 0.45
  );
  organs.gut = {
    ...ORGANS_CATALOG[5],
    score: gutScore,
    status: scoreToStatus(gutScore),
    metrics: [
      {
        label: 'Diet Fiber Link',
        value:
          dietQuality === 'whole-food'
            ? 'Rich'
            : dietQuality === 'balanced'
              ? 'Adequate'
              : 'Low',
      },
      {
        label: 'Motility Support',
        value: activityMinutes >= 30 && waterIntakeLiters >= 2.0 ? 'Active' : 'Slowed',
      },
      {
        label: 'Stress Reactivity',
        value: stressLevel >= 7 ? 'Elevated' : stressLevel >= 4 ? 'Moderate' : 'Calm',
      },
    ],
    drivers: [
      buildDriver(
        'Diet quality',
        dietFactor,
        dietQuality === 'whole-food' || dietQuality === 'balanced'
          ? 'Whole-food fiber supports digestive regularity and microbial diversity.'
          : 'Low-fiber processed meals reduce substrate for beneficial gut activity.'
      ),
      buildDriver(
        'Stress level',
        stressPenalty,
        stressLevel <= 4
          ? 'Lower stress helps maintain steady digestive coordination.'
          : 'High stress commonly disrupts gut motility and digestive comfort.'
      ),
      buildDriver(
        'Movement & water',
        activityFactor + waterFactor,
        activityMinutes >= 30 && waterIntakeLiters >= 2.0
          ? 'Regular movement and hydration help keep transit smooth.'
          : 'Low activity and lower water intake can slow digestive transit.'
      ),
    ],
  };

  const organList = ORGANS_CATALOG.map((item) => organs[item.id]);
  const systemicScore = Math.round(
    organList.reduce((sum, item) => sum + item.score, 0) / organList.length
  );

  return {
    isDemonstrationData: true,
    dataLabel: 'DEMONSTRATION DATA · ILLUSTRATIVE HABIT SIMULATION',
    disclaimer:
      'Demonstration simulation only. Illustrates general lifestyle-system relationships and does not provide medical diagnosis or clinical health scores.',
    systemicScore,
    systemicStatus: scoreToStatus(systemicScore),
    organs,
    organList,
    recommendations: generateDemonstrationRecommendations(habits, organs),
    summaryNarrative: buildSummaryNarrative(systemicScore, organList),
  };
}

function buildSummaryNarrative(systemicScore, organList) {
  const sorted = [...organList].sort((a, b) => a.score - b.score);
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];

  if (systemicScore >= 76) {
    return `Demonstration summary: current habits broadly support all six systems (illustrative index ${systemicScore}/100). ${highest.shortName} shows the strongest habit alignment, with ${lowest.shortName.toLowerCase()} offering the main area for fine-tuning.`;
  }
  if (systemicScore >= 56) {
    return `Demonstration summary: moderate habit load across systems (illustrative index ${systemicScore}/100). ${lowest.shortName} shows the earliest relative strain compared with ${highest.shortName.toLowerCase()}.`;
  }
  return `Demonstration summary: elevated cumulative habit load (illustrative index ${systemicScore}/100). ${lowest.shortName} and ${sorted[1].shortName.toLowerCase()} carry the heaviest combined lifestyle pressure under these inputs.`;
}

function generateDemonstrationRecommendations(habits, organs) {
  const candidates = [];

  if (habits.sleepHours < 7.5) {
    const target = Math.min(8.0, Number((habits.sleepHours + 1.0).toFixed(1)));
    candidates.push({
      id: 'rec-sleep',
      priorityScore: (7.5 - habits.sleepHours) * 18,
      title: 'Extend Nightly Sleep Window',
      targetOrgans: ['Brain', 'Heart'],
      rationale:
        'Moving closer to 7.5–8.0 hours of nightly sleep is associated with better daytime cognitive clarity and calmer autonomic recovery.',
      actionLabel: `Set sleep to ${target} hrs`,
      patch: { sleepHours: target },
      impactEstimate: 'Supports Brain & Heart',
    });
  }

  if (habits.waterIntakeLiters < 2.1) {
    const target = Math.min(2.4, Number((habits.waterIntakeLiters + 0.6).toFixed(1)));
    candidates.push({
      id: 'rec-water',
      priorityScore: (2.1 - habits.waterIntakeLiters) * 24,
      title: 'Increase Daily Water Intake',
      targetOrgans: ['Kidneys', 'Brain', 'Gut'],
      rationale:
        'Raising fluid intake toward 2.1–2.5 L/day eases renal fluid conservation and supports steady digestive transit.',
      actionLabel: `Set water to ${target.toFixed(1)} L`,
      patch: { waterIntakeLiters: target },
      impactEstimate: 'Supports Kidneys & Gut',
    });
  }

  if (habits.activityMinutes < 35) {
    const target = Math.min(45, habits.activityMinutes + 20);
    candidates.push({
      id: 'rec-activity',
      priorityScore: (35 - habits.activityMinutes) * 1.4,
      title: 'Add Daily Moderate Movement',
      targetOrgans: ['Heart', 'Lungs', 'Gut'],
      rationale:
        'Aiming for 30–45 minutes of daily physical activity engages pulmonary capacity, circulation, and gut motility.',
      actionLabel: `Set activity to ${target} min`,
      patch: { activityMinutes: target },
      impactEstimate: 'Supports Heart & Lungs',
    });
  }

  if (habits.dietQuality === 'processed' || habits.dietQuality === 'mixed') {
    const target = habits.dietQuality === 'processed' ? 'mixed' : 'balanced';
    candidates.push({
      id: 'rec-diet',
      priorityScore: habits.dietQuality === 'processed' ? 28 : 16,
      title: 'Increase Whole-Food & Fiber Proportion',
      targetOrgans: ['Gut', 'Liver'],
      rationale:
        'Shifting meals toward vegetables, intact grains, and minimally processed proteins supports digestive comfort and steady liver metabolism.',
      actionLabel: `Shift diet to ${target === 'mixed' ? 'Mixed' : 'Balanced'}`,
      patch: { dietQuality: target },
      impactEstimate: 'Supports Gut & Liver',
    });
  }

  if (habits.screenTimeHours > 7.0) {
    const target = Math.max(5.0, Number((habits.screenTimeHours - 2.0).toFixed(1)));
    candidates.push({
      id: 'rec-screen',
      priorityScore: (habits.screenTimeHours - 7.0) * 4.5,
      title: 'Trim Prolonged Screen Exposure',
      targetOrgans: ['Brain'],
      rationale:
        'Reducing continuous screen hours and stepping away before bedtime eases visual fatigue and supports sleep onset.',
      actionLabel: `Set screen time to ${target} hrs`,
      patch: { screenTimeHours: target },
      impactEstimate: 'Eases Brain & Visual Load',
    });
  }

  if (habits.stressLevel >= 5) {
    const target = Math.max(3, habits.stressLevel - 2);
    candidates.push({
      id: 'rec-stress',
      priorityScore: (habits.stressLevel - 3) * 8.0,
      title: 'Lower Daily Stress Load',
      targetOrgans: ['Heart', 'Brain', 'Gut'],
      rationale:
        'Structured breaks, outdoor daylight, and slower breathing can help ease everyday tension across cardiovascular and digestive systems.',
      actionLabel: `Set stress to ${target}/10`,
      patch: { stressLevel: target },
      impactEstimate: 'Eases Systemic Tension',
    });
  }

  if (habits.smokingHabit !== 'none') {
    const target = habits.smokingHabit === 'daily' ? 'occasional' : 'none';
    candidates.push({
      id: 'rec-smoking',
      priorityScore: habits.smokingHabit === 'daily' ? 40 : 24,
      title: 'Reduce Inhaled Smoke Exposure',
      targetOrgans: ['Lungs', 'Heart'],
      rationale:
        'Reducing or eliminating smoking relieves direct airway irritation and lowers circulatory strain.',
      actionLabel: target === 'none' ? 'Set smoking to None' : 'Reduce to Occasional',
      patch: { smokingHabit: target },
      impactEstimate: 'Relieves Lungs & Heart',
    });
  }

  if (habits.alcoholConsumption === 'moderate' || habits.alcoholConsumption === 'frequent') {
    const target = habits.alcoholConsumption === 'frequent' ? 'moderate' : 'occasional';
    candidates.push({
      id: 'rec-alcohol',
      priorityScore: habits.alcoholConsumption === 'frequent' ? 34 : 20,
      title: 'Moderate Weekly Alcohol Intake',
      targetOrgans: ['Liver', 'Brain', 'Kidneys'],
      rationale:
        'Reducing weekly drinks frees hepatic metabolic bandwidth and supports deeper overnight sleep quality.',
      actionLabel: `Shift alcohol to ${target === 'moderate' ? 'Moderate' : 'Occasional'}`,
      patch: { alcoholConsumption: target },
      impactEstimate: 'Supports Liver & Sleep',
    });
  }

  if (candidates.length === 0) {
    const lowestOrgan = Object.values(organs).sort((a, b) => a.score - b.score)[0];
    candidates.push({
      id: 'rec-maintain',
      priorityScore: 10,
      title: 'Maintain Balanced Daily Cadence',
      targetOrgans: [lowestOrgan.shortName, 'Systemic'],
      rationale:
        'All eight demonstration parameters sit in supportive bands. Keeping sleep, hydration, and movement steady maintains overall balance.',
      actionLabel: 'Demonstration Baseline Balanced',
      patch: null,
      impactEstimate: 'Habit Balance Sustained',
    });
  }

  return candidates.sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 4);
}
