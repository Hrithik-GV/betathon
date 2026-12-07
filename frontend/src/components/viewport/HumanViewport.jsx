import { useProgress } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Crosshair, Maximize2, Pause, Play, RotateCcw } from 'lucide-react';
import { Suspense, useCallback, useMemo, useState } from 'react';
import { useLifestyle } from '../../hooks/useLifestyle';
import { useModelAvailability } from '../../hooks/useModelAvailability';
import { getImpactMeta, IMPACT_CATEGORIES_LIST } from '../../utilities/formatters';
import { ORGANS_CATALOG } from '../../utilities/organModel';
import { CameraRig } from './CameraRig';
import { HumanGlbModel } from './HumanGlbModel';
import { HumanPlaceholderModel } from './HumanPlaceholderModel';
import { ModelErrorBoundary } from './ModelErrorBoundary';

function MuseumPedestal() {
  return (
    <group position={[0, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <circleGeometry args={[0.52, 48]} />
        <meshStandardMaterial color="#DFDDD6" roughness={0.96} metalness={0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow>
        <planeGeometry args={[4, 4]} />
        <shadowMaterial transparent opacity={0.14} />
      </mesh>
    </group>
  );
}

function ModelLoadingOverlay({ modelFilename }) {
  const { active, progress } = useProgress();
  if (!active) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#E7E5DF]/75"
    >
      <div className="border border-[#202420]/25 bg-[#F5F3ED] px-4 py-3 text-center">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#595E59]">
          Loading {modelFilename || '3D Specimen'}
        </div>
        <div className="mt-1 tabular-nums text-sm font-semibold text-[#202420]">
          {Math.round(progress)}%
        </div>
      </div>
    </div>
  );
}

export function HumanViewport({
  overrideAnalysis,
  overrideHabits,
  overrideIsAnalyzing,
  titleLabel = 'Human Anatomical Twin',
  figCode = 'FIG. 01',
  compact = false,
  syncedOrganId,
  onSelectOrganExternal,
} = {}) {
  const ctx = useLifestyle();
  const isStandalone = overrideAnalysis !== undefined;

  const analysis = isStandalone ? overrideAnalysis : ctx.analysis;
  const habits = overrideHabits !== undefined ? overrideHabits : ctx.habits;
  const isAnalyzing = overrideIsAnalyzing !== undefined ? overrideIsAnalyzing : ctx.isAnalyzing;

  const [localOrganId, setLocalOrganId] = useState(null);
  const [localCameraView, setLocalCameraView] = useState('anterior');
  const [localVizMode, setLocalVizMode] = useState('impact');

  const selectedOrganId =
    syncedOrganId !== undefined
      ? syncedOrganId
      : isStandalone
        ? localOrganId
        : ctx.selectedOrganId;
  const cameraView = isStandalone ? localCameraView : ctx.cameraView;
  const setCameraView = isStandalone ? setLocalCameraView : ctx.setCameraView;
  const visualizationMode = isStandalone ? localVizMode : ctx.visualizationMode;
  const setVisualizationMode = isStandalone ? setLocalVizMode : ctx.setVisualizationMode;

  const setSelectedOrganId = useCallback(
    (organId, focusCamera = false) => {
      if (onSelectOrganExternal) {
        onSelectOrganExternal(organId);
      }
      if (isStandalone) {
        setLocalOrganId(organId);
        if (focusCamera && organId) setLocalCameraView('focused');
      } else {
        ctx.setSelectedOrganId(organId, focusCamera);
      }
    },
    [ctx, isStandalone, onSelectOrganExternal]
  );

  const clearSelectedOrgan = useCallback(() => {
    if (onSelectOrganExternal) {
      onSelectOrganExternal(null);
    }
    if (isStandalone) {
      setLocalOrganId(null);
      setLocalCameraView('anterior');
    } else {
      ctx.clearSelectedOrgan();
    }
  }, [ctx, isStandalone, onSelectOrganExternal]);

  const selectedOrgan = useMemo(() => {
    if (!selectedOrganId || !analysis?.organs) return null;
    return analysis.organs[selectedOrganId] || null;
  }, [analysis, selectedOrganId]);

  const { modelPath, modelFilename, isModelAvailable, isCheckingModel } =
    useModelAvailability();

  const [resetSignal, setResetSignal] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [renderError, setRenderError] = useState(null);
  const [sceneMeta, setSceneMeta] = useState({
    inspection: null,
    organBounds: null,
  });

  const organList = useMemo(
    () =>
      analysis?.organList ||
      ORGANS_CATALOG.map((item) => ({
        ...item,
        status: 'normal',
        impact_score: 0,
        animation: 'idle',
      })),
    [analysis]
  );

  const activeImpact = selectedOrgan
    ? getImpactMeta(selectedOrgan.status)
    : analysis
      ? getImpactMeta(analysis.overallCategory)
      : getImpactMeta('normal');

  const handleSceneInspected = useCallback(({ inspection, organBounds }) => {
    setSceneMeta({ inspection, organBounds });
  }, []);

  const handleReturnOverview = () => {
    clearSelectedOrgan();
    setResetSignal((n) => n + 1);
  };

  const handleSelectOrganAndFocus = (organId) => {
    setSelectedOrganId(organId, true);
  };

  const hasIndependentOrgans = sceneMeta.inspection
    ? sceneMeta.inspection.hasInteractiveOrgans
    : true;

  return (
    <section
      aria-label={`${titleLabel} 3D Anatomical Specimen Viewport`}
      className={`relative flex flex-col justify-between border border-[#202420]/15 bg-[#E7E5DF] ${
        compact
          ? 'h-[430px] sm:h-[470px] lg:h-[520px]'
          : 'h-[500px] sm:h-[580px] lg:h-[690px]'
      }`}
    >
      {/* Top Exhibit Header & Controls */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-3 border-b border-[#202420]/12 bg-[#F5F3ED]/95 px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            <span>{figCode}</span>
            <span className="text-[#202420]/25">/</span>
            <span>{selectedOrgan ? selectedOrgan.system : 'WHOLE-BODY OVERVIEW'}</span>
            {isAnalyzing && (
              <>
                <span className="text-[#202420]/25">/</span>
                <span className="text-[#48634D]">ANALYZING…</span>
              </>
            )}
          </div>
          <div className="mt-0.5 flex items-baseline gap-2.5">
            <span className="font-serif text-lg leading-tight text-[#202420]">
              {selectedOrgan ? selectedOrgan.fullName : titleLabel}
            </span>
            <span className="text-xs font-medium" style={{ color: activeImpact.hex }}>
              {activeImpact.shortLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="3D visualization appearance mode"
            className="flex items-center border border-[#202420]/20 bg-[#F5F3ED] text-[11px] font-medium"
          >
            <button
              type="button"
              aria-pressed={visualizationMode === 'impact'}
              onClick={() => setVisualizationMode('impact')}
              className={`px-2.5 py-1.5 transition-colors ${
                visualizationMode === 'impact'
                  ? 'bg-[#48634D] text-[#F5F3ED]'
                  : 'text-[#202420] hover:bg-[#E7E5DF]'
              }`}
            >
              Lifestyle Impact
            </button>
            <button
              type="button"
              aria-pressed={visualizationMode === 'anatomical'}
              onClick={() => setVisualizationMode('anatomical')}
              className={`border-l border-[#202420]/20 px-2.5 py-1.5 transition-colors ${
                visualizationMode === 'anatomical'
                  ? 'bg-[#202420] text-[#F5F3ED]'
                  : 'text-[#202420] hover:bg-[#E7E5DF]'
              }`}
            >
              Original Anatomy
            </button>
          </div>

          <div className="flex items-center border border-[#202420]/20 bg-[#F5F3ED] text-[11px] font-medium">
            <button
              type="button"
              onClick={handleReturnOverview}
              className={`px-2.5 py-1.5 transition-colors ${
                cameraView === 'anterior' && !selectedOrganId
                  ? 'bg-[#202420] text-[#F5F3ED]'
                  : 'text-[#202420] hover:bg-[#E7E5DF]'
              }`}
            >
              Full Body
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
            {selectedOrgan && (
              <button
                type="button"
                onClick={() => setCameraView('focused')}
                className={`flex items-center gap-1 border-l border-[#202420]/20 px-2.5 py-1.5 transition-colors ${
                  cameraView === 'focused'
                    ? 'bg-[#202420] text-[#F5F3ED]'
                    : 'text-[#202420] hover:bg-[#E7E5DF]'
                }`}
                title="Focus camera on selected organ"
              >
                <Crosshair className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Focus</span>
              </button>
            )}
            <button
              type="button"
              aria-pressed={autoRotate}
              onClick={() => setAutoRotate((prev) => !prev)}
              className={`flex items-center gap-1 border-l border-[#202420]/20 px-2.5 py-1.5 transition-colors ${
                autoRotate
                  ? 'bg-[#202420] text-[#F5F3ED]'
                  : 'text-[#202420] hover:bg-[#E7E5DF]'
              }`}
              title="Toggle automatic rotation"
            >
              {autoRotate ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
              <span className="hidden md:inline">Rotate</span>
            </button>
            <button
              type="button"
              onClick={handleReturnOverview}
              className="border-l border-[#202420]/20 p-1.5 text-[#595E59] transition-colors hover:bg-[#E7E5DF] hover:text-[#202420]"
              title="Reset camera to full-body overview"
              aria-label="Reset camera to full-body overview"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive 3D Canvas */}
      <div className="relative flex-1 bg-[#E7E5DF]">
        <ModelLoadingOverlay modelFilename={modelFilename} />

        {(renderError || (isModelAvailable && !hasIndependentOrgans)) && (
          <div
            role="status"
            className="absolute left-4 top-3 z-10 border border-[#B84F38]/40 bg-[#F5F3ED] px-3 py-1.5 text-[11px] text-[#B84F38]"
          >
            {renderError
              ? `Model render issue (${renderError}) — showing fallback geometry.`
              : 'Loaded GLB has no independent mapped organ meshes; displaying whole specimen.'}
          </div>
        )}

        <Canvas
          shadows
          camera={{ position: [0, 0.96, 2.55], fov: 38, near: 0.1, far: 25 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
        >
          <ambientLight intensity={0.78} color="#FAF8F2" />
          <hemisphereLight args={['#FFFDF8', '#D8D4CA', 0.45]} />
          <directionalLight
            position={[2.4, 4.2, 2.8]}
            intensity={1.05}
            color="#FFFDF7"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-2.2, 1.8, -2.0]} intensity={0.4} color="#ECE8DE" />

          <MuseumPedestal />

          {isModelAvailable && modelPath ? (
            <ModelErrorBoundary
              key={modelPath}
              onError={(msg) => setRenderError(msg)}
              fallback={
                <HumanPlaceholderModel
                  organs={organList}
                  selectedOrganId={selectedOrganId}
                  visualizationMode={visualizationMode}
                  onSelectOrgan={handleSelectOrganAndFocus}
                  habits={habits}
                />
              }
            >
              <Suspense fallback={null}>
                <HumanGlbModel
                  modelPath={modelPath}
                  organs={organList}
                  selectedOrganId={selectedOrganId}
                  visualizationMode={visualizationMode}
                  onSelectOrgan={handleSelectOrganAndFocus}
                  onSceneInspected={handleSceneInspected}
                />
              </Suspense>
            </ModelErrorBoundary>
          ) : (
            <HumanPlaceholderModel
              organs={organList}
              selectedOrganId={selectedOrganId}
              visualizationMode={visualizationMode}
              onSelectOrgan={handleSelectOrganAndFocus}
              habits={habits}
            />
          )}

          <CameraRig
            cameraView={cameraView}
            selectedOrgan={selectedOrgan}
            organBounds={sceneMeta.organBounds}
            autoRotate={autoRotate}
            resetSignal={resetSignal}
          />
        </Canvas>
      </div>

      {/* Visible Impact Legend */}
      <div className="border-t border-[#202420]/12 bg-[#F5F3ED] px-4 py-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] text-[#202420]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#595E59]">
              {visualizationMode === 'impact' ? 'Impact Key:' : 'Original Anatomy Active:'}
            </span>
            {IMPACT_CATEGORIES_LIST.map((cat) => (
              <span key={cat.key} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 border border-[#202420]/20"
                  style={{ backgroundColor: cat.hex }}
                  aria-hidden="true"
                />
                <span>{cat.label}</span>
              </span>
            ))}
          </div>
          <span className="text-[10px] text-[#595E59]">
            Selected organ highlighted in light relief
          </span>
        </div>
      </div>

      {/* Alternative Organ Selection Strip Outside 3D Canvas */}
      <div className="border-t border-[#202420]/10 bg-[#F5F3ED] px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Select anatomical organ or overview"
            className="flex flex-wrap items-center gap-1"
          >
            <button
              type="button"
              onClick={handleReturnOverview}
              className={`border px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider transition-colors ${
                !selectedOrganId
                  ? 'border-[#202420] bg-[#202420] text-[#F5F3ED]'
                  : 'border-[#202420]/15 bg-[#F5F3ED] text-[#595E59] hover:border-[#202420]/40 hover:text-[#202420]'
              }`}
            >
              Overview
            </button>
            {organList.map((organ) => {
              const active = organ.id === selectedOrganId;
              const impactColor = getImpactMeta(organ.status).hex;
              return (
                <button
                  key={organ.id}
                  type="button"
                  onClick={() => handleSelectOrganAndFocus(organ.id)}
                  className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#202420] bg-[#E7E5DF] text-[#202420]'
                      : 'border-[#202420]/15 bg-[#F5F3ED] text-[#595E59] hover:border-[#202420]/40 hover:text-[#202420]'
                  }`}
                >
                  <span
                    className="inline-block h-1.5 w-1.5"
                    style={{ backgroundColor: impactColor }}
                    aria-hidden="true"
                  />
                  <span>{organ.name}</span>
                </button>
              );
            })}
          </div>

          <span className="hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#595E59] xl:inline-flex">
            <Maximize2 className="h-2.5 w-2.5" aria-hidden="true" />
            {isCheckingModel
              ? 'Checking model…'
              : isModelAvailable
                ? `${modelFilename} (${sceneMeta.inspection?.allMeshNames?.length ?? 0} meshes)`
                : 'Placeholder geometry'}
          </span>
        </div>
      </div>
    </section>
  );
}
