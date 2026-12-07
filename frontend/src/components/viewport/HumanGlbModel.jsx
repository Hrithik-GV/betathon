import { useGLTF } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getStatusMeta } from '../../utilities/formatters';

function matchOrganFromName(name, organs) {
  if (!name) return null;
  const lower = name.toLowerCase();
  return (
    organs.find((organ) =>
      organ.meshKeywords.some((keyword) => lower.includes(keyword))
    ) || null
  );
}

/**
 * Automatically loads public/models/human.glb once provided by Member 3,
 * normalizes its height/grounding, maps named organ meshes, and applies subtle status tinting.
 */
export function HumanGlbModel({ modelPath, organs, selectedOrganId, onSelectOrgan }) {
  const gltf = useGLTF(modelPath);

  const { normalizedScene, scaleFactor, offset } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const targetHeight = 1.72;
    const scale = size.y > 0 ? targetHeight / size.y : 1;

    clone.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material = child.material.clone();
        child.userData.originalColor = child.material.color
          ? child.material.color.clone()
          : new THREE.Color('#D7D3C9');
      }
    });

    return {
      normalizedScene: clone,
      scaleFactor: scale,
      offset: [-center.x * scale, -box.min.y * scale, -center.z * scale],
    };
  }, [gltf.scene]);

  useEffect(() => {
    normalizedScene.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const matchedOrgan = matchOrganFromName(child.name, organs);
      if (matchedOrgan && child.material.color) {
        const statusColor = new THREE.Color(getStatusMeta(matchedOrgan.status).hex);
        const baseColor = child.userData.originalColor || new THREE.Color('#D7D3C9');
        const blend = matchedOrgan.id === selectedOrganId ? 0.65 : 0.35;
        child.material.color.copy(baseColor).lerp(statusColor, blend);
      }
    });
  }, [normalizedScene, organs, selectedOrganId]);

  return (
    <group
      position={offset}
      scale={[scaleFactor, scaleFactor, scaleFactor]}
      onClick={(e) => {
        e.stopPropagation();
        const matched = matchOrganFromName(e.object?.name, organs);
        if (matched) {
          onSelectOrgan(matched.id);
        }
      }}
    >
      <primitive object={normalizedScene} />
    </group>
  );
}
