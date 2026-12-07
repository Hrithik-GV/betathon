import { Html, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { getImpactMeta } from '../../utilities/formatters';
import {
  inspectSceneHierarchy,
  OUTER_SHELL_MESH_NAMES,
  resolveOrganIdForMesh,
} from '../../utilities/organMeshMapping';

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
  for (const hit of intersections) {
    const organId = hit.object?.userData?.organId;
    if (organId) return organId;
  }
  return null;
}

/**
 * Loads Member 3's GLB asset with useGLTF, normalizes scale/grounding,
 * clones materials per mesh, smoothly transitions colors based on backend
 * visualization status ('normal' | 'warning' | 'critical') and animation mode,
 * and keeps organ selection visually distinct.
 */
export function HumanGlbModel({
  modelPath,
  organs,
  selectedOrganId,
  visualizationMode,
  onSelectOrgan,
  onSceneInspected,
}) {
  const gltf = useGLTF(modelPath);
  const [hoveredOrganId, setHoveredOrganId] = useState(null);
  const scratchColor = useRef(new THREE.Color());
  const impactScratch = useRef(new THREE.Color());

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
        if (!child.isMesh) return;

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
        child.castShadow = !OUTER_SHELL_MESH_NAMES.has(child.name);
        child.receiveShadow = true;

        if (organId) {
          interactiveMeshes.push(child);
        }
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
      document.body.style.cursor = 'auto';
    };
  }, []);

  const organMap = useMemo(
    () => Object.fromEntries(organs.map((o) => [o.id, o])),
    [organs]
  );

  useFrame(({ clock }, delta) => {
    const step = Math.min(1, delta * 5.5);
    const t = clock.getElapsedTime();

    for (const mesh of organMeshes) {
      const organId = mesh.userData.organId;
      const organ = organMap[organId];
      if (!organ) continue;

      const isSelected = selectedOrganId === organId;
      const isHovered = hoveredOrganId === organId;
      const hasAnySelection = Boolean(selectedOrganId);

      const impactHex = getImpactMeta(organ.status).hex;
      impactScratch.current.set(impactHex);

      // Subtle pulse modulation driven by backend animation field ('idle' | 'pulse' | 'intense_pulse')
      let pulseBoost = 0;
      if (visualizationMode === 'impact') {
        if (organ.animation === 'intense_pulse') {
          pulseBoost = (Math.sin(t * 3.4) * 0.5 + 0.5) * 0.14;
        } else if (organ.animation === 'pulse') {
          pulseBoost = (Math.sin(t * 2.0) * 0.5 + 0.5) * 0.07;
        }
      }

      const materials = getMaterialsList(mesh.material);
      for (const mat of materials) {
        const origColor = mat.userData?.originalColor;
        if (mat.color && origColor) {
          if (visualizationMode === 'impact') {
            scratchColor.current.copy(origColor).lerp(impactScratch.current, 0.78);
          } else {
            scratchColor.current.copy(origColor);
          }

          if (hasAnySelection && !isSelected && !isHovered) {
            scratchColor.current.multiplyScalar(0.56);
          }

          mat.color.lerp(scratchColor.current, step);
        }

        if ('emissive' in mat && mat.emissive) {
          let targetEmissive = mat.userData?.originalEmissive || ZERO_COLOR;
          let targetIntensity = mat.userData?.originalEmissiveIntensity ?? 0;

          if (isSelected || isHovered) {
            targetEmissive = HIGHLIGHT_IVORY;
            targetIntensity = isSelected ? 0.28 : 0.18;
          } else if (pulseBoost > 0) {
            targetEmissive = impactScratch.current;
            targetIntensity = pulseBoost;
          }

          mat.emissive.lerp(targetEmissive, step);
          mat.emissiveIntensity = THREE.MathUtils.lerp(
            mat.emissiveIntensity ?? 0,
            targetIntensity,
            step
          );
        }
      }
    }
  });

  const activeTooltipOrganId = hoveredOrganId || selectedOrganId;
  const activeTooltipOrgan = activeTooltipOrganId ? organMap[activeTooltipOrganId] : null;
  const activeTooltipAnchor = activeTooltipOrganId
    ? organBounds[activeTooltipOrganId]?.labelAnchor
    : null;
  const tooltipImpact = activeTooltipOrgan
    ? getImpactMeta(activeTooltipOrgan.status)
    : null;

  return (
    <group>
      <group
        position={offset}
        scale={[scaleFactor, scaleFactor, scaleFactor]}
        onPointerMove={(e) => {
          const hitOrgan = findFirstOrganIntersection(e.intersections);
          if (hitOrgan) {
            e.stopPropagation();
            if (hoveredOrganId !== hitOrgan) {
              setHoveredOrganId(hitOrgan);
            }
            document.body.style.cursor = 'pointer';
          } else if (hoveredOrganId !== null) {
            setHoveredOrganId(null);
            document.body.style.cursor = 'auto';
          }
        }}
        onPointerOut={() => {
          setHoveredOrganId(null);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          const hitOrgan = findFirstOrganIntersection(e.intersections);
          if (hitOrgan) {
            e.stopPropagation();
            onSelectOrgan(hitOrgan);
          }
        }}
      >
        <primitive object={normalizedScene} />
      </group>

      {activeTooltipOrgan && activeTooltipAnchor && tooltipImpact && (
        <Html
          position={activeTooltipAnchor}
          center
          distanceFactor={2.35}
          zIndexRange={[10, 0]}
        >
          <div className="pointer-events-none select-none whitespace-nowrap border border-[#202420]/30 bg-[#F5F3ED] px-2.5 py-1 text-[10px] tracking-wide text-[#202420]">
            <span className="font-semibold uppercase">{activeTooltipOrgan.name}</span>
            <span className="mx-1.5 text-[#202420]/30">|</span>
            <span className="font-medium" style={{ color: tooltipImpact.hex }}>
              {tooltipImpact.shortLabel}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}
