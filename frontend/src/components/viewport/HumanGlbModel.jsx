import { Html, useGLTF } from '@react-three/drei';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { getStatusMeta } from '../../utilities/formatters';
import {
  inspectSceneHierarchy,
  OUTER_SHELL_MESH_NAMES,
  resolveOrganIdForMesh,
} from '../../utilities/organMeshMapping';

function cloneMaterialPreservingAppearance(material) {
  if (Array.isArray(material)) {
    return material.map((item) => cloneMaterialPreservingAppearance(item));
  }
  const cloned = material.clone();
  cloned.userData = {
    ...cloned.userData,
    originalEmissive: cloned.emissive ? cloned.emissive.clone() : new THREE.Color(0x000000),
    originalEmissiveIntensity:
      typeof cloned.emissiveIntensity === 'number' ? cloned.emissiveIntensity : 0,
  };
  return cloned;
}

function applyHighlightToMaterial(material, emissiveColorHex, intensity) {
  if (Array.isArray(material)) {
    material.forEach((mat) => applyHighlightToMaterial(mat, emissiveColorHex, intensity));
    return;
  }
  if (!material) return;
  if ('emissive' in material && material.emissive) {
    if (intensity > 0) {
      material.emissive.set(emissiveColorHex);
      material.emissiveIntensity = intensity;
    } else {
      const orig = material.userData?.originalEmissive;
      material.emissive.copy(orig || new THREE.Color(0x000000));
      material.emissiveIntensity = material.userData?.originalEmissiveIntensity ?? 0;
    }
  }
}

function findFirstOrganIntersection(intersections) {
  for (const hit of intersections) {
    const organId = hit.object?.userData?.organId;
    if (organId) return organId;
  }
  return null;
}

/**
 * Loads the team-provided GLB asset via useGLTF, scales and grounds it automatically,
 * clones materials per mesh so organ highlighting never leaks to unrelated meshes,
 * preserves original textures and colors, and exposes real bounding-box focus targets.
 */
export function HumanGlbModel({
  modelPath,
  organs,
  selectedOrganId,
  onSelectOrgan,
  onSceneInspected,
}) {
  const gltf = useGLTF(modelPath);
  const [hoveredOrganId, setHoveredOrganId] = useState(null);

  const { normalizedScene, scaleFactor, offset, inspection, organBounds } = useMemo(() => {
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

    // Clone materials per mesh and annotate mapped organ IDs
    clone.traverse((child) => {
      if (!child.isMesh) return;

      if (child.material) {
        child.material = cloneMaterialPreservingAppearance(child.material);
      }

      if (OUTER_SHELL_MESH_NAMES.has(child.name)) {
        // Keep translucent shell visible without blocking internal organ clicks or z-sorting
        if (!Array.isArray(child.material) && child.material) {
          child.material.depthWrite = false;
        }
        child.raycast = () => null;
      }

      const organId = resolveOrganIdForMesh(child.name, { organsCatalog: organs });
      child.userData.organId = organId;
      child.castShadow = !OUTER_SHELL_MESH_NAMES.has(child.name);
      child.receiveShadow = true;
    });

    // Compute world-space bounding boxes after applying normalized transform
    const wrapper = new THREE.Group();
    wrapper.position.set(...computedOffset);
    wrapper.scale.setScalar(scale);
    wrapper.add(clone);
    wrapper.updateMatrixWorld(true);

    const boundsByOrgan = {};
    clone.traverse((child) => {
      if (!child.isMesh) return;
      const organId = child.userData.organId;
      if (!organId) return;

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
    };
  }, [gltf.scene, organs]);

  useEffect(() => {
    if (typeof onSceneInspected === 'function') {
      onSceneInspected({ inspection, organBounds });
    }
  }, [inspection, organBounds, onSceneInspected]);

  // Apply restrained highlight only to hovered / selected organ meshes
  useEffect(() => {
    const organById = Object.fromEntries(organs.map((o) => [o.id, o]));

    normalizedScene.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const organId = child.userData.organId;
      if (!organId) return;

      const isSelected = organId === selectedOrganId;
      const isHovered = organId === hoveredOrganId;
      const organ = organById[organId];
      const statusColor = organ ? getStatusMeta(organ.status).hex : '#48634D';

      if (isSelected) {
        applyHighlightToMaterial(child.material, statusColor, 0.36);
      } else if (isHovered) {
        applyHighlightToMaterial(child.material, '#48634D', 0.22);
      } else {
        applyHighlightToMaterial(child.material, '#000000', 0);
      }
    });
  }, [normalizedScene, organs, selectedOrganId, hoveredOrganId]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const activeTooltipOrganId = hoveredOrganId || selectedOrganId;
  const activeTooltipOrgan = organs.find((o) => o.id === activeTooltipOrganId);
  const activeTooltipAnchor = organBounds[activeTooltipOrganId]?.labelAnchor;
  const tooltipStatus = activeTooltipOrgan ? getStatusMeta(activeTooltipOrgan.status) : null;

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

      {/* Clean Museum Tooltip Label */}
      {activeTooltipOrgan && activeTooltipAnchor && tooltipStatus && (
        <Html
          position={activeTooltipAnchor}
          center
          distanceFactor={2.35}
          zIndexRange={[10, 0]}
        >
          <div className="pointer-events-none select-none whitespace-nowrap border border-[#202420]/30 bg-[#F5F3ED] px-2.5 py-1 text-[10px] tracking-wide text-[#202420]">
            <span className="font-semibold uppercase">{activeTooltipOrgan.shortName}</span>
            <span className="mx-1.5 text-[#202420]/30">|</span>
            <span className="tabular-nums font-medium" style={{ color: tooltipStatus.hex }}>
              {tooltipStatus.shortLabel}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}
