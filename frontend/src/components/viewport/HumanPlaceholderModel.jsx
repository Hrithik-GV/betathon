import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { getImpactMeta } from '../../utilities/formatters';

function OrganNode({ organ, isSelected, hasAnySelection, visualizationMode, onSelect, habits }) {
  const groupRef = useRef(null);
  const matRefs = useRef([]);
  const [hovered, setHovered] = useState(false);

  const impactHex = getImpactMeta(organ.status).hex;
  const targetColor = useMemo(() => {
    const base = new THREE.Color(visualizationMode === 'anatomical' ? '#C7B6A8' : impactHex);
    if (hasAnySelection && !isSelected && !hovered) {
      base.multiplyScalar(0.6);
    }
    return base;
  }, [visualizationMode, impactHex, hasAnySelection, isSelected, hovered]);

  const targetEmissive = useMemo(
    () => new THREE.Color(isSelected || hovered ? '#FFFDF8' : '#000000'),
    [isSelected, hovered]
  );

  useFrame(({ clock }, delta) => {
    if (groupRef.current) {
      const t = clock.getElapsedTime();
      if (organ.id === 'heart') {
        const stressFreq =
          habits.stress_level === 'high' ? 1.85 : habits.stress_level === 'moderate' ? 1.45 : 1.15;
        const pulse = 1 + Math.pow(Math.max(0, Math.sin(t * stressFreq * Math.PI)), 6) * 0.07;
        groupRef.current.scale.setScalar(pulse);
      } else if (organ.id === 'lungs') {
        const breath = 1 + Math.sin(t * 1.45) * 0.03;
        groupRef.current.scale.set(breath, 1 + (breath - 1) * 0.5, breath);
      }
    }

    const step = Math.min(1, delta * 5.5);
    matRefs.current.forEach((mat) => {
      if (!mat) return;
      mat.color.lerp(targetColor, step);
      mat.emissive.lerp(targetEmissive, step);
      mat.emissiveIntensity = THREE.MathUtils.lerp(
        mat.emissiveIntensity,
        isSelected ? 0.28 : hovered ? 0.18 : 0,
        step
      );
    });
  });

  const registerMat = (idx) => (el) => {
    matRefs.current[idx] = el;
  };

  const renderOrganGeometry = () => {
    switch (organ.id) {
      case 'brain':
        return (
          <group>
            <mesh position={[-0.028, 0, 0]} scale={[0.85, 0.92, 1.15]}>
              <sphereGeometry args={[0.056, 20, 16]} />
              <meshStandardMaterial ref={registerMat(0)} color={impactHex} roughness={0.55} />
            </mesh>
            <mesh position={[0.028, 0, 0]} scale={[0.85, 0.92, 1.15]}>
              <sphereGeometry args={[0.056, 20, 16]} />
              <meshStandardMaterial ref={registerMat(1)} color={impactHex} roughness={0.55} />
            </mesh>
          </group>
        );
      case 'heart':
        return (
          <mesh rotation={[0.15, 0, -0.35]} scale={[0.92, 1.15, 0.88]}>
            <sphereGeometry args={[0.052, 20, 16]} />
            <meshStandardMaterial ref={registerMat(0)} color={impactHex} roughness={0.48} />
          </mesh>
        );
      case 'lungs':
        return (
          <group>
            <mesh position={[-0.082, 0, 0]} rotation={[0.08, 0, 0.14]} scale={[0.72, 1.35, 0.82]}>
              <capsuleGeometry args={[0.048, 0.085, 8, 16]} />
              <meshStandardMaterial ref={registerMat(0)} color={impactHex} roughness={0.62} />
            </mesh>
            <mesh position={[0.082, 0, 0]} rotation={[0.08, 0, -0.14]} scale={[0.72, 1.35, 0.82]}>
              <capsuleGeometry args={[0.048, 0.085, 8, 16]} />
              <meshStandardMaterial ref={registerMat(1)} color={impactHex} roughness={0.62} />
            </mesh>
          </group>
        );
      case 'liver':
        return (
          <mesh rotation={[0.05, 0.2, 0.25]} scale={[1.35, 0.78, 0.85]}>
            <sphereGeometry args={[0.054, 18, 14]} />
            <meshStandardMaterial ref={registerMat(0)} color={impactHex} roughness={0.52} />
          </mesh>
        );
      case 'kidneys':
        return (
          <group>
            <mesh position={[-0.068, 0, 0]} rotation={[0, 0, 0.2]} scale={[0.75, 1.15, 0.65]}>
              <capsuleGeometry args={[0.025, 0.036, 6, 12]} />
              <meshStandardMaterial ref={registerMat(0)} color={impactHex} roughness={0.5} />
            </mesh>
            <mesh position={[0.068, -0.012, 0]} rotation={[0, 0, -0.2]} scale={[0.75, 1.15, 0.65]}>
              <capsuleGeometry args={[0.025, 0.036, 6, 12]} />
              <meshStandardMaterial ref={registerMat(1)} color={impactHex} roughness={0.5} />
            </mesh>
          </group>
        );
      case 'stomach':
      default:
        return (
          <group>
            <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 0.95, 0.85]}>
              <torusGeometry args={[0.058, 0.022, 12, 24]} />
              <meshStandardMaterial ref={registerMat(0)} color={impactHex} roughness={0.58} />
            </mesh>
            <mesh position={[0, -0.022, 0.01]} scale={[1.05, 0.75, 0.75]}>
              <sphereGeometry args={[0.042, 16, 12]} />
              <meshStandardMaterial ref={registerMat(1)} color={impactHex} roughness={0.58} />
            </mesh>
          </group>
        );
    }
  };

  const impactMeta = getImpactMeta(organ.status);

  return (
    <group
      position={organ.anchor}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(organ.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <group ref={groupRef}>{renderOrganGeometry()}</group>

      {(isSelected || hovered) && (
        <Html
          position={[organ.id === 'liver' ? -0.17 : 0.17, 0.04, 0.04]}
          center
          distanceFactor={2.4}
          zIndexRange={[10, 0]}
        >
          <div className="pointer-events-none select-none whitespace-nowrap border border-[#202420]/30 bg-[#F5F3ED] px-2.5 py-1 text-[10px] tracking-wide text-[#202420]">
            <span className="font-semibold uppercase">{organ.name}</span>
            <span className="mx-1.5 text-[#202420]/30">|</span>
            <span className="font-medium" style={{ color: impactMeta.hex }}>
              {impactMeta.shortLabel}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Fallback placeholder silhouette used only when no GLB file is available.
 */
export function HumanPlaceholderModel({
  organs,
  selectedOrganId,
  visualizationMode = 'impact',
  onSelectOrgan,
  habits,
}) {
  const figureMatProps = {
    color: '#D7D3C9',
    roughness: 0.78,
    metalness: 0.04,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  };

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 1.56, 0]} scale={[0.88, 1.06, 0.96]}>
        <sphereGeometry args={[0.115, 22, 18]} />
        <meshStandardMaterial {...figureMatProps} />
      </mesh>
      <mesh position={[0, 1.39, -0.005]}>
        <cylinderGeometry args={[0.046, 0.056, 0.12, 16]} />
        <meshStandardMaterial {...figureMatProps} />
      </mesh>
      <mesh position={[0, 1.15, 0]} scale={[1.18, 1.0, 0.76]}>
        <cylinderGeometry args={[0.165, 0.135, 0.36, 24]} />
        <meshStandardMaterial {...figureMatProps} />
      </mesh>
      <mesh position={[0, 0.87, 0]} scale={[1.08, 1.0, 0.72]}>
        <cylinderGeometry args={[0.132, 0.148, 0.24, 22]} />
        <meshStandardMaterial {...figureMatProps} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={`arm-${side}`}>
          <mesh position={[side * 0.235, 1.16, 0]} rotation={[0, 0, side * -0.14]}>
            <capsuleGeometry args={[0.044, 0.23, 8, 14]} />
            <meshStandardMaterial {...figureMatProps} />
          </mesh>
          <mesh position={[side * 0.268, 0.89, 0.025]} rotation={[0.08, 0, side * -0.08]}>
            <capsuleGeometry args={[0.035, 0.22, 8, 14]} />
            <meshStandardMaterial {...figureMatProps} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={`leg-${side}`}>
          <mesh position={[side * 0.088, 0.54, 0]} rotation={[0, 0, side * 0.03]}>
            <capsuleGeometry args={[0.064, 0.34, 8, 16]} />
            <meshStandardMaterial {...figureMatProps} />
          </mesh>
          <mesh position={[side * 0.082, 0.19, 0]}>
            <capsuleGeometry args={[0.045, 0.32, 8, 16]} />
            <meshStandardMaterial {...figureMatProps} />
          </mesh>
        </group>
      ))}

      {organs.map((organ) => (
        <OrganNode
          key={organ.id}
          organ={organ}
          isSelected={organ.id === selectedOrganId}
          hasAnySelection={Boolean(selectedOrganId)}
          visualizationMode={visualizationMode}
          onSelect={onSelectOrgan}
          habits={habits}
        />
      ))}
    </group>
  );
}
