import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Line, Path, Pattern, Rect } from 'react-native-svg';
import { COLORS, FONTS } from '../../theme/tokens';
import { getImpactMeta } from '../../utils/formatters';

// Normalized anatomical coordinates (%) on the 220x340 editorial specimen plate
const ORGAN_COORDS_ANTERIOR = {
  brain: { x: 110, y: 40, r: 14 },
  lungs: { x: 110, y: 114, r: 22 },
  heart: { x: 118, y: 120, r: 12 },
  liver: { x: 92, y: 152, r: 14 },
  kidneys: { x: 110, y: 166, r: 15 },
  stomach: { x: 116, y: 176, r: 15 },
};

const ORGAN_COORDS_LATERAL = {
  brain: { x: 112, y: 40, r: 14 },
  lungs: { x: 108, y: 114, r: 20 },
  heart: { x: 120, y: 120, r: 12 },
  liver: { x: 114, y: 152, r: 13 },
  kidneys: { x: 98, y: 166, r: 12 },
  stomach: { x: 118, y: 176, r: 14 },
};

function OrganHotspot({
  organ,
  coords,
  isSelected,
  hasAnySelection,
  visualizationMode,
  onSelect,
}) {
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.35);

  const meta = getImpactMeta(organ.status);
  const fillHex = visualizationMode === 'anatomical' ? '#C7B6A8' : meta.hex;
  const dimmed = hasAnySelection && !isSelected;

  useEffect(() => {
    cancelAnimation(pulseScale);
    cancelAnimation(pulseOpacity);

    if (visualizationMode === 'impact' && organ.animation === 'intense_pulse') {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.45, { duration: 650, easing: Easing.out(Easing.ease) }),
          withTiming(1, { duration: 650, easing: Easing.in(Easing.ease) })
        ),
        -1,
        false
      );
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0.08, { duration: 650 }),
          withTiming(0.45, { duration: 650 })
        ),
        -1,
        false
      );
    } else if (visualizationMode === 'impact' && organ.animation === 'pulse') {
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.25, { duration: 1000, easing: Easing.out(Easing.ease) }),
          withTiming(1, { duration: 1000, easing: Easing.in(Easing.ease) })
        ),
        -1,
        false
      );
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0.12, { duration: 1000 }),
          withTiming(0.32, { duration: 1000 })
        ),
        -1,
        false
      );
    } else {
      pulseScale.value = 1;
      pulseOpacity.value = 0;
    }

    return () => {
      cancelAnimation(pulseScale);
      cancelAnimation(pulseOpacity);
    };
  }, [organ.animation, visualizationMode, pulseOpacity, pulseScale]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const boxSize = coords.r * 2;

  return (
    <Pressable
      onPress={() => onSelect(organ.id)}
      accessibilityRole="button"
      accessibilityLabel={`Inspect ${organ.name}`}
      style={[
        styles.hotspotTouch,
        {
          left: coords.x - coords.r - 6,
          top: coords.y - coords.r - 6,
          width: boxSize + 12,
          height: boxSize + 12,
          opacity: dimmed ? 0.52 : 1,
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulseRing,
          {
            width: boxSize,
            height: boxSize,
            borderRadius: boxSize / 2,
            borderColor: fillHex,
          },
          ringStyle,
        ]}
      />
      <View
        style={[
          styles.organNode,
          {
            width: boxSize * 0.72,
            height: boxSize * 0.72,
            borderRadius: (boxSize * 0.72) / 2,
            backgroundColor: fillHex,
            borderColor: isSelected ? COLORS.ivory : COLORS.ink,
            borderWidth: isSelected ? 2 : 1,
          },
        ]}
      />
    </Pressable>
  );
}

/**
 * Interactive anatomical specimen stage for Stage 2 UI verification.
 * Renders the architectural grid, museum pedestal, human anatomical silhouette,
 * and interactive organ nodes with Reanimated pulse states.
 * Will host the native Three.js/GLB renderer in the 3D integration stage.
 */
