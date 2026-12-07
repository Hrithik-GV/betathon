import { Canvas } from '@react-three/fiber';
import { Crosshair, Eye, Maximize2, RotateCcw } from 'lucide-react';
import { Suspense, useState } from 'react';
import * as THREE from 'three';
import { useLifestyle } from '../../hooks/useLifestyle';
import { useModelAvailability } from '../../hooks/useModelAvailability';
import { getStatusMeta } from '../../utilities/formatters';
import { CameraRig } from './CameraRig';
import { HumanGlbModel } from './HumanGlbModel';
import { HumanPlaceholderModel } from './HumanPlaceholderModel';
import { ModelErrorBoundary } from './ModelErrorBoundary';

function SpecimenPedestal() {
  return (
    <group position={[0, 0, 0]}>
      {/* Calibrated floor ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[0.42, 0.425, 64]} />
        <meshBasicMaterial color="#202420" transparent opacity={0.22} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <ringGeometry args={[0.26, 0.264, 48]} />
        <meshBasicMaterial color="#202420" transparent opacity={0.12} side={THREE.DoubleSide} />
      </mesh>
      {/* Subtle stone plinth shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[0.42, 64]} />
        <meshStandardMaterial color="#DFDDD6" roughness={0.95} metalness={0} />
      </mesh>
    </group>
  );
}

export function HumanViewport() {
  const {
    analysis,
    habits,
    isAnalyzing,
    selectedOrgan,
    selectedOrganId,
    setSelectedOrganId,
    cameraView,
    setCameraView,
  } = useLifestyle();

  const { modelPath, isModelAvailable, isCheckingModel } = useModelAvailability();
  const [resetSignal, setResetSignal] = useState(0);

  const selectedStatus = getStatusMeta(selectedOrgan.status);

  const handleResetView = () => {
    setCameraView('anterior');
    setResetSignal((n) => n + 1);
  };

  return (
    <section
      aria-label="3D Anatomical Specimen Viewport"
      className="bv-specimen-grid relative flex h-[440px] flex-col justify-between border border-[#202420]/15 sm:h-[520px] lg:h-[640px]"
    >
      {/* Top Specimen Header Bar */}
      <div className="pointer-events-none relative z-10 flex items-start justify-between border-b border-[#202420]/10 bg-[#E7E5DF]/80 px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            <span>FIG. 01</span>
            <span className="text-[#202420]/25">/</span>
            <span>SOMATIC SPECIMEN</span>
            {isAnalyzing && (
              <>
                <span className="text-[#202420]/25">/</span>
                <span className="text-[#48634D]">UPDATING…</span>
              </>
            )}
          </div>
          <div className="mt-0.5 flex items-baseline gap-2.5">
            <span className="font-serif text-lg leading-tight text-[#202420]">
              {selectedOrgan.name}
            </span>
            <span
              className="tabular-nums text-xs font-semibold"
              style={{ color: selectedStatus.hex }}
            >
              {selectedOrgan.score}/100
            </span>
          </div>
        </div>

        {/* Camera Controls */}
        <div className="pointer-events-auto flex items-center border border-[#202420]/20 bg-[#F5F3ED] text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setCameraView('anterior')}
            className={`px-2.5 py-1.5 transition-colors ${
              cameraView === 'anterior'
                ? 'bg-[#202420] text-[#F5F3ED]'
                : 'text-[#202420] hover:bg-[#E7E5DF]'
            }`}
          >
            Anterior
          </button>
          <button
            type="button"
            onClick={() => setCameraView('lateral')}
            className={`border-l border-[#202420]/20 px-2.5 py-1.5 transition-colors ${
              cameraView === 'lateral'
                ? 'bg-[#202420] text-[#F5F3ED]'
                : 'text-[#202420] hover:bg-[#E7E5DF]'
            }`}
          >
            Lateral
          </button>
          <button
            type="button"
            onClick={() => setCameraView('focused')}
            className={`flex items-center gap-1 border-l border-[#202420]/20 px-2.5 py-1.5 transition-colors ${
              cameraView === 'focused'
                ? 'bg-[#48634D] text-[#F5F3ED]'
                : 'text-[#202420] hover:bg-[#E7E5DF]'
            }`}
            title="Focus camera on selected organ"
          >
            <Crosshair className="h-3 w-3" />
            <span className="hidden sm:inline">Focus</span>
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="border-l border-[#202420]/20 p-1.5 text-[#595E59] transition-colors hover:bg-[#E7E5DF] hover:text-[#202420]"
            title="Reset camera angle"
            aria-label="Reset camera angle"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive 3D Canvas */}
      <div className="relative flex-1">
        <Canvas
          camera={{ position: [0, 1.05, 2.55], fov: 36, near: 0.1, far: 30 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.85} />
          <directionalLight position={[2.5, 4.2, 3.0]} intensity={1.15} color="#FFFDF7" />
          <directionalLight position={[-2.5, 2.0, -2.0]} intensity={0.45} color="#EAE6DC" />

          <SpecimenPedestal />

          {isModelAvailable ? (
            <ModelErrorBoundary
              key={modelPath}
              fallback={
                <HumanPlaceholderModel
                  organs={analysis.organList}
                  selectedOrganId={selectedOrganId}
                  onSelectOrgan={(id) => setSelectedOrganId(id)}
                  habits={habits}
                />
              }
            >
              <Suspense
                fallback={
                  <HumanPlaceholderModel
                    organs={analysis.organList}
                    selectedOrganId={selectedOrganId}
                    onSelectOrgan={(id) => setSelectedOrganId(id)}
                    habits={habits}
                  />
                }
              >
                <HumanGlbModel
                  modelPath={modelPath}
                  organs={analysis.organList}
                  selectedOrganId={selectedOrganId}
                  onSelectOrgan={(id) => setSelectedOrganId(id)}
                />
              </Suspense>
            </ModelErrorBoundary>
          ) : (
            <HumanPlaceholderModel
              organs={analysis.organList}
              selectedOrganId={selectedOrganId}
              onSelectOrgan={(id) => setSelectedOrganId(id)}
              habits={habits}
            />
          )}

          <CameraRig
            cameraView={cameraView}
            selectedOrgan={selectedOrgan}
            resetSignal={resetSignal}
          />
        </Canvas>

        {/* Subtle Corner Reticles */}
        <div className="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l border-t border-[#202420]/25" />
        <div className="pointer-events-none absolute right-3 top-3 h-3 w-3 border-r border-t border-[#202420]/25" />
        <div className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l border-[#202420]/25" />
        <div className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b border-r border-[#202420]/25" />
      </div>

      {/* Bottom Specimen Caption & Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#202420]/10 bg-[#E7E5DF]/80 px-4 py-2 text-[11px] text-[#595E59]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <Eye className="h-3 w-3" />
            Drag to orbit · Scroll to zoom · Click organ node
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
          <Maximize2 className="h-2.5 w-2.5 text-[#595E59]" />
          <span>
            {isCheckingModel
              ? 'CHECKING /models/human.glb'
              : isModelAvailable
                ? 'LOADED: /models/human.glb'
                : 'PLACEHOLDER GEOMETRY · AWAITING /models/human.glb'}
          </span>
        </div>
      </div>
    </section>
  );
}
