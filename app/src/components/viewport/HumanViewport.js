import { useIsFocused } from '@react-navigation/native';
import { Canvas, createEvents } from '@react-three/fiber/native';
import { Crosshair, Maximize2, Pause, Play, RotateCcw } from 'lucide-react-native';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';
import { useHumanGlb } from '../../hooks/useHumanGlb';
import { useLifestyle } from '../../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import { IMPACT_CATEGORIES_LIST, getImpactMeta } from '../../utils/formatters';
import { ORGANS_CATALOG } from '../../utils/organModel';
import { CameraRig } from './CameraRig';
import { HumanGlbModel } from './HumanGlbModel';
import { ModelErrorBoundary } from './ModelErrorBoundary';

const HUMAN_BODY_GLB = require('../../../assets/models/human-body.glb');

/**
 * Tap-only R3F event adapter: keeps organ tap raycasting (onClick)
 * while skipping pointermove raycasting during 1-finger orbit drags.
 */
function createTapOnlyEvents(store) {
  const { handlePointer } = createEvents(store);
  const onClick = handlePointer('onClick');

  return {
    priority: 1,
    enabled: true,
    compute(event, state) {
      state.pointer.set(
        (event.offsetX / state.size.width) * 2 - 1,
        -(event.offsetY / state.size.height) * 2 + 1
      );
      state.raycaster.setFromCamera(state.pointer, state.camera);
    },
    connected: undefined,
    handlers: {
      onClick,
    },
    update: () => {},
    connect: (target) => {
      const { set, events } = store.getState();
      events.disconnect?.();
      set((state) => ({
        events: { ...state.events, connected: target },
      }));
      target.addEventListener('click', onClick, { passive: true });
    },
    disconnect: () => {
      const { set, events } = store.getState();
      if (events.connected) {
        events.connected.removeEventListener('click', onClick);
        set((state) => ({
          events: { ...state.events, connected: undefined },
        }));
      }
    },
  };
}

