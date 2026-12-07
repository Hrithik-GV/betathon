/**
 * Static anatomical metadata for BODYVERSE's 6 standardized organ identifiers
 * ('brain', 'heart', 'lungs', 'liver', 'kidneys', 'stomach') matching
 * backend/schemas/lifestyle.py ORGAN_IDS.
 */

export const ORGANS_CATALOG = [
  {
    id: 'brain',
    code: '01',
    name: 'Brain',
    fullName: 'Brain & Cognitive Axis',
    system: 'Nervous System',
    biologicalFunction:
      'Coordinates attention, memory consolidation, circadian timing, and daily cognitive clarity.',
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
    fullName: 'Heart & Vascular System',
    system: 'Cardiovascular System',
    biologicalFunction:
      'Maintains continuous blood circulation and oxygen delivery across shifting physical and mental demands.',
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
      'Facilitates oxygen uptake and carbon dioxide release while clearing inhaled particles along mucosal airways.',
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
      'Processes absorbed nutrients, regulates glycogen and lipid balance, and metabolizes alcohol and other compounds.',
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
      'Filters metabolic byproducts from the bloodstream and regulates water and electrolyte balance.',
    anchor: [0, 0.91, -0.055],
    focusTarget: [0, 0.91, -0.02],
    cameraOffset: [-0.7, 0.98, 1.4],
    meshKeywords: ['kidney', 'renal', 'nephr'],
    radius: 0.055,
  },
  {
    id: 'stomach',
    code: '06',
    name: 'Stomach & Gut',
    fullName: 'Stomach & Digestive Tract',
    system: 'Digestive System',
    biologicalFunction:
      'Breaks down food, absorbs nutrients and water, and supports digestive comfort and motility.',
    anchor: [0.01, 0.84, 0.055],
    focusTarget: [0, 0.84, 0.02],
    cameraOffset: [0.4, 0.9, 1.48],
    meshKeywords: ['gut', 'stomach', 'intestine', 'digestive', 'colon', 'enteric'],
    radius: 0.088,
  },
];

export const ORGAN_CATALOG_MAP = Object.fromEntries(
  ORGANS_CATALOG.map((organ) => [organ.id, organ])
);

/**
 * Hydrates a backend LifestyleAnalysis (or demo analysis matching the exact same schema)
 * with static anatomical display metadata (names, systems, 3D anchor fallbacks).
 * Never alters or invents backend scores, statuses, reasons, explanations, or recommendations.
 */
export function formatAnalysisForDisplay(apiResult, { isDemo = false } = {}) {
  const organList = ORGANS_CATALOG.map((meta) => {
    const backendOrgan = apiResult.organs[meta.id];
    return {
      ...meta,
      ...backendOrgan,
    };
  });

  const organs = Object.fromEntries(organList.map((item) => [item.id, item]));

  const categoryCounts = organList.reduce(
    (acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    },
    { normal: 0, warning: 0, critical: 0 }
  );

  const overallCategory =
    categoryCounts.critical > 0
      ? 'critical'
      : categoryCounts.warning > 0
        ? 'warning'
        : 'normal';

  return {
    ...apiResult,
    isDemo,
    overallCategory,
    categoryCounts,
    organs,
    organList,
  };
}
