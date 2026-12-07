/**
 * Configurable mapping between actual mesh names found in Member 3's GLB scene
 * hierarchy (public/models/human-body.glb) and BODYVERSE logical organ IDs.
 *
 * Inspected GLB mesh names:
 * - Organ meshes: Brain, Heart, Lungs, Liver, Stomach, Intestines, Kidneys
 * - Contextual / structural meshes: Skeletal_System, Muscular_System,
 *   Nervous_Network, Vascular_Network, Airways_And_Diaphragm, Outer_Body_Shell
 */

export const EXACT_ORGAN_MESH_MAP = {
  Brain: 'brain',
  Heart: 'heart',
  Lungs: 'lungs',
  Liver: 'liver',
  Kidneys: 'kidneys',
  Stomach: 'gut',
  Intestines: 'gut',
};

export const STRUCTURAL_MESH_NAMES = new Set([
  'Skeletal_System',
  'Muscular_System',
  'Nervous_Network',
  'Vascular_Network',
  'Airways_And_Diaphragm',
  'Outer_Body_Shell',
]);

export const OUTER_SHELL_MESH_NAMES = new Set(['Outer_Body_Shell']);

/**
 * Resolves a GLB mesh name to a BODYVERSE organ ID using the exact mesh map first,
 * with optional keyword fallback for future compatible GLB revisions.
 */
export function resolveOrganIdForMesh(
  meshName,
  { exactMap = EXACT_ORGAN_MESH_MAP, organsCatalog = [] } = {}
) {
  if (!meshName) return null;

  if (Object.prototype.hasOwnProperty.call(exactMap, meshName)) {
    return exactMap[meshName];
  }

  const normalized = meshName.trim().toLowerCase();
  for (const [key, organId] of Object.entries(exactMap)) {
    if (key.toLowerCase() === normalized) {
      return organId;
    }
  }

  if (STRUCTURAL_MESH_NAMES.has(meshName)) {
    return null;
  }

  // Fallback keyword match only for non-structural meshes if a different GLB is loaded
  const keywordMatch = organsCatalog.find((organ) =>
    organ.meshKeywords?.some((kw) => normalized.includes(kw))
  );
  return keywordMatch ? keywordMatch.id : null;
}

/**
 * Inspects a loaded Three.js scene and summarizes discovered meshes and mapped organs.
 */
export function inspectSceneHierarchy(scene, organsCatalog = []) {
  const allMeshNames = [];
  const mappedByOrgan = {};
  const unmappedMeshNames = [];

  scene.traverse((node) => {
    if (!node.isMesh) return;
    const name = node.name || '(unnamed)';
    allMeshNames.push(name);

    const organId = resolveOrganIdForMesh(name, { organsCatalog });
    if (organId) {
      if (!mappedByOrgan[organId]) {
        mappedByOrgan[organId] = [];
      }
      mappedByOrgan[organId].push(name);
    } else {
      unmappedMeshNames.push(name);
    }
  });

  return {
    allMeshNames,
    mappedByOrgan,
    unmappedMeshNames,
    hasInteractiveOrgans: Object.keys(mappedByOrgan).length > 0,
  };
}