export function SpecimenStage({
  organs,
  selectedOrganId,
  cameraView,
  visualizationMode,
  autoRotate,
  onSelectOrgan,
}) {
  const stageScale = useSharedValue(1);
  const stageTranslateY = useSharedValue(0);

  const selectedOrgan = selectedOrganId
    ? organs.find((o) => o.id === selectedOrganId) || null
    : null;
  const coordsMap =
    cameraView === 'lateral' ? ORGAN_COORDS_LATERAL : ORGAN_COORDS_ANTERIOR;

  useEffect(() => {
    if (cameraView === 'focused' && selectedOrganId) {
      const target = coordsMap[selectedOrganId];
      const deltaY = target ? (150 - target.y) * 0.45 : 0;
      stageScale.value = withTiming(1.24, { duration: 280, easing: Easing.out(Easing.cubic) });
      stageTranslateY.value = withTiming(deltaY, { duration: 280, easing: Easing.out(Easing.cubic) });
    } else {
      stageScale.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) });
      stageTranslateY.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) });
    }
  }, [cameraView, coordsMap, selectedOrganId, stageScale, stageTranslateY]);

  const specimenTransform = useAnimatedStyle(() => ({
    transform: [
      { translateY: stageTranslateY.value },
      { scale: stageScale.value },
    ],
  }));

  const selectedImpact = selectedOrgan ? getImpactMeta(selectedOrgan.status) : null;
  const selectedCoords = selectedOrgan ? coordsMap[selectedOrgan.id] : null;

  return (
    <View style={styles.container}>
      {/* Architectural 32px Specimen Grid */}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <Pattern id="bvGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <Path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="rgba(32, 36, 32, 0.055)"
              strokeWidth="1"
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={COLORS.stone} />
        <Rect width="100%" height="100%" fill="url(#bvGrid)" />
      </Svg>

      {/* Stage Status Tag (Temporary placeholder indicator until GLB WebGL stage) */}
      <View style={styles.stageTopBar}>
        <Text style={styles.viewTag}>
          VIEW: {cameraView.toUpperCase()}
          {autoRotate ? ' · ROTATE ON' : ''}
        </Text>
        <Text style={styles.placeholderTag}>SPECIMEN SILHOUETTE · GLB READY</Text>
      </View>

      {/* Centered Anatomical Silhouette & Interactive Organ Nodes */}
      <Animated.View style={[styles.plateWrapper, specimenTransform]}>
        <View style={styles.plate}>
          <Svg width={220} height={340} viewBox="0 0 220 340">
            {/* Museum Pedestal */}
            <Ellipse
              cx="110"
              cy="322"
              rx="66"
              ry="10"
              fill="#DFDDD6"
              stroke="rgba(32,36,32,0.18)"
              strokeWidth="1"
            />
            {/* Axis Reference Hairlines */}
            <Line
              x1="110"
              y1="14"
              x2="110"
              y2="322"
              stroke="rgba(32,36,32,0.10)"
              strokeDasharray="3 3"
              strokeWidth="1"
            />

            {cameraView === 'lateral' ? (
              <>
                {/* Lateral Figure Silhouette */}
                <Ellipse cx="110" cy="40" rx="18" ry="22" fill="rgba(215,211,201,0.58)" stroke="rgba(32,36,32,0.22)" strokeWidth="1" />
                <Rect x="103" y="62" width="14" height="16" fill="rgba(215,211,201,0.58)" stroke="rgba(32,36,32,0.18)" strokeWidth="1" />
                <Path
                  d="M 94 78 Q 128 78 130 120 L 126 196 Q 110 202 94 196 L 90 120 Z"
                  fill="rgba(215,211,201,0.52)"
                  stroke="rgba(32,36,32,0.22)"
                  strokeWidth="1"
                />
                <Rect x="100" y="198" width="20" height="118" rx="8" fill="rgba(215,211,201,0.52)" stroke="rgba(32,36,32,0.20)" strokeWidth="1" />
              </>
            ) : (
              <>
                {/* Anterior Figure Silhouette */}
                <Circle cx="110" cy="40" r="20" fill="rgba(215,211,201,0.58)" stroke="rgba(32,36,32,0.22)" strokeWidth="1" />
                <Rect x="102" y="60" width="16" height="16" fill="rgba(215,211,201,0.58)" stroke="rgba(32,36,32,0.18)" strokeWidth="1" />
                {/* Torso */}
                <Path
                  d="M 74 82 Q 110 74 146 82 L 138 196 Q 110 204 82 196 Z"
                  fill="rgba(215,211,201,0.52)"
                  stroke="rgba(32,36,32,0.22)"
                  strokeWidth="1"
                />
                {/* Arms */}
                <Path
                  d="M 74 84 L 54 156 L 64 160 L 82 106 Z"
                  fill="rgba(215,211,201,0.48)"
                  stroke="rgba(32,36,32,0.20)"
                  strokeWidth="1"
                />
                <Path
                  d="M 146 84 L 166 156 L 156 160 L 138 106 Z"
                  fill="rgba(215,211,201,0.48)"
                  stroke="rgba(32,36,32,0.20)"
                  strokeWidth="1"
                />
                {/* Legs */}
                <Rect x="86" y="198" width="18" height="118" rx="6" fill="rgba(215,211,201,0.52)" stroke="rgba(32,36,32,0.20)" strokeWidth="1" />
                <Rect x="116" y="198" width="18" height="118" rx="6" fill="rgba(215,211,201,0.52)" stroke="rgba(32,36,32,0.20)" strokeWidth="1" />
              </>
            )}
          </Svg>

          {/* Interactive Organ Nodes */}
          {organs.map((organ) => (
            <OrganHotspot
              key={organ.id}
              organ={organ}
              coords={coordsMap[organ.id]}
              isSelected={organ.id === selectedOrganId}
              hasAnySelection={Boolean(selectedOrganId)}
              visualizationMode={visualizationMode}
              onSelect={onSelectOrgan}
            />
          ))}

          {/* Native Tooltip Badge (replaces @react-three/drei <Html>) */}
          {selectedOrgan && selectedImpact && selectedCoords ? (
            <View
              pointerEvents="none"
              style={[
                styles.tooltip,
                {
                  top: Math.max(8, selectedCoords.y - 36),
                  left: selectedOrgan.id === 'liver' ? 14 : undefined,
                  right: selectedOrgan.id === 'liver' ? undefined : 10,
                },
              ]}
            >
              <Text style={styles.tooltipName}>{selectedOrgan.name.toUpperCase()}</Text>
              <Text style={styles.tooltipSep}> | </Text>
              <Text style={[styles.tooltipStatus, { color: selectedImpact.hex }]}>
                {selectedImpact.shortLabel}
              </Text>
            </View>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 370,
    backgroundColor: COLORS.stone,
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageTopBar: {
    position: 'absolute',
    top: 8,
    left: 10,
    right: 10,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  viewTag: {
    fontFamily: FONTS.mono,
    fontSize: 9,
    letterSpacing: 0.9,
    color: COLORS.inkMuted,
    backgroundColor: COLORS.ivoryOverlay,
    borderWidth: 1,
    borderColor: COLORS.rule,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  placeholderTag: {
    fontFamily: FONTS.mono,
    fontSize: 8.5,
    letterSpacing: 0.7,
    color: COLORS.inkFaint,
    backgroundColor: COLORS.ivoryOverlay,
    borderWidth: 1,
    borderColor: COLORS.rule,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  plateWrapper: {
    width: 220,
    height: 340,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  plate: {
    width: 220,
    height: 340,
    position: 'relative',
  },
  hotspotTouch: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  organNode: {},
  tooltip: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 8,
    paddingVertical: 4,
    zIndex: 20,
  },
  tooltipName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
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
    fontSize: 9.5,
  },
});
