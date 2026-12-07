import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const VIEW_PRESETS = {
  anterior: {
    position: new THREE.Vector3(0, 1.05, 2.55),
    target: new THREE.Vector3(0, 0.96, 0),
  },
  lateral: {
    position: new THREE.Vector3(2.35, 1.06, 0.85),
    target: new THREE.Vector3(0, 0.96, 0),
  },
};

export function CameraRig({ cameraView, selectedOrgan, resetSignal }) {
  const controlsRef = useRef(null);
  const { camera } = useThree();
  const isAnimating = useRef(false);
  const goalPos = useRef(new THREE.Vector3(0, 1.05, 2.55));
  const goalTarget = useRef(new THREE.Vector3(0, 0.96, 0));

  useEffect(() => {
    if (cameraView === 'focused' && selectedOrgan) {
      goalTarget.current.set(...selectedOrgan.focusTarget);
      goalPos.current.set(...selectedOrgan.cameraOffset);
    } else {
      const preset = VIEW_PRESETS[cameraView] || VIEW_PRESETS.anterior;
      goalTarget.current.copy(preset.target);
      goalPos.current.copy(preset.position);
    }
    isAnimating.current = true;
  }, [cameraView, selectedOrgan, resetSignal]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isAnimating.current) {
      const step = Math.min(1, delta * 4.5);
      camera.position.lerp(goalPos.current, step);
      controls.target.lerp(goalTarget.current, step);
      controls.update();

      if (
        camera.position.distanceTo(goalPos.current) < 0.015 &&
        controls.target.distanceTo(goalTarget.current) < 0.015
      ) {
        isAnimating.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={0.95}
      maxDistance={4.0}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI * 0.62}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
}
