import { scoreToStatus } from './formatters';

export const ORGANS_CATALOG = [
  {
    id: 'brain',
    code: 'ORG-01',
    name: 'Neurological & Cognitive',
    shortName: 'Brain',
    latinName: 'Encephalon · Prefrontal & Glymphatic Axis',
    anchor: [0, 1.56, 0.01],
    focusTarget: [0, 1.54, 0],
    cameraOffset: [0.35, 1.62, 1.35],
    meshKeywords: ['brain', 'cranium', 'head', 'neural', 'encephalon'],
    radius: 0.09,
    summary:
      'Governs executive clarity, circadian architecture, and overnight metabolic waste clearance.',
  },
  {
    id: 'heart',
    code: 'ORG-02',
    name: 'Cardiovascular Pump',
    shortName: 'Heart',
    latinName: 'Cor · Myocardial & Autonomic Tone',
    anchor: [0.035, 1.15, 0.06],
    focusTarget: [0, 1.14, 0.02],
    cameraOffset: [0.45, 1.22, 1.45],
    meshKeywords: ['heart', 'cardio', 'myocardium', 'cor'],
    radius: 0.068,
    summary:
      'Maintains systemic perfusion pressure, heart-rate variability, and vascular elasticity.',
  },
  {
    id: 'lungs',
    code: 'ORG-03',
    name: 'Pulmonary Exchange',
    shortName: 'Lungs',
    latinName: 'Pulmones · Alveolar Ventilation',
    anchor: [0, 1.17, 0.01],
    focusTarget: [0, 1.17, 0],
    cameraOffset: [0.55, 1.24, 1.55],
    meshKeywords: ['lung', 'pulmonary', 'respiratory', 'bronch'],
    radius: 0.11,
    summary:
      'Balances arterial oxygen saturation, carbon dioxide buffering, and mucosal immune defense.',
  },
  {
    id: 'liver',
    code: 'ORG-04',
    name: 'Hepatic Metabolism',
    shortName: 'Liver',
    latinName: 'Hepar · Enzymatic & Lipid Processing',
    anchor: [-0.075, 0.96, 0.045],
    focusTarget: [-0.04, 0.96, 0.02],
    cameraOffset: [-0.55, 1.04, 1.45],
    meshKeywords: ['liver', 'hepatic', 'hepar'],
    radius: 0.072,
    summary:
      'Orchestrates detoxification pathways, glycogen storage, and post-prandial lipid balance.',
  },
  {
    id: 'kidneys',
    code: 'ORG-05',
    name: 'Renal Filtration',
    shortName: 'Kidneys',
    latinName: 'Renes · Electrolyte & Osmotic Balance',
    anchor: [0, 0.91, -0.055],
    focusTarget: [0, 0.91, -0.02],
    cameraOffset: [-0.7, 0.98, 1.4],
    meshKeywords: ['kidney', 'renal', 'nephr'],
    radius: 0.055,
    summary:
      'Filters metabolic solutes, stabilizes blood osmolarity, and conserves essential electrolytes.',
  },
  {
    id: 'gut',
    code: 'ORG-06',
    name: 'Enteric & Microbiome',
    shortName: 'Gut',
    latinName: 'Tractus Digestivus · Mucosa & Motility',
    anchor: [0.01, 0.84, 0.055],
    focusTarget: [0, 0.84, 0.02],
    cameraOffset: [0.4, 0.9, 1.48],
    meshKeywords: ['gut', 'stomach', 'intestine', 'digestive', 'colon', 'enteric'],
    radius: 0.088,
    summary:
      'Integrates nutrient absorption, enteric nerve signaling, and microbial short-chain fatty acid synthesis.',
  },
];

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(value)));

function buildDriver(label, impact, detail) {
  return {
    label,
    direction: impact >= 0 ? 'positive' : 'negative',
    magnitude: Math.abs(Math.round(impact)),
    detail,
  };
}

/**
 * Deterministic physiological evaluation engine used instantaneously in the browser
 * and as a seamless fallback when Member 2's FastAPI service is offline.
 */
