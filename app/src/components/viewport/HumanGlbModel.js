import { useFrame } from '@react-three/fiber/native';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { getImpactMeta } from '../../utils/formatters';
import {
  OUTER_SHELL_MESH_NAMES,
  inspectSceneHierarchy,
  resolveOrganIdForMesh,
} from '../../utils/organMeshMapping';

const HIGHLIGHT_IVORY = new THREE.Color('#FFFDF8');
const ZERO_COLOR = new THREE.Color(0x000000);

function cloneMaterialPreservingAppearance(material) {
  if (Array.isArray(material)) {
    return material.map((item) => cloneMaterialPreservingAppearance(item));
  }
  const cloned = material.clone();
  cloned.userData = {
    ...cloned.userData,
    originalColor: cloned.color ? cloned.color.clone() : new THREE.Color('#D8D4CA'),
    originalEmissive: cloned.emissive ? cloned.emissive.clone() : new THREE.Color(0x000000),
    originalEmissiveIntensity:
      typeof cloned.emissiveIntensity === 'number' ? cloned.emissiveIntensity : 0,
  };
  return cloned;
}

function getMaterialsList(material) {
  if (!material) return [];
  return Array.isArray(material) ? material : [material];
}

function findFirstOrganIntersection(intersections) {
  if (!Array.isArray(intersections)) return null;
  for (const hit of intersections) {
    const organId = hit.object?.userData?.organId;
    if (organId) return organId;
  }
  return null;
}

/**
 * Renders the parsed human-body.glb scene inside React Three Fiber Native,
 * normalizing height/grounding, freezing static transforms for mobile GPU perf,
 * preserving Outer_Body_Shell transparency, driving status colors & pulses,
 * and handling tap organ selection.
 */
