import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const VIEW_PRESETS = {
  anterior: {
    position: new THREE.Vector3(0, 0.96, 2.55),
    target: new THREE.Vector3(0, 0.88, 0),
  },
  lateral: {
    position: new THREE.Vector3(2.35, 0.98, 0.72),
    target: new THREE.Vector3(0, 0.88, 0),
  },
};

export function CameraRig({
  cameraView,
  selectedOrgan,
  organBounds,
  autoRotate,
  resetSignal,
}) {
  const controlsRef = useRef(null);
  const { camera } = useThree();
  const isAnimating = useRef(false);
  const goalPos = useRef(new THREE.Vector3(0, 0.96, 2.55));
  const goalTarget = useRef(new THREE.Vector3(0, 0.88, 0));

  useEffect(() => {
    if (cameraView === 'focused' && selectedOrgan) {
      const realBounds = organBounds?.[selectedOrgan.id];
      if (realBounds) {
        goalTarget.current.set(...realBounds.target);
        goalPos.current.set(...realBounds.cameraPosition);
      } else {
        goalTarget.current.set(...selectedOrgan.focusTarget);
        goalPos.current.set(...selectedOrgan.cameraOffset);
      }
    } else {
      const preset = VIEW_PRESETS[cameraView] || VIEW_PRESETS.anterior;
      goalTarget.current.copy(preset.target);
      goalPos.current.copy(preset.position);
    }
    isAnimating.current = true;
  }, [cameraView, selectedOrgan, organBounds, resetSignal]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isAnimating.current) {
      const step = Math.min(1, delta * 4.5);
      camera.position.lerp(goalPos.current, step);
      controls.target.lerp(goalTarget.current, step);
      controls.update();

      if (
        camera.position.distanceTo(goalPos.current) < 0.012 &&
        controls.target.distanceTo(goalTarget.current) < 0.012
      ) {
        isAnimating.current = false;
      }
    } else if (autoRotate) {
      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      autoRotate={autoRotate && cameraView !== 'focused'}
      autoRotateSpeed={0.65}
      minDistance={0.55}
      maxDistance={4.2}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI * 0.65}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
}