export function evaluateOrganPhysiology(habits) {
  const {
    sleepHours,
    hydrationLiters,
    activityMinutes,
    nutritionScore,
    stressLevel,
    exposureLevel,
  } = habits;

  // Normalized sub-factors
  const sleepDelta =
    sleepHours >= 7 && sleepHours <= 9
      ? 16
      : sleepHours < 7
        ? (sleepHours - 7) * 11
        : -(sleepHours - 9) * 5;
  const hydrationFactor =
    hydrationLiters >= 2.0 && hydrationLiters <= 3.3
      ? 14
      : hydrationLiters < 2.0
        ? (hydrationLiters - 2.0) * 16
        : -(hydrationLiters - 3.3) * 6;
  const activityFactor =
    activityMinutes >= 30
      ? Math.min(18, 6 + (activityMinutes - 30) * 0.28)
      : (activityMinutes - 30) * 0.6;
  const nutritionFactor = (nutritionScore - 60) * 0.42;
  const stressPenalty = (stressLevel - 3) * -4.2;
  const exposurePenalty = exposureLevel === 0 ? 6 : exposureLevel === 1 ? -9 : -22;

  const organs = {};

  // 1. Brain
  const brainScore = clamp(
    64 +
      sleepDelta * 1.25 +
      hydrationFactor * 0.65 +
      stressPenalty * 0.95 +
      activityFactor * 0.45 +
      exposurePenalty * 0.35
  );
  organs.brain = {
    ...ORGANS_CATALOG[0],
    score: brainScore,
    status: scoreToStatus(brainScore),
    metrics: [
      {
        label: 'Glymphatic Clearance',
        value: `${clamp(50 + sleepDelta * 2.2)}%`,
      },
      {
        label: 'Cortical Focus',
        value: `${clamp(58 + sleepDelta * 1.1 + hydrationFactor * 0.9 + stressPenalty * 0.7)}/100`,
      },
      {
        label: 'Allostatic Load',
        value: stressLevel >= 7 ? 'Elevated' : stressLevel >= 4 ? 'Moderate' : 'Low',
      },
    ],
    drivers: [
      buildDriver(
        'Sleep architecture',
        sleepDelta * 1.25,
        sleepHours >= 7
          ? `${sleepHours}h supports deep-wave cerebrospinal clearance.`
          : `${sleepHours}h curtails REM consolidation and raises neural fatigue.`
      ),
      buildDriver(
        'Cortisol load',
        stressPenalty * 0.95,
        stressLevel <= 4
          ? 'Balanced autonomic tone preserves prefrontal executive function.'
          : 'Sustained sympathetic arousal narrows working-memory bandwidth.'
      ),
      buildDriver(
        'Cerebral hydration',
        hydrationFactor * 0.65,
        hydrationLiters >= 2.0
          ? 'Adequate plasma volume supports stable neurovascular perfusion.'
          : 'Mild hypohydration increases perceived cognitive effort.'
      ),
    ],
  };

  // 2. Heart
  const heartScore = clamp(
    65 +
      activityFactor * 1.15 +
      sleepDelta * 0.8 +
      stressPenalty * 1.05 +
      nutritionFactor * 0.55 +
      exposurePenalty * 0.6
  );
  organs.heart = {
    ...ORGANS_CATALOG[1],
    score: heartScore,
    status: scoreToStatus(heartScore),
    metrics: [
      {
        label: 'Autonomic HRV Tone',
        value: `${clamp(54 + activityFactor * 1.3 + stressPenalty * 1.1 + sleepDelta * 0.7)} ms`,
      },
      {
        label: 'Resting Strain',
        value: heartScore >= 74 ? 'Low' : heartScore >= 52 ? 'Guarded' : 'Elevated',
      },
      {
        label: 'Vascular Reserve',
        value: `${clamp(60 + activityFactor * 1.1 + nutritionFactor * 0.7 + exposurePenalty * 0.5)}%`,
      },
    ],
    drivers: [
      buildDriver(
        'Aerobic conditioning',
        activityFactor * 1.15,
        activityMinutes >= 30
          ? `${activityMinutes} min/day strengthens stroke volume and endothelial nitric oxide.`
          : 'Low daily movement reduces peripheral vascular compliance.'
      ),
      buildDriver(
        'Sympathetic drive',
        stressPenalty * 1.05,
        stressLevel <= 4
          ? 'Restrained stress keeps resting heart rate variability resilient.'
          : 'Chronic catecholamine signaling elevates myocardial workload.'
      ),
      buildDriver(
        'Overnight recovery',
        sleepDelta * 0.8,
        sleepHours >= 7
          ? 'Full nocturnal blood-pressure dipping reduces arterial wall shear.'
          : 'Truncated sleep blunts nocturnal parasympathetic rebound.'
      ),
    ],
  };

  // 3. Lungs
  const lungsScore = clamp(
    68 +
      activityFactor * 1.1 +
      exposurePenalty * 1.15 +
      hydrationFactor * 0.4 +
      stressPenalty * 0.35
  );
  organs.lungs = {
    ...ORGANS_CATALOG[2],
    score: lungsScore,
    status: scoreToStatus(lungsScore),
    metrics: [
      {
        label: 'Ventilatory Efficiency',
        value: `${clamp(62 + activityFactor * 1.2 + exposurePenalty * 0.8)}%`,
      },
      {
        label: 'Mucosal Clearance',
        value: `${clamp(64 + hydrationFactor * 1.1 + exposurePenalty * 1.1)}%`,
      },
      {
        label: 'Airway Irritant Load',
        value: exposureLevel === 0 ? 'Minimal' : exposureLevel === 1 ? 'Mild' : 'High',
      },
    ],
    drivers: [
      buildDriver(
        'Cardiorespiratory demand',
        activityFactor * 1.1,
        activityMinutes >= 30
          ? 'Regular diaphragmatic excursion recruits basal alveolar units.'
          : 'Shallow sedentary breathing limits maximal gas-exchange reserve.'
      ),
      buildDriver(
        'Inhalant & systemic load',
        exposurePenalty * 1.15,
        exposureLevel === 0
          ? 'Clear bronchial mucosa maintains rapid ciliary transport.'
          : 'Exposure irritates epithelial lining and slows mucociliary clearance.'
      ),
      buildDriver(
        'Airway hydration',
        hydrationFactor * 0.4,
        hydrationLiters >= 2.0
          ? 'Well-hydrated surfactant layer aids alveolar compliance.'
          : 'Lower fluid intake thickens respiratory tract secretions.'
      ),
    ],
  };

  // 4. Liver
  const liverScore = clamp(
    66 +
      nutritionFactor * 1.15 +
      exposurePenalty * 1.25 +
      hydrationFactor * 0.5 +
      sleepDelta * 0.45 +
      activityFactor * 0.4
  );
  organs.liver = {
    ...ORGANS_CATALOG[3],
    score: liverScore,
    status: scoreToStatus(liverScore),
    metrics: [
      {
        label: 'Metabolic Throughput',
        value: `${clamp(60 + nutritionFactor * 1.0 + activityFactor * 0.6)}%`,
      },
      {
        label: 'Detoxification Reserve',
        value: `${clamp(64 + exposurePenalty * 1.3 + hydrationFactor * 0.6)}%`,
      },
      {
        label: 'Glycemic Buffering',
        value: nutritionScore >= 70 ? 'Steady' : nutritionScore >= 50 ? 'Variable' : 'Taxed',
      },
    ],
    drivers: [
      buildDriver(
        'Alcohol / toxin clearance',
        exposurePenalty * 1.25,
        exposureLevel === 0
          ? 'Minimal xenobiotic burden frees Phase I/II enzymatic capacity.'
          : 'Prioritizing toxin oxidation shifts hepatic lipid metabolism.'
      ),
      buildDriver(
        'Whole-food nutrient profile',
        nutritionFactor * 1.15,
        nutritionScore >= 70
          ? 'High phytonutrient and low refined-sugar load eases hepatic lipogenesis.'
          : 'Refined carbohydrates increase de novo triglyceride synthesis.'
      ),
      buildDriver(
        'Circadian liver clock',
        sleepDelta * 0.45,
        sleepHours >= 7
          ? 'Consistent rest aligns nocturnal glycogenolysis and bile synthesis.'
          : 'Short sleep disrupts peripheral insulin sensitivity.'
      ),
    ],
  };

  // 5. Kidneys
  const kidneysScore = clamp(
    64 +
      hydrationFactor * 1.55 +
      nutritionFactor * 0.5 +
      stressPenalty * 0.45 +
      exposurePenalty * 0.55 +
      activityFactor * 0.35
  );
  organs.kidneys = {
    ...ORGANS_CATALOG[4],
    score: kidneysScore,
    status: scoreToStatus(kidneysScore),
    metrics: [
      {
        label: 'Osmotic Clearance',
        value: `${clamp(56 + hydrationFactor * 1.8)}%`,
      },
      {
        label: 'Solute Concentration',
        value: hydrationLiters >= 2.0 ? 'Balanced' : hydrationLiters >= 1.3 ? 'Elevated' : 'Concentrated',
      },
      {
        label: 'Vascular Perfusion',
        value: `${clamp(62 + activityFactor * 0.7 + stressPenalty * 0.5 + hydrationFactor * 0.8)}%`,
      },
    ],
    drivers: [
      buildDriver(
        'Fluid turnover',
        hydrationFactor * 1.55,
        hydrationLiters >= 2.0
          ? `${hydrationLiters.toFixed(1)} L/day maintains steady glomerular filtration without concentration strain.`
          : `${hydrationLiters.toFixed(1)} L/day elevates antidiuretic hormone and solute density.`
      ),
      buildDriver(
        'Dietary sodium & solute load',
        nutritionFactor * 0.5,
        nutritionScore >= 70
          ? 'Whole foods provide potassium-rich buffering for renal tubules.'
          : 'Processed dietary load increases sodium reabsorption demand.'
      ),
      buildDriver(
        'Perfusion pressure',
        stressPenalty * 0.45,
        stressLevel <= 4
          ? 'Calm vascular tone protects delicate glomerular capillaries.'
          : 'Repeated sympathetic spikes elevate afferent arteriolar pressure.'
      ),
    ],
  };

  // 6. Gut
  const gutScore = clamp(
    65 +
      nutritionFactor * 1.2 +
      stressPenalty * 0.9 +
      hydrationFactor * 0.55 +
      activityFactor * 0.6 +
      exposurePenalty * 0.5
  );
  organs.gut = {
    ...ORGANS_CATALOG[5],
    score: gutScore,
    status: scoreToStatus(gutScore),
    metrics: [
      {
        label: 'Motility Rhythm',
        value: `${clamp(58 + activityFactor * 0.9 + hydrationFactor * 0.8 + stressPenalty * 0.6)}%`,
      },
      {
        label: 'Mucosal Integrity',
        value: `${clamp(60 + nutritionFactor * 1.1 + exposurePenalty * 0.7 + stressPenalty * 0.6)}%`,
      },
      {
        label: 'Enteric Tone',
        value: stressLevel >= 7 ? 'Reactive' : stressLevel >= 4 ? 'Sensitive' : 'Composed',
      },
    ],
    drivers: [
      buildDriver(
        'Dietary fiber & diversity',
        nutritionFactor * 1.2,
        nutritionScore >= 70
          ? 'Prebiotic fiber sustains mucosal butyrate and tight-junction integrity.'
          : 'Low whole-food density reduces short-chain fatty acid production.'
      ),
      buildDriver(
        'Brain-gut axis',
        stressPenalty * 0.9,
        stressLevel <= 4
          ? 'Parasympathetic vagal tone supports steady digestive secretion.'
          : 'High stress alters visceral sensitivity and slows gastric coordination.'
      ),
      buildDriver(
        'Peristaltic movement',
        activityFactor * 0.6 + hydrationFactor * 0.55,
        activityMinutes >= 30 && hydrationLiters >= 2.0
          ? 'Daily movement and hydration support smooth colonic transit.'
          : 'Combined low movement and fluid intake slow intestinal motility.'
      ),
    ],
  };

  const organList = ORGANS_CATALOG.map((item) => organs[item.id]);
  const systemicScore = Math.round(
    organList.reduce((sum, item) => sum + item.score, 0) / organList.length
  );

  const recommendations = generateRecommendations(habits, organs);

  return {
    systemicScore,
    systemicStatus: scoreToStatus(systemicScore),
    organs,
    organList,
    recommendations,
    summaryNarrative: buildSummaryNarrative(systemicScore, organList),
  };
}

