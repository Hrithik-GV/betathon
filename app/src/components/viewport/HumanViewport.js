import { Crosshair, Maximize2, Pause, Play, RotateCcw } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLifestyle } from '../../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import { IMPACT_CATEGORIES_LIST, getImpactMeta } from '../../utils/formatters';
import { ORGANS_CATALOG } from '../../utils/organModel';
import { ModelErrorBoundary } from './ModelErrorBoundary';
import { SpecimenStage } from './SpecimenStage';

export function HumanViewport() {
  const {
    analysis,
    isAnalyzing,
    selectedOrgan,
    selectedOrganId,
    setSelectedOrganId,
    clearSelectedOrgan,
    cameraView,
    setCameraView,
    visualizationMode,
    setVisualizationMode,
  } = useLifestyle();

  const [autoRotate, setAutoRotate] = useState(false);
  const [renderError, setRenderError] = useState(null);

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

  const handleReturnOverview = () => {
    clearSelectedOrgan();
  };

  const handleSelectOrganAndFocus = (organId) => {
    setSelectedOrganId(organId, true);
  };

  return (
    <View style={styles.viewport}>
      {/* Top Exhibit Header & Controls */}
      <View style={styles.exhibitHeader}>
        <View style={styles.exhibitMeta}>
          <Text style={styles.figLabel}>
            FIG. 01 / {selectedOrgan ? selectedOrgan.system.toUpperCase() : 'WHOLE-BODY OVERVIEW'}
            {isAnalyzing ? ' / ANALYZING…' : ''}
          </Text>

          <View style={styles.titleRow}>
            <Text style={styles.exhibitTitle}>
              {selectedOrgan ? selectedOrgan.fullName : 'Human Anatomical Twin'}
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

      {/* Specimen Canvas */}
      <View style={styles.canvasWrap}>
        {renderError ? (
          <View style={styles.renderErrorBanner}>
            <Text style={styles.renderErrorText}>
              Model render issue ({renderError}) — showing fallback geometry.
            </Text>
          </View>
        ) : null}

        <ModelErrorBoundary
          onError={(msg) => setRenderError(msg)}
          fallback={
            <View style={styles.fallbackBox}>
              <Text style={styles.fallbackText}>Unable to initialize specimen viewport.</Text>
            </View>
          }
        >
          <SpecimenStage
            organs={organList}
            selectedOrganId={selectedOrganId}
            cameraView={cameraView}
            visualizationMode={visualizationMode}
            autoRotate={autoRotate}
            onSelectOrgan={handleSelectOrganAndFocus}
          />
        </ModelErrorBoundary>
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

      {/* Alternative Organ Selection Strip */}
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
            const impactColor = getImpactMeta(organ.status).hex;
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
            HUMAN-BODY.GLB BUNDLED · PLACEHOLDER SILHOUETTE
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
    fontSize: 9.5,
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
    fontSize: 18,
    color: COLORS.ink,
  },
  exhibitStatus: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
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
    fontSize: 11,
    color: COLORS.ink,
  },
  groupBtnTextActive: {
    color: COLORS.ivory,
  },
  canvasWrap: {
    position: 'relative',
    backgroundColor: COLORS.stone,
  },
  renderErrorBanner: {
    margin: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.rustBorder,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  renderErrorText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.rust,
  },
  fallbackBox: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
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
    fontSize: 9.5,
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
    fontSize: 11,
    color: COLORS.ink,
  },
  reliefNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 10,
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
    gap: 5,
  },
  overviewChip: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  overviewChipActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  overviewChipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
  },
  overviewChipTextActive: {
    color: COLORS.ivory,
  },
  organChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 8,
    paddingVertical: 5,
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
    fontSize: 11,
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
    fontSize: 9.5,
    letterSpacing: 0.7,
    color: COLORS.inkMuted,
  },
});
