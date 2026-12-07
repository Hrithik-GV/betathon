import { useFrame, useThree } from '@react-three/fiber/native';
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

const MIN_DISTANCE = 0.55;
const MAX_DISTANCE = 4.2;
const MIN_POLAR = 0.25;
const MAX_POLAR = Math.PI * 0.65;
const AUTO_ROTATE_SPEED = 0.45;

/**
 * Native spherical camera rig with smooth damped touch orbit,
 * pinch-to-zoom, inertial coasting, preset transitions, and auto-rotate.
 */
export function CameraRig({
  cameraView,
  selectedOrgan,
  organBounds,
  autoRotate,
  resetSignal,
  gestureDeltaRef,
}) {
  const { camera } = useThree();
  const isAnimatingRef = useRef(false);

  const currentTarget = useRef(new THREE.Vector3(0, 0.88, 0));
  const goalTarget = useRef(new THREE.Vector3(0, 0.88, 0));
  const goalPos = useRef(new THREE.Vector3(0, 0.96, 2.55));
  const spherical = useRef(new THREE.Spherical(2.55, Math.PI / 2 - 0.03, 0));
  const offsetVec = useRef(new THREE.Vector3());
  const sphericalSynced = useRef(false);

  // Smoothed rotational / zoom velocity for lag-free touch inertia
  const velocityRef = useRef({ theta: 0, phi: 0, zoom: 0 });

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
    velocityRef.current.theta = 0;
    velocityRef.current.phi = 0;
    velocityRef.current.zoom = 0;
    isAnimatingRef.current = true;
    sphericalSynced.current = false;
  }, [cameraView, selectedOrgan, organBounds, resetSignal]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const gestures = gestureDeltaRef?.current;
    const vel = velocityRef.current;

    const hasInput =
      gestures && (gestures.theta !== 0 || gestures.phi !== 0 || gestures.zoom !== 0);

    if (hasInput) {
      isAnimatingRef.current = false;
      vel.theta += gestures.theta;
      vel.phi += gestures.phi;
      vel.zoom += gestures.zoom;
      gestures.theta = 0;
      gestures.phi = 0;
      gestures.zoom = 0;
    }

    const hasVelocity =
      Math.abs(vel.theta) > 0.0002 ||
      Math.abs(vel.phi) > 0.0002 ||
      Math.abs(vel.zoom) > 0.0002;

    if (hasVelocity) {
      if (!sphericalSynced.current) {
        offsetVec.current.copy(camera.position).sub(currentTarget.current);
        spherical.current.setFromVector3(offsetVec.current);
        sphericalSynced.current = true;
      }

      // Apply smooth fraction of buffered gesture velocity each frame
      const applyFactor = Math.min(1, delta * 22);
      const dTheta = vel.theta * applyFactor;
      const dPhi = vel.phi * applyFactor;
      const dZoom = vel.zoom * applyFactor;

      spherical.current.theta -= dTheta;
      spherical.current.phi = Math.max(
        MIN_POLAR,
        Math.min(MAX_POLAR, spherical.current.phi - dPhi)
      );
      spherical.current.radius = Math.max(
        MIN_DISTANCE,
        Math.min(MAX_DISTANCE, spherical.current.radius * (1 - dZoom))
      );

      vel.theta -= dTheta;
      vel.phi -= dPhi;
      vel.zoom -= dZoom;

      offsetVec.current.setFromSpherical(spherical.current);
      camera.position.copy(currentTarget.current).add(offsetVec.current);
      camera.lookAt(currentTarget.current);
      return;
    }

    if (isAnimatingRef.current) {
      const step = Math.min(1, delta * 5.0);
      camera.position.lerp(goalPos.current, step);
      currentTarget.current.lerp(goalTarget.current, step);
      camera.lookAt(currentTarget.current);

      if (
        camera.position.distanceTo(goalPos.current) < 0.012 &&
        currentTarget.current.distanceTo(goalTarget.current) < 0.012
      ) {
        camera.position.copy(goalPos.current);
        currentTarget.current.copy(goalTarget.current);
        camera.lookAt(currentTarget.current);
        isAnimatingRef.current = false;
        sphericalSynced.current = false;
      }
      return;
    }

    if (autoRotate && cameraView !== 'focused') {
      if (!sphericalSynced.current) {
        offsetVec.current.copy(camera.position).sub(currentTarget.current);
        spherical.current.setFromVector3(offsetVec.current);
        sphericalSynced.current = true;
      }
      spherical.current.theta += AUTO_ROTATE_SPEED * delta;
      offsetVec.current.setFromSpherical(spherical.current);
      camera.position.copy(currentTarget.current).add(offsetVec.current);
      camera.lookAt(currentTarget.current);
    }
  });

  return null;
}