function buildSummaryNarrative(systemicScore, organList) {
  const sorted = [...organList].sort((a, b) => a.score - b.score);
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];

  if (systemicScore >= 78) {
    return `Systemic equilibrium is well supported (${systemicScore}/100). ${highest.shortName} resilience leads at ${highest.score}/100, while ${lowest.shortName.toLowerCase()} remains the primary margin for refinement (${lowest.score}/100).`;
  }
  if (systemicScore >= 58) {
    return `Moderate adaptive compensation across systems (${systemicScore}/100). ${lowest.shortName} exhibits the earliest strain (${lowest.score}/100) relative to stronger ${highest.shortName.toLowerCase()} reserve (${highest.score}/100).`;
  }
  return `Elevated multi-organ strain (${systemicScore}/100). ${lowest.shortName} (${lowest.score}/100) and ${sorted[1].shortName.toLowerCase()} (${sorted[1].score}/100) bear the steepest cumulative load under current habits.`;
}

function generateRecommendations(habits, organs) {
  const candidates = [];

  if (habits.sleepHours < 7.5) {
    const target = Math.min(8.0, Number((habits.sleepHours + 1.0).toFixed(1)));
    candidates.push({
      id: 'rec-sleep',
      priorityScore: (7.5 - habits.sleepHours) * 18,
      title: 'Extend Nocturnal Recovery Window',
      targetOrgans: ['Brain', 'Heart'],
      rationale:
        'Adding an hour of consolidated sleep restores slow-wave glymphatic clearance and lowers overnight cardiovascular sympathetic tone.',
      actionLabel: `Set sleep to ${target} hrs`,
      patch: { sleepHours: target },
      impactEstimate: `+${Math.round((target - habits.sleepHours) * 8)} pts neural & cardiac resilience`,
    });
  }

  if (habits.hydrationLiters < 2.2) {
    const target = Math.min(2.5, Number((habits.hydrationLiters + 0.6).toFixed(1)));
    candidates.push({
      id: 'rec-hydration',
      priorityScore: (2.2 - habits.hydrationLiters) * 24,
      title: 'Normalize Daily Osmotic Intake',
      targetOrgans: ['Kidneys', 'Brain', 'Gut'],
      rationale:
        'Raising fluid intake toward 2.2–2.5 L reduces urinary solute concentration, stabilizes plasma volume, and eases colonic transit.',
      actionLabel: `Raise hydration to ${target.toFixed(1)} L`,
      patch: { hydrationLiters: target },
      impactEstimate: `+${Math.round((target - habits.hydrationLiters) * 14)} pts renal filtration tone`,
    });
  }

  if (habits.activityMinutes < 35) {
    const target = Math.min(45, habits.activityMinutes + 20);
    candidates.push({
      id: 'rec-activity',
      priorityScore: (35 - habits.activityMinutes) * 1.4,
      title: 'Introduce Zone-2 Daily Movement',
      targetOrgans: ['Heart', 'Lungs', 'Gut'],
      rationale:
        'Thirty to forty-five minutes of brisk aerobic movement recruits alveolar reserve, improves endothelial elasticity, and stimulates peristalsis.',
      actionLabel: `Increase activity to ${target} min`,
      patch: { activityMinutes: target },
      impactEstimate: `+${Math.round((target - habits.activityMinutes) * 0.45)} pts cardiopulmonary reserve`,
    });
  }

  if (habits.nutritionScore < 72) {
    const target = Math.min(85, habits.nutritionScore + 15);
    candidates.push({
      id: 'rec-nutrition',
      priorityScore: (72 - habits.nutritionScore) * 0.95,
      title: 'Shift Toward Unrefined Fiber & Micronutrients',
      targetOrgans: ['Liver', 'Gut'],
      rationale:
        'Replacing refined glycemic loads with intact whole foods lowers hepatic triglyceride synthesis and feeds mucosal butyrate producers.',
      actionLabel: `Lift whole-food index to ${target}%`,
      patch: { nutritionScore: target },
      impactEstimate: `+${Math.round((target - habits.nutritionScore) * 0.55)} pts hepatic & enteric stability`,
    });
  }

  if (habits.stressLevel >= 5) {
    const target = Math.max(3, habits.stressLevel - 2);
    candidates.push({
      id: 'rec-stress',
      priorityScore: (habits.stressLevel - 3) * 8.5,
      title: 'De-Escalate Sympathetic Cortisol Tone',
      targetOrgans: ['Heart', 'Brain', 'Gut'],
      rationale:
        'Structured parasympathetic down-regulation (breath pacing, daylight breaks) lowers resting vascular tension and calms enteric reactivity.',
      actionLabel: `Reduce stress index to ${target}/10`,
      patch: { stressLevel: target },
      impactEstimate: `+${(habits.stressLevel - target) * 4} pts autonomic balance`,
    });
  }

  if (habits.exposureLevel > 0) {
    const target = Math.max(0, habits.exposureLevel - 1);
    candidates.push({
      id: 'rec-exposure',
      priorityScore: habits.exposureLevel * 22,
      title: 'Reduce Hepatic & Pulmonary Toxicant Load',
      targetOrgans: ['Liver', 'Lungs', 'Heart'],
      rationale:
        'Eliminating alcohol or inhalant irritants immediately restores Phase I/II hepatic enzyme availability and ciliary airway defense.',
      actionLabel: target === 0 ? 'Set exposure to None' : 'Reduce exposure to Occasional',
      patch: { exposureLevel: target },
      impactEstimate: '+14 pts hepatic & airway recovery',
    });
  }

  if (candidates.length === 0) {
    // Maintenance recommendation when user is already in optimal range
    const lowestOrgan = Object.values(organs).sort((a, b) => a.score - b.score)[0];
    candidates.push({
      id: 'rec-maintain',
      priorityScore: 10,
      title: 'Preserve Current Homeostatic Rhythm',
      targetOrgans: [lowestOrgan.shortName, 'Systemic'],
      rationale:
        'All six anatomical axes sit within nominal resilience bands. Maintain sleep regularity and hydration cadence to lock in autonomic stability.',
      actionLabel: 'Baseline Optimal',
      patch: null,
      impactEstimate: 'Homeostasis sustained',
    });
  }

  return candidates.sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 4);
}