function MuseumPedestal() {
  return (
    <group position={[0, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
        <circleGeometry args={[0.52, 40]} />
        <meshStandardMaterial color="#DFDDD6" roughness={0.96} metalness={0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <circleGeometry args={[0.3, 32]} />
        <meshBasicMaterial color="#C8C4BA" transparent opacity={0.32} depthWrite={false} />
      </mesh>
    </group>
  );
}

function SpecimenGridBackdrop() {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <Pattern id="bvSpecimenGrid" width="32" height="32" patternUnits="userSpaceOnUse">
          <Path
            d="M 32 0 L 0 0 0 32"
            fill="none"
            stroke="rgba(32, 36, 32, 0.045)"
            strokeWidth="1"
          />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={COLORS.stone} />
      <Rect width="100%" height="100%" fill="url(#bvSpecimenGrid)" />
    </Svg>
  );
}

export function HumanViewport({
  onInteractionChange,
  overrideAnalysis,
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

  const selectedOrgan = useMemo(() => {
    if (!selectedOrganId || !analysis?.organs) return null;
    return analysis.organs[selectedOrganId] || null;
  }, [analysis, selectedOrganId]);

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

  const isScreenFocused = useIsFocused();
  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      setIsAppActive(nextState === 'active');
    });
    return () => sub.remove();
  }, []);

  const isRenderActive = isScreenFocused && isAppActive;

  const { gltf, isLoading: isModelLoading, error: loadError, retry: retryModel } =
    useHumanGlb(HUMAN_BODY_GLB);

  const [resetSignal, setResetSignal] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [renderError, setRenderError] = useState(null);
  const [sceneMeta, setSceneMeta] = useState({
    inspection: null,
    organBounds: null,
  });

  // Shared touch gesture refs for smooth orbit + pinch-to-zoom without React re-renders
  const gestureDeltaRef = useRef({ theta: 0, phi: 0, zoom: 0 });
  const isGestureActiveRef = useRef(false);
  const touchStateRef = useRef({
    lastX: 0,
    lastY: 0,
    lastPinchDist: 0,
    totalDragDist: 0,
  });

  const organList = useMemo(
    () =>
      analysis?.organList ||
      ORGANS_CATALOG.map((item) => ({
        ...item,
        status: null,
        impact_score: null,
        animation: 'idle',
      })),
    [analysis]
  );

  const activeImpact = selectedOrgan
    ? selectedOrgan.status
      ? getImpactMeta(selectedOrgan.status)
      : { shortLabel: 'Awaiting Analysis', hex: COLORS.inkMuted }
    : analysis
      ? getImpactMeta(analysis.overallCategory)
      : { shortLabel: 'Awaiting Analysis', hex: COLORS.inkMuted };

  const handleSceneInspected = useCallback(({ inspection, organBounds }) => {
    setSceneMeta({ inspection, organBounds });
  }, []);

  const handleReturnOverview = () => {
    clearSelectedOrgan();
    setResetSignal((n) => n + 1);
  };

  const handleSelectOrganAndFocus = useCallback(
    (organId) => {
      setSelectedOrganId(organId, true);
    },
    [setSelectedOrganId]
  );

  const handleTouchStart = (e) => {
    onInteractionChange?.(true);
    const touches = e.nativeEvent.touches || [];
    isGestureActiveRef.current = false;
    touchStateRef.current.totalDragDist = 0;

    if (touches.length >= 2) {
      const dx = touches[1].pageX - touches[0].pageX;
      const dy = touches[1].pageY - touches[0].pageY;
      touchStateRef.current.lastPinchDist = Math.hypot(dx, dy);
      isGestureActiveRef.current = true;
    } else if (touches.length === 1) {
      touchStateRef.current.lastX = touches[0].pageX;
      touchStateRef.current.lastY = touches[0].pageY;
    }
  };

  const handleTouchMove = (e) => {
    const touches = e.nativeEvent.touches || [];

    if (touches.length >= 2) {
      const dx = touches[1].pageX - touches[0].pageX;
      const dy = touches[1].pageY - touches[0].pageY;
      const dist = Math.hypot(dx, dy);
      if (touchStateRef.current.lastPinchDist > 0) {
        const deltaDist = dist - touchStateRef.current.lastPinchDist;
        gestureDeltaRef.current.zoom += deltaDist * 0.0045;
      }
      touchStateRef.current.lastPinchDist = dist;
      isGestureActiveRef.current = true;
      return;
    }

    if (touches.length === 1) {
      const x = touches[0].pageX;
      const y = touches[0].pageY;
      const dx = x - touchStateRef.current.lastX;
      const dy = y - touchStateRef.current.lastY;

      touchStateRef.current.lastX = x;
      touchStateRef.current.lastY = y;
      touchStateRef.current.totalDragDist += Math.hypot(dx, dy);

      if (touchStateRef.current.totalDragDist > 6) {
        isGestureActiveRef.current = true;
        gestureDeltaRef.current.theta += dx * 0.008;
        gestureDeltaRef.current.phi += dy * 0.0065;
      }
    }
  };

  const handleTouchEnd = (e) => {
    const remaining = e.nativeEvent.touches || [];
    if (remaining.length === 1) {
      touchStateRef.current.lastX = remaining[0].pageX;
      touchStateRef.current.lastY = remaining[0].pageY;
      touchStateRef.current.lastPinchDist = 0;
    }
    if (remaining.length === 0) {
      onInteractionChange?.(false);
      setTimeout(() => {
        isGestureActiveRef.current = false;
      }, 40);
    }
  };

  const hasIndependentOrgans = sceneMeta.inspection
    ? sceneMeta.inspection.hasInteractiveOrgans
    : true;

  const modelError = loadError || renderError;
  const selectedTooltipMeta = selectedOrgan ? getImpactMeta(selectedOrgan.status) : null;

  return (
    <View style={styles.viewport}>
      {/* Top Exhibit Header & Controls */}
      <View style={styles.exhibitHeader}>
        <View style={styles.exhibitMeta}>
          <Text style={styles.figLabel}>
            {figCode} / {selectedOrgan ? selectedOrgan.system.toUpperCase() : 'WHOLE-BODY OVERVIEW'}
            {isAnalyzing ? ' / ANALYZING…' : ''}
          </Text>

          <View style={styles.titleRow}>
            <Text style={styles.exhibitTitle}>
              {selectedOrgan ? selectedOrgan.fullName : titleLabel}
            </Text>
            <Text style={[styles.exhibitStatus, { color: activeImpact.hex }]}>
              {activeImpact.shortLabel}
            </Text>
          </View>
        </View>

        {/* Controls Row */}
        <View style={styles.controlsWrap}>
          {/* Visualization Mode Toggle */}
          <View style={styles.segmentedGroup}>
            <Pressable
              onPress={() => setVisualizationMode('impact')}
              style={[
                styles.groupBtn,
                visualizationMode === 'impact' && styles.groupBtnForest,
              ]}
            >
              <Text
                style={[
                  styles.groupBtnText,
                  visualizationMode === 'impact' && styles.groupBtnTextActive,
                ]}
              >
                Lifestyle Impact
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setVisualizationMode('anatomical')}
              style={[
                styles.groupBtn,
                styles.groupDivider,
                visualizationMode === 'anatomical' && styles.groupBtnInk,
              ]}
            >
              <Text
                style={[
                  styles.groupBtnText,
                  visualizationMode === 'anatomical' && styles.groupBtnTextActive,
                ]}
              >
                Original Anatomy
              </Text>
            </Pressable>
          </View>

          {/* Camera Preset Controls */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.segmentedGroup}
          >
            <Pressable
              onPress={handleReturnOverview}
              style={[
                styles.groupBtn,
                cameraView === 'anterior' && !selectedOrganId && styles.groupBtnInk,
              ]}
            >
              <Text
                style={[
                  styles.groupBtnText,
                  cameraView === 'anterior' && !selectedOrganId && styles.groupBtnTextActive,
                ]}
              >
                Full Body
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setCameraView('lateral')}
              style={[
                styles.groupBtn,
                styles.groupDivider,
                cameraView === 'lateral' && styles.groupBtnInk,
              ]}
            >
              <Text
                style={[
                  styles.groupBtnText,
                  cameraView === 'lateral' && styles.groupBtnTextActive,
                ]}
              >
                Lateral
              </Text>
            </Pressable>

            {selectedOrgan ? (
              <Pressable
                onPress={() => setCameraView('focused')}
                style={[
                  styles.groupBtn,
                  styles.groupDivider,
                  styles.iconBtn,
                  cameraView === 'focused' && styles.groupBtnInk,
                ]}
              >
                <Crosshair
                  size={11}
                  color={cameraView === 'focused' ? COLORS.ivory : COLORS.ink}
                />
                <Text
                  style={[
                    styles.groupBtnText,
                    cameraView === 'focused' && styles.groupBtnTextActive,
                  ]}
                >
                  Focus
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => setAutoRotate((prev) => !prev)}
              style={[
                styles.groupBtn,
                styles.groupDivider,
                styles.iconBtn,
                autoRotate && styles.groupBtnInk,
              ]}
            >
              {autoRotate ? (
                <Pause size={11} color={COLORS.ivory} />
              ) : (
                <Play size={11} color={COLORS.ink} />
              )}
              <Text style={[styles.groupBtnText, autoRotate && styles.groupBtnTextActive]}>
                Rotate
              </Text>
            </Pressable>

            <Pressable
              onPress={handleReturnOverview}
              accessibilityLabel="Reset camera to full-body overview"
              style={[styles.groupBtn, styles.groupDivider, styles.resetIconBtn]}
            >
              <RotateCcw size={12} color={COLORS.inkMuted} />
            </Pressable>
          </ScrollView>
        </View>
      </View>

      {/* Interactive 3D Specimen Canvas */}
      <View
        style={[styles.canvasWrap, compact && styles.canvasWrapCompact]}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <SpecimenGridBackdrop />

        {/* Subtle gesture & pause indicator */}
        <View pointerEvents="none" style={styles.canvasTopOverlay}>
          <Text style={styles.gestureHint}>DRAG TO ROTATE · PINCH TO ZOOM · TAP ORGAN</Text>
          {!isRenderActive ? (
            <Text style={styles.pausedBadge}>PAUSED</Text>
          ) : null}
        </View>

        {/* Native floating organ tooltip (replaces @react-three/drei <Html>) */}
        {selectedOrgan && selectedTooltipMeta ? (
          <View pointerEvents="none" style={styles.floatingTooltip}>
            <Text style={styles.tooltipName}>{selectedOrgan.name.toUpperCase()}</Text>
            <Text style={styles.tooltipSep}> | </Text>
            <Text style={[styles.tooltipStatus, { color: selectedTooltipMeta.hex }]}>
              {selectedTooltipMeta.shortLabel}
            </Text>
          </View>
        ) : null}

        {isModelLoading ? (
          <View style={styles.statusOverlay}>
            <View style={styles.statusCard}>
              <ActivityIndicator size="small" color={COLORS.forest} />
              <Text style={styles.statusCardEyebrow}>LOADING HUMAN-BODY.GLB</Text>
              <Text style={styles.statusCardSub}>Preparing 3D anatomical twin…</Text>
            </View>
          </View>
        ) : null}

        {modelError ? (
          <View style={styles.statusOverlay}>
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Unable to Render 3D Specimen</Text>
              <Text style={styles.errorDetail}>{modelError}</Text>
              <Pressable
                onPress={() => {
                  setRenderError(null);
                  retryModel();
                }}
                style={styles.retryModelBtn}
              >
                <Text style={styles.retryModelText}>RETRY MODEL</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {gltf && !hasIndependentOrgans && !modelError ? (
          <View style={styles.unmappedBanner}>
            <Text style={styles.unmappedText}>
              Loaded GLB has no independent mapped organ meshes; displaying whole specimen.
            </Text>
          </View>
        ) : null}

        {gltf && !modelError ? (
          <ModelErrorBoundary
            onError={(msg) => setRenderError(msg)}
            fallback={null}
          >
            <Canvas
              events={createTapOnlyEvents}
              frameloop={isRenderActive ? 'always' : 'never'}
              camera={{ position: [0, 0.96, 2.55], fov: 38, near: 0.1, far: 25 }}
              gl={{ antialias: false, powerPreference: 'high-performance', alpha: true }}
              style={styles.r3fCanvas}
            >
              <ambientLight intensity={0.78} color="#FAF8F2" />
              <hemisphereLight args={['#FFFDF8', '#D8D4CA', 0.45]} />
              <directionalLight
                position={[2.4, 4.2, 2.8]}
                intensity={1.05}
                color="#FFFDF7"
              />
              <directionalLight position={[-2.2, 1.8, -2.0]} intensity={0.4} color="#ECE8DE" />

              <MuseumPedestal />

              <Suspense fallback={null}>
                <HumanGlbModel
                  gltf={gltf}
                  organs={organList}
                  selectedOrganId={selectedOrganId}
                  visualizationMode={visualizationMode}
                  isGestureActiveRef={isGestureActiveRef}
                  onSelectOrgan={handleSelectOrganAndFocus}
                  onSceneInspected={handleSceneInspected}
                />
              </Suspense>

              <CameraRig
                cameraView={cameraView}
                selectedOrgan={selectedOrgan}
                organBounds={sceneMeta.organBounds}
                autoRotate={autoRotate}
                resetSignal={resetSignal}
                gestureDeltaRef={gestureDeltaRef}
              />
            </Canvas>
          </ModelErrorBoundary>
        ) : null}
      </View>

      {/* Visible Impact Legend */}
      <View style={styles.legendBar}>
        <Text style={styles.legendKeyLabel}>
          {visualizationMode === 'impact' ? 'IMPACT KEY:' : 'ORIGINAL ANATOMY ACTIVE:'}
        </Text>
        <View style={styles.legendItems}>
          {IMPACT_CATEGORIES_LIST.map((cat) => (
            <View key={cat.key} style={styles.legendItem}>
              <View style={[styles.legendSwatch, { backgroundColor: cat.hex }]} />
              <Text style={styles.legendText}>{cat.label}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.reliefNote}>Selected organ highlighted in light relief</Text>
      </View>

      {/* Alternative Organ Selection Strip Outside 3D Canvas */}
      <View style={styles.organStrip}>
        <View style={styles.organPills}>
          <Pressable
            onPress={handleReturnOverview}
            style={[
              styles.overviewChip,
              !selectedOrganId && styles.overviewChipActive,
            ]}
          >
            <Text
              style={[
                styles.overviewChipText,
                !selectedOrganId && styles.overviewChipTextActive,
              ]}
            >
              OVERVIEW
            </Text>
          </Pressable>

          {organList.map((organ) => {
            const active = organ.id === selectedOrganId;
            const impactColor = organ.status
              ? getImpactMeta(organ.status).hex
              : COLORS.inkFaint;
            return (
              <Pressable
                key={organ.id}
                onPress={() => handleSelectOrganAndFocus(organ.id)}
                style={[styles.organChip, active && styles.organChipActive]}
              >
                <View style={[styles.chipDot, { backgroundColor: impactColor }]} />
                <Text style={[styles.organChipText, active && styles.organChipTextActive]}>
                  {organ.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.specimenFooterMeta}>
          <Maximize2 size={10} color={COLORS.inkMuted} />
          <Text style={styles.specimenFooterText}>
            {isModelLoading
              ? 'LOADING HUMAN-BODY.GLB…'
              : gltf
                ? `HUMAN-BODY.GLB (${sceneMeta.inspection?.allMeshNames?.length ?? 0} MESHES)`
                : 'SPECIMEN UNAVAILABLE'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.stone,
  },
  exhibitHeader: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ruleDivider,
    backgroundColor: COLORS.ivoryOverlay,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  exhibitMeta: {
    gap: 2,
  },
  figLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: COLORS.inkMuted,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 8,
  },
  exhibitTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 21,
    lineHeight: 26,
    color: COLORS.ink,
  },
  exhibitStatus: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
  },
  controlsWrap: {
    gap: 6,
  },
  segmentedGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
  },
  groupBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resetIconBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  groupDivider: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.ruleMid,
  },
  groupBtnForest: {
    backgroundColor: COLORS.forest,
  },
  groupBtnInk: {
    backgroundColor: COLORS.ink,
  },
  groupBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  groupBtnTextActive: {
    color: COLORS.ivory,
  },
  canvasWrap: {
    height: 420,
    position: 'relative',
    backgroundColor: COLORS.stone,
    overflow: 'hidden',
  },
  canvasWrapCompact: {
    height: 320,
  },
  r3fCanvas: {
    flex: 1,
  },
  canvasTopOverlay: {
    position: 'absolute',
    top: 8,
    left: 10,
    right: 10,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gestureHint: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    letterSpacing: 0.7,
    color: COLORS.inkMuted,
    backgroundColor: COLORS.ivoryOverlay,
    borderWidth: 1,
    borderColor: COLORS.rule,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  pausedBadge: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    letterSpacing: 0.7,
    color: COLORS.goldText,
    backgroundColor: COLORS.ivoryOverlay,
    borderWidth: 1,
    borderColor: COLORS.rule,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  floatingTooltip: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    zIndex: 15,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tooltipName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.6,
    color: COLORS.ink,
  },
  tooltipSep: {
    fontFamily: FONTS.sansRegular,
    fontSize: 10,
    color: COLORS.ruleStrong,
  },
  tooltipStatus: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10,
  },
  statusOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 20,
    backgroundColor: COLORS.stoneOverlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  statusCard: {
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 18,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 6,
  },
  statusCardEyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    letterSpacing: 1.2,
    color: COLORS.inkMuted,
  },
  statusCardSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.ink,
  },
  errorCard: {
    borderWidth: 1,
    borderColor: COLORS.rustBorder,
    backgroundColor: COLORS.ivory,
    padding: SPACING.lg,
    alignItems: 'center',
    gap: 8,
    maxWidth: 300,
  },
  errorTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 16,
    color: COLORS.ink,
  },
  errorDetail: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.rust,
    textAlign: 'center',
  },
  retryModelBtn: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 4,
  },
  retryModelText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: COLORS.ivory,
  },
  unmappedBanner: {
    position: 'absolute',
    top: 34,
    left: 10,
    right: 10,
    zIndex: 12,
    borderWidth: 1,
    borderColor: COLORS.rustBorder,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  unmappedText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.rust,
  },
  legendBar: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
    gap: 6,
  },
  legendKeyLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendSwatch: {
    width: 9,
    height: 9,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
  },
  legendText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.ink,
  },
  reliefNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  organStrip: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    gap: 8,
  },
  organPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  overviewChip: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  overviewChipActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  overviewChipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
  },
  overviewChipTextActive: {
    color: COLORS.ivory,
  },
  organChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  organChipActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.stone,
  },
  chipDot: {
    width: 6,
    height: 6,
  },
  organChipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  organChipTextActive: {
    color: COLORS.ink,
  },
  specimenFooterMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingTop: 2,
  },
  specimenFooterText: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    letterSpacing: 0.7,
    color: COLORS.inkMuted,
  },
});