export function HumanGlbModel({
  gltf,
  organs,
  selectedOrganId,
  visualizationMode,
  isGestureActiveRef,
  onSelectOrgan,
  onSceneInspected,
}) {
  const scratchColor = useRef(new THREE.Color());
  const impactScratch = useRef(new THREE.Color());
  const transitionRemainingRef = useRef(1.2);
  const prevDepsRef = useRef({ mode: null, selected: undefined, organs: null });

  const { normalizedScene, scaleFactor, offset, inspection, organBounds, organMeshes } =
    useMemo(() => {
      const clone = gltf.scene.clone(true);
      const rawBox = new THREE.Box3().setFromObject(clone);
      const rawSize = new THREE.Vector3();
      const rawCenter = new THREE.Vector3();
      rawBox.getSize(rawSize);
      rawBox.getCenter(rawCenter);

      const targetHeight = 1.74;
      const scale = rawSize.y > 0 ? targetHeight / rawSize.y : 1;
      const computedOffset = [
        -rawCenter.x * scale,
        -rawBox.min.y * scale,
        -rawCenter.z * scale,
      ];

      const interactiveMeshes = [];

      clone.traverse((child) => {
        if (child.isMesh) {
          if (child.material) {
            child.material = cloneMaterialPreservingAppearance(child.material);
          }

          if (OUTER_SHELL_MESH_NAMES.has(child.name)) {
            if (!Array.isArray(child.material) && child.material) {
              child.material.depthWrite = false;
            }
            child.raycast = () => null;
          }

          const organId = resolveOrganIdForMesh(child.name, { organsCatalog: organs });
          child.userData.organId = organId;
          child.castShadow = false;
          child.receiveShadow = false;

          if (organId) {
            interactiveMeshes.push(child);
          }
        }

        // Freeze static node transforms to skip per-frame matrix recomputation
        child.updateMatrix();
        child.matrixAutoUpdate = false;
      });

      const wrapper = new THREE.Group();
      wrapper.position.set(...computedOffset);
      wrapper.scale.setScalar(scale);
      wrapper.add(clone);
      wrapper.updateMatrixWorld(true);

      const boundsByOrgan = {};
      interactiveMeshes.forEach((child) => {
        const organId = child.userData.organId;
        const meshBox = new THREE.Box3().setFromObject(child);
        if (!boundsByOrgan[organId]) {
          boundsByOrgan[organId] = meshBox;
        } else {
          boundsByOrgan[organId].union(meshBox);
        }
      });

      const formattedBounds = {};
      Object.entries(boundsByOrgan).forEach(([organId, box]) => {
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);

        const maxDim = Math.max(size.x, size.y, size.z, 0.16);
        const distance = Math.max(0.78, Math.min(1.35, maxDim * 3.1));
        const xBias = organId === 'liver' ? -0.28 : 0.28;

        formattedBounds[organId] = {
          center: [center.x, center.y, center.z],
          labelAnchor: [
            center.x + (organId === 'liver' ? -0.18 : 0.18),
            center.y + 0.04,
            center.z + 0.06,
          ],
          target: [center.x, center.y, center.z],
          cameraPosition: [center.x + xBias, center.y + 0.08, center.z + distance],
        };
      });

      const sceneInspection = inspectSceneHierarchy(clone, organs);

      return {
        normalizedScene: clone,
        scaleFactor: scale,
        offset: computedOffset,
        inspection: sceneInspection,
        organBounds: formattedBounds,
        organMeshes: interactiveMeshes,
      };
    }, [gltf.scene, organs]);

  useEffect(() => {
    if (typeof onSceneInspected === 'function') {
      onSceneInspected({ inspection, organBounds });
    }
  }, [inspection, organBounds, onSceneInspected]);

  useEffect(() => {
    return () => {
      normalizedScene.traverse((child) => {
        if (!child.isMesh || !child.material) return;
        const mats = getMaterialsList(child.material);
        mats.forEach((mat) => mat.dispose?.());
      });
    };
  }, [normalizedScene]);

  const organMap = useMemo(
    () => Object.fromEntries(organs.map((o) => [o.id, o])),
    [organs]
  );

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const prev = prevDepsRef.current;

    if (
      prev.mode !== visualizationMode ||
      prev.selected !== selectedOrganId ||
      prev.organs !== organs
    ) {
      prev.mode = visualizationMode;
      prev.selected = selectedOrganId;
      prev.organs = organs;
      transitionRemainingRef.current = 1.1;
    }

    const isSettling = transitionRemainingRef.current > 0;
    if (isSettling) {
      transitionRemainingRef.current = Math.max(0, transitionRemainingRef.current - delta);
    }

    const step = isSettling ? Math.min(1, delta * 5.5) : 1;
    const t = clock.getElapsedTime();

    for (const mesh of organMeshes) {
      const organId = mesh.userData.organId;
      const organ = organMap[organId];
      if (!organ) continue;

      const isSelected = selectedOrganId === organId;
      const hasAnySelection = Boolean(selectedOrganId);

      let pulseBoost = 0;
      if (visualizationMode === 'impact' && organ.status && !isSelected) {
        if (organ.animation === 'intense_pulse') {
          pulseBoost = (Math.sin(t * 3.4) * 0.5 + 0.5) * 0.14;
        } else if (organ.animation === 'pulse') {
          pulseBoost = (Math.sin(t * 2.0) * 0.5 + 0.5) * 0.07;
        }
      }

      // Skip material writes when transition settled and this organ is not pulsing
      if (!isSettling && pulseBoost === 0) {
        continue;
      }

      const impactHex = organ.status ? getImpactMeta(organ.status).hex : '#D8D4CA';
      impactScratch.current.set(impactHex);

      const materials = getMaterialsList(mesh.material);
      for (const mat of materials) {
        if (isSettling) {
          const origColor = mat.userData?.originalColor;
          if (mat.color && origColor) {
            if (visualizationMode === 'impact' && organ.status) {
              scratchColor.current.copy(origColor).lerp(impactScratch.current, 0.78);
            } else {
              scratchColor.current.copy(origColor);
            }

            if (hasAnySelection && !isSelected) {
              scratchColor.current.multiplyScalar(0.56);
            }

            mat.color.lerp(scratchColor.current, step);
          }
        }

        if ('emissive' in mat && mat.emissive) {
          let targetEmissive = mat.userData?.originalEmissive || ZERO_COLOR;
          let targetIntensity = mat.userData?.originalEmissiveIntensity ?? 0;

          if (isSelected) {
            targetEmissive = HIGHLIGHT_IVORY;
            targetIntensity = 0.28;
          } else if (pulseBoost > 0) {
            targetEmissive = impactScratch.current;
            targetIntensity = pulseBoost;
          }

          if (isSettling) {
            mat.emissive.lerp(targetEmissive, step);
            mat.emissiveIntensity = THREE.MathUtils.lerp(
              mat.emissiveIntensity ?? 0,
              targetIntensity,
              step
            );
          } else {
            mat.emissive.copy(targetEmissive);
            mat.emissiveIntensity = targetIntensity;
          }
        }
      }
    }
  });

  return (
    <group
      position={offset}
      scale={[scaleFactor, scaleFactor, scaleFactor]}
      onClick={(e) => {
        if (isGestureActiveRef?.current) return;
        const hitOrgan = findFirstOrganIntersection(e.intersections);
        if (hitOrgan) {
          e.stopPropagation();
          onSelectOrgan(hitOrgan);
        }
      }}
    >
      <primitive object={normalizedScene} />
    </group>
  );
}
