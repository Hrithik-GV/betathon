import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { getStatusMeta } from '../../utilities/formatters';

function OrganNode({ organ, isSelected, onSelect, habits }) {
  const groupRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const statusMeta = getStatusMeta(organ.status);

  const color = useMemo(() => new THREE.Color(statusMeta.hex), [statusMeta.hex]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();

    if (organ.id === 'heart') {
      const beatRate = 1.15 + habits.stressLevel * 0.08;
      const pulse = 1 + Math.pow(Math.max(0, Math.sin(t * beatRate * Math.PI)), 6) * 0.09;
      groupRef.current.scale.setScalar(pulse);
    } else if (organ.id === 'lungs') {
      const breath = 1 + Math.sin(t * 1.45) * 0.035;
      groupRef.current.scale.set(breath, 1 + (breath - 1) * 0.5, breath);
    } else {
      const subtle = isSelected ? 1.07 + Math.sin(t * 2.2) * 0.02 : hovered ? 1.06 : 1;
      groupRef.current.scale.setScalar(subtle);
    }
  });

  const renderOrganGeometry = () => {
    switch (organ.id) {
      case 'brain':
        return (
          <group>
            <mesh position={[-0.028, 0, 0]} scale={[0.85, 0.92, 1.15]}>
              <sphereGeometry args={[0.056, 20, 16]} />
              <meshStandardMaterial
                color={color}
                roughness={0.55}
                metalness={0.05}
                transparent
                opacity={isSelected || hovered ? 0.94 : 0.78}
              />
            </mesh>
            <mesh position={[0.028, 0, 0]} scale={[0.85, 0.92, 1.15]}>
              <sphereGeometry args={[0.056, 20, 16]} />
              <meshStandardMaterial
                color={color}
                roughness={0.55}
                metalness={0.05}
                transparent
                opacity={isSelected || hovered ? 0.94 : 0.78}
              />
            </mesh>
          </group>
        );
      case 'heart':
        return (
          <mesh rotation={[0.15, 0, -0.35]} scale={[0.92, 1.15, 0.88]}>
            <sphereGeometry args={[0.052, 20, 16]} />
            <meshStandardMaterial
              color={color}
              roughness={0.45}
              metalness={0.08}
              transparent
              opacity={isSelected || hovered ? 0.96 : 0.85}
            />
          </mesh>
        );
      case 'lungs':
        return (
          <group>
            <mesh position={[-0.082, 0, 0]} rotation={[0.08, 0, 0.14]} scale={[0.72, 1.35, 0.82]}>
              <capsuleGeometry args={[0.048, 0.085, 8, 16]} />
              <meshStandardMaterial
                color={color}
                roughness={0.62}
                metalness={0.02}
                transparent
                opacity={isSelected || hovered ? 0.9 : 0.68}
              />
            </mesh>
            <mesh position={[0.082, 0, 0]} rotation={[0.08, 0, -0.14]} scale={[0.72, 1.35, 0.82]}>
              <capsuleGeometry args={[0.048, 0.085, 8, 16]} />
              <meshStandardMaterial
                color={color}
                roughness={0.62}
                metalness={0.02}
                transparent
                opacity={isSelected || hovered ? 0.9 : 0.68}
              />
            </mesh>
          </group>
        );
      case 'liver':
        return (
          <mesh rotation={[0.05, 0.2, 0.25]} scale={[1.35, 0.78, 0.85]}>
            <sphereGeometry args={[0.054, 18, 14]} />
            <meshStandardMaterial
              color={color}
              roughness={0.52}
              metalness={0.04}
              transparent
              opacity={isSelected || hovered ? 0.94 : 0.8}
            />
          </mesh>
        );
      case 'kidneys':
        return (
          <group>
            <mesh position={[-0.068, 0, 0]} rotation={[0, 0, 0.2]} scale={[0.75, 1.15, 0.65]}>
              <capsuleGeometry args={[0.025, 0.036, 6, 12]} />
              <meshStandardMaterial
                color={color}
                roughness={0.5}
                metalness={0.05}
                transparent
                opacity={isSelected || hovered ? 0.95 : 0.82}
              />
            </mesh>
            <mesh position={[0.068, -0.012, 0]} rotation={[0, 0, -0.2]} scale={[0.75, 1.15, 0.65]}>
              <capsuleGeometry args={[0.025, 0.036, 6, 12]} />
              <meshStandardMaterial
                color={color}
                roughness={0.5}
                metalness={0.05}
                transparent
                opacity={isSelected || hovered ? 0.95 : 0.82}
              />
            </mesh>
          </group>
        );
      case 'gut':
      default:
        return (
          <group>
            <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 0.95, 0.85]}>
              <torusGeometry args={[0.058, 0.022, 12, 24]} />
              <meshStandardMaterial
                color={color}
                roughness={0.58}
                metalness={0.03}
                transparent
                opacity={isSelected || hovered ? 0.94 : 0.78}
              />
            </mesh>
            <mesh position={[0, -0.022, 0.01]} scale={[1.05, 0.75, 0.75]}>
              <sphereGeometry args={[0.042, 16, 12]} />
              <meshStandardMaterial
                color={color}
                roughness={0.58}
                metalness={0.03}
                transparent
                opacity={isSelected || hovered ? 0.94 : 0.78}
              />
            </mesh>
          </group>
        );
    }
  };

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

      {isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[organ.radius + 0.025, organ.radius + 0.031, 32]} />
          <meshBasicMaterial color="#202420" side={THREE.DoubleSide} transparent opacity={0.55} />
        </mesh>
      )}

      {(isSelected || hovered) && (
        <Html
          position={[organ.id === 'liver' ? -0.17 : 0.17, 0.04, 0.04]}
          center
          distanceFactor={2.4}
          zIndexRange={[10, 0]}
        >
          <div className="pointer-events-none select-none whitespace-nowrap border border-[#202420]/30 bg-[#F5F3ED] px-2 py-1 text-[10px] tracking-wide text-[#202420]">
            <span className="font-semibold uppercase">{organ.shortName}</span>
            <span className="mx-1.5 text-[#202420]/35">|</span>
            <span className="tabular-nums font-medium" style={{ color: statusMeta.hex }}>
              {organ.score}/100
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Minimal architectural human placeholder figure until Member 3 supplies public/models/human.glb.
 * Designed as a museum-grade anatomical silhouette with interactive internal organ nodes.
 */
export function HumanPlaceholderModel({ organs, selectedOrganId, onSelectOrgan, habits }) {
  const figureMatProps = {
    color: '#D7D3C9',
    roughness: 0.78,
    metalness: 0.04,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  };

  const wireMatProps = {
    color: '#202420',
    wireframe: true,
    transparent: true,
    opacity: 0.1,
  };

  return (
    <group position={[0, 0, 0]}>
      {/* Cranial volume */}
      <group position={[0, 1.56, 0]}>
        <mesh scale={[0.88, 1.06, 0.96]}>
          <sphereGeometry args={[0.115, 22, 18]} />
          <meshStandardMaterial {...figureMatProps} />
        </mesh>
        <mesh scale={[0.89, 1.07, 0.97]}>
          <sphereGeometry args={[0.115, 12, 10]} />
          <meshBasicMaterial {...wireMatProps} />
        </mesh>
      </group>

      {/* Neck */}
      <mesh position={[0, 1.39, -0.005]}>
        <cylinderGeometry args={[0.046, 0.056, 0.12, 16]} />
        <meshStandardMaterial {...figureMatProps} />
      </mesh>

      {/* Thoracic cage */}
      <group position={[0, 1.15, 0]}>
        <mesh scale={[1.18, 1.0, 0.76]}>
          <cylinderGeometry args={[0.165, 0.135, 0.36, 24]} />
          <meshStandardMaterial {...figureMatProps} />
        </mesh>
        <mesh scale={[1.19, 1.01, 0.77]}>
          <cylinderGeometry args={[0.165, 0.135, 0.36, 14, 4]} />
          <meshBasicMaterial {...wireMatProps} />
        </mesh>
      </group>

      {/* Abdomen & Pelvis */}
      <mesh position={[0, 0.87, 0]} scale={[1.08, 1.0, 0.72]}>
        <cylinderGeometry args={[0.132, 0.148, 0.24, 22]} />
        <meshStandardMaterial {...figureMatProps} />
      </mesh>

      {/* Spine axis line */}
      <mesh position={[0, 1.09, -0.07]}>
        <cylinderGeometry args={[0.012, 0.015, 0.62, 10]} />
        <meshStandardMaterial color="#202420" transparent opacity={0.16} roughness={0.9} />
      </mesh>

      {/* Shoulders & Arms */}
      {[-1, 1].map((side) => (
        <group key={`arm-${side}`}>
          {/* Upper arm */}
          <mesh
            position={[side * 0.235, 1.16, 0]}
            rotation={[0, 0, side * -0.14]}
          >
            <capsuleGeometry args={[0.044, 0.23, 8, 14]} />
            <meshStandardMaterial {...figureMatProps} />
          </mesh>
          {/* Forearm */}
          <mesh
            position={[side * 0.268, 0.89, 0.025]}
            rotation={[0.08, 0, side * -0.08]}
          >
            <capsuleGeometry args={[0.035, 0.22, 8, 14]} />
            <meshStandardMaterial {...figureMatProps} />
          </mesh>
        </group>
      ))}

      {/* Lower Limbs */}
      {[-1, 1].map((side) => (
        <group key={`leg-${side}`}>
          {/* Thigh */}
          <mesh position={[side * 0.088, 0.54, 0]} rotation={[0, 0, side * 0.03]}>
            <capsuleGeometry args={[0.064, 0.34, 8, 16]} />
            <meshStandardMaterial {...figureMatProps} />
          </mesh>
          {/* Shin */}
          <mesh position={[side * 0.082, 0.19, 0]}>
            <capsuleGeometry args={[0.045, 0.32, 8, 16]} />
            <meshStandardMaterial {...figureMatProps} />
          </mesh>
        </group>
      ))}

      {/* Interactive Anatomical Organ Nodes */}
      {organs.map((organ) => (
        <OrganNode
          key={organ.id}
          organ={organ}
          isSelected={organ.id === selectedOrganId}
          onSelect={onSelectOrgan}
          habits={habits}
        />
      ))}
    </group>
  );
}
