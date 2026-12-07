import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Focus, Loader2, Play, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react-native';
import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useVoiceNarration } from '../../hooks/useVoiceNarration';
import { useLifestyle } from '../../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import { getImpactMeta } from '../../utils/formatters';
import { ImpactDistributionStrip } from '../common/ImpactDistributionStrip';
import { SpinningIcon } from '../common/SpinningIcon';

export function OrganInsightsPanel({ onFocusOrgan }) {
  const navigation = useNavigation();
  const {
    analysis,
    dataMode,
    isAnalyzing,
    analysisError,
    selectedOrgan,
    selectedOrganId,
    setSelectedOrganId,
    clearSelectedOrgan,
    setCameraView,
    retryBackendAnalysis,
    switchToDemoMode,
  } = useLifestyle();

  const sourceBanner =
    dataMode === 'backend' && analysis?.ai_source === 'gemini'
      ? 'FASTAPI BACKEND · GEMINI AI EXPLANATION'
      : dataMode === 'backend' && analysis?.ai_source === 'rule_based_fallback'
        ? 'FASTAPI BACKEND · RULE-BASED FALLBACK'
        : 'DEMO MODE (BACKEND OFFLINE) · ILLUSTRATIVE SIMULATION';

  const selectedImpact = selectedOrgan ? getImpactMeta(selectedOrgan.status) : null;

  const narrationText = useMemo(() => {
    if (!analysis) return '';
    if (selectedOrgan) {
      return `${selectedOrgan.fullName}. Educational impact score ${selectedOrgan.impact_score} out of 100. ${selectedOrgan.explanation}`;
    }
    return `Whole-body educational lifestyle score ${analysis.overall_score} out of 100. ${analysis.summary}`;
  }, [analysis, selectedOrgan]);

  const handleSyncCameraWithSpeech = useCallback(() => {
    if (selectedOrganId) {
      setCameraView('focused');
    } else {
      setCameraView('anterior');
    }
  }, [selectedOrganId, setCameraView]);

  const {
    isSpeaking,
    isMuted,
    speechError,
    play: playNarration,
    stop: stopNarration,
    replay: replayNarration,
    toggleMute,
  } = useVoiceNarration({
    text: narrationText,
    onBeforeSpeak: handleSyncCameraWithSpeech,
  });

  const handleFocus = () => {
    setCameraView('focused');
    if (typeof onFocusOrgan === 'function') {
      onFocusOrgan();
    }
  };

  return (
    <View style={styles.panel}>
      {/* Panel Header */}
      <View style={styles.panelHeader}>
        <View style={styles.titleBlock}>
          <Text style={styles.eyebrow}>
            02 / {selectedOrgan ? 'ORGAN MONOGRAPH' : 'ANATOMICAL OVERVIEW'}
          </Text>
          <Text style={styles.panelTitle}>
            {selectedOrgan ? selectedOrgan.name : 'System Insights'}
          </Text>
        </View>

        {selectedOrgan ? (
          <View style={styles.headerActions}>
            <Pressable
              onPress={clearSelectedOrgan}
              style={({ pressed }) => [styles.actionBtn, pressed && styles.actionBtnPressed]}
            >
              <ArrowLeft size={12} color={COLORS.ink} />
              <Text style={styles.actionBtnText}>Overview</Text>
            </Pressable>
            <Pressable
              onPress={handleFocus}
              style={({ pressed }) => [styles.actionBtn, pressed && styles.actionBtnPressed]}
            >
              <Focus size={12} color={COLORS.ink} />
              <Text style={styles.actionBtnText}>Focus</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.systemsCount}>6 SYSTEMS</Text>
        )}
      </View>

      {/* Explicit Source Notice */}
      <View
        style={[
          styles.sourceBanner,
          { backgroundColor: dataMode === 'demo' ? COLORS.goldSoft : COLORS.stoneBanner },
        ]}
      >
        <Text
          style={[
            styles.sourceBannerText,
            { color: dataMode === 'demo' ? COLORS.ink : COLORS.inkMuted },
          ]}
        >
          {sourceBanner}
        </Text>
        {isAnalyzing ? (
          <SpinningIcon active>
            <Loader2 size={12} color={COLORS.inkMuted} />
          </SpinningIcon>
        ) : null}
      </View>

      {/* Voice Narration Controls (Expo Speech) */}
      {analysis ? (
        <View style={styles.narrationBar}>
          <View style={styles.narrationLabelWrap}>
            {isMuted ? (
              <VolumeX size={12} color={COLORS.inkMuted} />
            ) : (
              <Volume2 size={12} color={isSpeaking ? COLORS.forest : COLORS.inkMuted} />
            )}
            <Text style={styles.narrationLabel}>
              {isSpeaking
                ? 'NARRATING EXPLANATION…'
                : isMuted
                  ? 'VOICE MUTED'
                  : selectedOrgan
                    ? `VOICE · ${selectedOrgan.name.toUpperCase()}`
                    : 'VOICE · OVERVIEW'}
            </Text>
          </View>

          <View style={styles.narrationControls}>
            <Pressable
              onPress={isSpeaking ? stopNarration : playNarration}
              accessibilityLabel={isSpeaking ? 'Stop narration' : 'Play narration'}
              style={({ pressed }) => [
                styles.narrationBtn,
                isSpeaking && styles.narrationBtnActive,
                pressed && styles.actionBtnPressed,
              ]}
            >
              {isSpeaking ? (
                <Square size={10} color={COLORS.ivory} />
              ) : (
                <Play size={10} color={COLORS.ink} />
              )}
              <Text
                style={[
                  styles.narrationBtnText,
                  isSpeaking && styles.narrationBtnTextActive,
                ]}
              >
                {isSpeaking ? 'Stop' : 'Play'}
              </Text>
            </Pressable>

            <Pressable
              onPress={replayNarration}
              accessibilityLabel="Replay narration"
              style={({ pressed }) => [
                styles.narrationBtn,
                pressed && styles.actionBtnPressed,
              ]}
            >
              <RotateCcw size={10} color={COLORS.ink} />
              <Text style={styles.narrationBtnText}>Replay</Text>
            </Pressable>

            <Pressable
              onPress={toggleMute}
              accessibilityLabel={isMuted ? 'Unmute narration' : 'Mute narration'}
              style={({ pressed }) => [
                styles.narrationBtn,
                isMuted && styles.narrationBtnMuted,
                pressed && styles.actionBtnPressed,
              ]}
            >
              <Text
                style={[
                  styles.narrationBtnText,
                  isMuted && styles.narrationBtnTextActive,
                ]}
              >
                {isMuted ? 'Unmute' : 'Mute'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {speechError ? (
        <View style={styles.speechErrorBanner}>
          <Text style={styles.speechErrorText}>{speechError}</Text>
        </View>
      ) : null}

      {!analysis && analysisError ? (
        <View style={styles.errorState}>
          <Text style={styles.errorStateTitle}>Analysis Unavailable</Text>
          <Text style={styles.errorStateMsg}>{analysisError}</Text>
          <View style={styles.errorActions}>
            <Pressable
              disabled={isAnalyzing}
              onPress={retryBackendAnalysis}
              style={styles.retryBtn}
            >
              <Text style={styles.retryBtnText}>RETRY BACKEND</Text>
            </Pressable>
            <Pressable
              disabled={isAnalyzing}
              onPress={switchToDemoMode}
              style={styles.demoBtn}
            >
              <Text style={styles.demoBtnText}>USE DEMO MODE</Text>
            </Pressable>
          </View>
        </View>
      ) : !analysis ? (
        <View style={styles.loadingState}>
          <SpinningIcon active>
            <Loader2 size={14} color={COLORS.inkMuted} />
          </SpinningIcon>
          <Text style={styles.loadingText}>Connecting to BODYVERSE analysis service…</Text>
        </View>
      ) : (
        <>
          {/* Compact 3x2 Organ Navigation Index */}
          <View style={styles.indexGrid}>
            {analysis.organList.map((organ, index) => {
              const active = organ.id === selectedOrganId;
              const organImpact = getImpactMeta(organ.status);
              const colBorder = index % 3 !== 0;
              const rowBorder = index >= 3;

              return (
                <Pressable
                  key={organ.id}
                  onPress={() => setSelectedOrganId(organ.id, true)}
                  style={({ pressed }) => [
                    styles.indexCell,
                    colBorder && styles.indexColBorder,
                    rowBorder && styles.indexRowBorder,
                    active ? styles.indexCellActive : pressed && styles.indexCellPressed,
                  ]}
                >
                  <View style={styles.indexCellTop}>
                    <Text style={styles.organCode}>{organ.code}</Text>
                    <View style={[styles.organSquare, { backgroundColor: organImpact.hex }]} />
                  </View>
                  <Text numberOfLines={1} style={styles.organGridName}>
                    {organ.name}
                  </Text>
                  {active ? (
                    <View style={[styles.activeBar, { backgroundColor: organImpact.hex }]} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          {!selectedOrgan ? (
            <Animated.View
              key="overview-mode"
              entering={FadeIn.duration(180)}
              exiting={FadeOut.duration(120)}
              style={[isAnalyzing && styles.dimmed]}
            >
              <View style={styles.sectionBlock}>
                <View style={styles.synthesisHeader}>
                  <Text style={styles.subEyebrow}>WHOLE-BODY SYNTHESIS</Text>
                  <Text style={styles.scoreInline}>Score {analysis.overall_score}/100</Text>
                </View>

                <Text style={styles.monographHeading}>Lifestyle Impact Overview</Text>
                <Text style={styles.bodyCopy}>{analysis.summary}</Text>

                <View style={styles.distributionBlock}>
                  <Text style={[styles.subEyebrow, { marginBottom: 6 }]}>
                    DISTRIBUTION ACROSS 6 ORGANS
                  </Text>
                  <ImpactDistributionStrip
                    categoryCounts={analysis.categoryCounts}
                    total={analysis.organList.length}
                  />
                </View>
              </View>

              {/* Confirmed Nutrition Integration Snapshot */}
              <View style={styles.nutritionSnapshotBlock}>
                <View style={styles.nutritionSnapshotHeader}>
                  <Text style={styles.subEyebrow}>NUTRITION INPUT STATUS</Text>
                  <Pressable onPress={() => navigation.navigate('Nutrition')}>
                    <Text style={styles.nutritionLinkText}>Open Nutrition →</Text>
                  </Pressable>
                </View>

                {dataMode === 'backend' && analysis.nutrition_summary ? (
                  <View style={styles.nutritionSnapshotBody}>
                    <Text style={styles.nutritionMacroLine}>
                      <Text style={styles.nutritionKcalBold}>
                        {analysis.nutrition_summary.calories_kcal ?? 'N/A'} kcal
                      </Text>
                      {' · P '}
                      {analysis.nutrition_summary.protein_g ?? 'N/A'}g · C{' '}
                      {analysis.nutrition_summary.carbohydrates_g ?? 'N/A'}g · F{' '}
                      {analysis.nutrition_summary.fat_g ?? 'N/A'}g · Na{' '}
                      {analysis.nutrition_summary.sodium_mg ?? 'N/A'}mg
                    </Text>
                    <View style={styles.nutritionStatusMetaRow}>
                      <Text style={styles.nutritionMetaTag}>
                        {analysis.nutrition_summary.day_complete
                          ? 'DAY COMPLETE'
                          : 'PARTIAL DAY LOG'}
                      </Text>
                      <Text style={styles.nutritionMetaTag}>·</Text>
                      <Text
                        style={[
                          styles.nutritionMetaTag,
                          {
                            color: analysis.nutrition_summary.contains_estimates
                              ? COLORS.goldText
                              : COLORS.forest,
                          },
                        ]}
                      >
                        {analysis.nutrition_summary.contains_estimates
                          ? 'INCLUDES AI MEAL ESTIMATES'
                          : 'LABEL / MANUAL VERIFIED'}
                      </Text>
                    </View>
                    {analysis.nutrition_assessment?.warnings?.length > 0 ? (
                      <Text style={styles.nutritionWarningText}>
                        {analysis.nutrition_assessment.warnings[0]}
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <Text style={styles.nutritionFallbackText}>
                    {analysis.nutrition_assessment?.warnings?.[0] ||
                      'No confirmed nutrition entries logged for the active date. Non-nutrition lifestyle rules remain active.'}
                  </Text>
                )}
              </View>

              <View style={styles.organListBlock}>
                <Text style={[styles.subEyebrow, { marginBottom: 8 }]}>
                  SELECT AN ORGAN TO INSPECT
                </Text>
                {analysis.organList.map((organ, idx) => {
                  const meta = getImpactMeta(organ.status);
                  return (
                    <Pressable
                      key={organ.id}
                      onPress={() => setSelectedOrganId(organ.id, true)}
                      style={({ pressed }) => [
                        styles.organRow,
                        idx > 0 && styles.rowDivider,
                        pressed && styles.organRowPressed,
                      ]}
                    >
                      <View style={styles.organRowLeft}>
                        <Text style={styles.rowCode}>{organ.code}</Text>
                        <View style={styles.organRowTextWrap}>
                          <Text style={styles.rowOrganName}>{organ.name}</Text>
                          <Text style={styles.rowOrganSystem}>{organ.system}</Text>
                        </View>
                      </View>
                      <View style={styles.organRowRight}>
                        <View style={[styles.organSquare, { backgroundColor: meta.hex }]} />
                        <Text style={styles.rowStatusLabel}>{meta.shortLabel}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </Animated.View>
          ) : (
            <Animated.View
              key={selectedOrgan.id}
              entering={FadeIn.duration(180)}
              exiting={FadeOut.duration(120)}
              style={[isAnalyzing && styles.dimmed]}
            >
              {/* Organ Name, System, Impact Category & Biological Function */}
              <View style={styles.sectionBlock}>
                <Text style={styles.subEyebrow}>{selectedOrgan.system}</Text>
                <Text style={styles.monographHeading}>{selectedOrgan.fullName}</Text>

                <View style={styles.impactMetaRow}>
                  <View style={styles.impactBadge}>
                    <View
                      style={[styles.impactSquare, { backgroundColor: selectedImpact.hex }]}
                    />
                    <Text style={[styles.impactLabel, { color: selectedImpact.hex }]}>
                      {selectedImpact.label}
                    </Text>
                  </View>
                  <Text style={styles.impactScore}>
                    IMPACT {selectedOrgan.impact_score}/100
                  </Text>
                </View>

                <View style={styles.bioBlock}>
                  <Text style={styles.subEyebrow}>BIOLOGICAL FUNCTION</Text>
                  <Text style={styles.bodyCopy}>{selectedOrgan.biologicalFunction}</Text>
                </View>
              </View>

              {/* AI / Educational Explanation */}
              <View style={styles.explanationBlock}>
                <Text style={styles.subEyebrow}>
                  {dataMode === 'backend' && analysis.ai_source === 'gemini'
                    ? 'GEMINI EDUCATIONAL EXPLANATION'
                    : 'EDUCATIONAL LIFESTYLE EXPLANATION'}
                </Text>
                <Text style={styles.explanationText}>{selectedOrgan.explanation}</Text>
              </View>

              {/* Triggered Lifestyle Factors */}
              <View style={styles.factorsBlock}>
                <Text style={[styles.subEyebrow, { marginBottom: 10 }]}>
                  RELEVANT TRIGGERED FACTORS
                </Text>
                {selectedOrgan.reasons.length === 0 ? (
                  <Text style={styles.emptyFactors}>
                    No adverse lifestyle rules were triggered for {selectedOrgan.name.toLowerCase()} under current inputs.
                  </Text>
                ) : (
                  <View>
                    {selectedOrgan.reasons.map((reason, idx) => (
                      <View
                        key={reason}
                        style={[
                          styles.factorRow,
                          idx > 0 && styles.factorDivider,
                        ]}
                      >
                        <Text style={styles.factorIndex}>0{idx + 1}</Text>
                        <Text style={styles.factorText}>{reason}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </Animated.View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  titleBlock: {
    flexShrink: 1,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: COLORS.inkMuted,
  },
  panelTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 23,
    lineHeight: 28,
    color: COLORS.ink,
    marginTop: 4,
  },
  systemsCount: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    letterSpacing: 0.9,
    color: COLORS.inkFaint,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actionBtnPressed: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.stone,
  },
  actionBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  sourceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ruleDivider,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 7,
  },
  sourceBannerText: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    letterSpacing: 0.9,
    flexShrink: 1,
  },
  narrationBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ruleDivider,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
  },
  narrationLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  narrationLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
  },
  narrationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  narrationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  narrationBtnActive: {
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
  },
  narrationBtnMuted: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  narrationBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ink,
  },
  narrationBtnTextActive: {
    color: COLORS.ivory,
  },
  speechErrorBanner: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ruleDivider,
    backgroundColor: COLORS.rustSoft,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 5,
  },
  speechErrorText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 10.5,
    color: COLORS.rust,
  },
  loadingState: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 32,
  },
  loadingText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  errorState: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    gap: 8,
  },
  errorStateTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 17,
    color: COLORS.ink,
  },
  errorStateMsg: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.rust,
  },
  errorActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  retryBtn: {
    borderWidth: 1,
    borderColor: COLORS.rust,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  retryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.rust,
  },
  demoBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  demoBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.ink,
  },
  indexGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    backgroundColor: COLORS.stoneHeader,
  },
  indexCell: {
    width: '33.3333%',
    paddingHorizontal: 10,
    paddingVertical: 8,
    position: 'relative',
  },
  indexColBorder: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.ruleDivider,
  },
  indexRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
  },
  indexCellActive: {
    backgroundColor: COLORS.ivory,
  },
  indexCellPressed: {
    backgroundColor: COLORS.stone,
  },
  indexCellTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  organCode: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.inkFaint,
  },
  organSquare: {
    width: 8,
    height: 8,
  },
  organGridName: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.ink,
    marginTop: 3,
  },
  activeBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
  },
  dimmed: {
    opacity: 0.6,
  },
  sectionBlock: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  synthesisHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  subEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: COLORS.inkMuted,
  },
  scoreInline: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  monographHeading: {
    fontFamily: FONTS.serifRegular,
    fontSize: 25,
    lineHeight: 30,
    color: COLORS.ink,
    marginTop: 4,
  },
  bodyCopy: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.inkBody,
    marginTop: 8,
  },
  distributionBlock: {
    marginTop: SPACING.lg,
  },
  organListBlock: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  organRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingVertical: 11,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
  },
  organRowPressed: {
    backgroundColor: COLORS.stoneHeader,
  },
  organRowLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    flexShrink: 1,
  },
  rowCode: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkFaint,
  },
  organRowTextWrap: {
    flexShrink: 1,
  },
  rowOrganName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  rowOrganSystem: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  organRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  rowStatusLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  impactMetaRow: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  impactBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  impactSquare: {
    width: 10,
    height: 10,
  },
  impactLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    flexShrink: 1,
  },
  impactScore: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
  },
  bioBlock: {
    marginTop: 12,
  },
  explanationBlock: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    backgroundColor: COLORS.stoneHeader,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
  },
  explanationText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.ink,
    marginTop: 5,
  },
  factorsBlock: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  emptyFactors: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.inkMuted,
  },
  factorRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    paddingVertical: 9,
  },
  factorDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
  },
  factorIndex: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkFaint,
  },
  factorText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.ink,
    flex: 1,
  },
  nutritionSnapshotBlock: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    backgroundColor: COLORS.stoneHeader,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  nutritionSnapshotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  nutritionLinkText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.forest,
  },
  nutritionSnapshotBody: {
    marginTop: 6,
    gap: 4,
  },
  nutritionMacroLine: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  nutritionKcalBold: {
    fontFamily: FONTS.sansSemiBold,
  },
  nutritionStatusMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  nutritionMetaTag: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    letterSpacing: 0.7,
    color: COLORS.inkMuted,
  },
  nutritionWarningText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  nutritionFallbackText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.inkMuted,
    marginTop: 6,
  },
});
