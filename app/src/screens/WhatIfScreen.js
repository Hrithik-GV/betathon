import { Copy, Loader2, Play, Sparkles } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpinningIcon } from '../components/common/SpinningIcon';
import { HabitSlider } from '../components/controls/HabitSlider';
import { SegmentedField } from '../components/controls/SegmentedField';
import { SelectField } from '../components/controls/SelectField';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { HumanViewport } from '../components/viewport/HumanViewport';
import { useLifestyle } from '../hooks/useLifestyle';
import { useNutrition } from '../hooks/useNutrition';
import { fetchBackendLifestyleAnalysis } from '../services/analysisService';
import { runMockLifestyleAnalysis } from '../services/mockAnalysisService';
import { COLORS, FONTS, SPACING } from '../theme/tokens';
import { getImpactMeta } from '../utils/formatters';
import {
  ALCOHOL_OPTIONS,
  SLEEP_QUALITY_OPTIONS,
  SLIDER_CONTROLS,
  SMOKING_OPTIONS,
  STRESS_LEVEL_OPTIONS,
} from '../utils/habitPresets';
import { STANDARD_ORGAN_IDS } from '../utils/lifestyleValidation';

export function WhatIfScreen() {
  const scrollRef = useRef(null);
  const { habits, analysis, backendConnected } = useLifestyle();
  const { selectedDate } = useNutrition();

  const [whatIfHabits, setWhatIfHabits] = useState(() => ({
    ...habits,
    is_what_if: true,
  }));
  const [whatIfAnalysis, setWhatIfAnalysis] = useState(analysis);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simError, setSimError] = useState(null);
  const [comparedOrganId, setComparedOrganId] = useState(null);
  const [viewMode, setViewMode] = useState('whatif'); // 'whatif' | 'current' | 'split'

  const sliderByKey = useMemo(
    () => Object.fromEntries(SLIDER_CONTROLS.map((c) => [c.key, c])),
    []
  );

  const handleInteractionChange = useCallback((active) => {
    scrollRef.current?.setNativeProps({ scrollEnabled: !active });
  }, []);

  const runWhatIfSimulation = useCallback(
    async (targetHabits) => {
      setIsSimulating(true);
      setSimError(null);
      const payloadHabits = { ...targetHabits, is_what_if: true };

      try {
        if (backendConnected !== false) {
          const result = await fetchBackendLifestyleAnalysis(payloadHabits, {
            nutritionDate: selectedDate,
          });
          setWhatIfAnalysis(result);
        } else {
          const demo = await runMockLifestyleAnalysis(payloadHabits, { immediate: true });
          setWhatIfAnalysis(demo);
        }
      } catch {
        try {
          const demo = await runMockLifestyleAnalysis(payloadHabits, { immediate: true });
          setWhatIfAnalysis(demo);
        } catch (err) {
          setSimError(err?.message || 'Unable to run What-If simulation.');
        }
      } finally {
        setIsSimulating(false);
      }
    },
    [backendConnected, selectedDate]
  );

  useEffect(() => {
    if (!whatIfAnalysis && analysis) {
      setWhatIfAnalysis(analysis);
    }
  }, [analysis, whatIfAnalysis]);

  const updateWhatIfField = (key, value) => {
    setWhatIfHabits((prev) => ({ ...prev, [key]: value, is_what_if: true }));
  };

  const handleCopyCurrent = () => {
    const next = { ...habits, is_what_if: true };
    setWhatIfHabits(next);
    runWhatIfSimulation(next);
  };

  const handleOptimalPreset = () => {
    const optimal = {
      sleep_hours: 8.0,
      sleep_quality: 'excellent',
      water_intake_liters: 2.5,
      exercise_minutes: 45,
      stress_level: 'low',
      sitting_hours: 5.0,
      screen_time_hours: 3.5,
      smoking: false,
      alcohol_consumption: 'none',
      is_what_if: true,
    };
    setWhatIfHabits(optimal);
    runWhatIfSimulation(optimal);
  };

  const currentScore = analysis?.overall_score ?? 0;
  const whatIfScore = whatIfAnalysis?.overall_score ?? currentScore;
  const scoreDelta = whatIfScore - currentScore;

  return (
    <ScreenLayout scrollRef={scrollRef} withKeyboardAvoiding>
      {/* Masthead */}
      <View style={styles.masthead}>
        <Text style={styles.eyebrow}>
          HYPOTHETICAL DIGITAL TWIN COMPARISON · NOT SAVED TO HISTORY
        </Text>
        <Text style={styles.pageTitle}>What-If Body Simulator</Text>

        <View style={styles.actionBar}>
          <Pressable
            disabled={isSimulating}
            onPress={handleCopyCurrent}
            style={[styles.secondaryBtn, isSimulating && styles.disabled]}
          >
            <Copy size={12} color={COLORS.ink} />
            <Text style={styles.secondaryBtnText}>Reset to Current</Text>
          </Pressable>

          <Pressable
            disabled={isSimulating}
            onPress={handleOptimalPreset}
            style={[styles.optimalBtn, isSimulating && styles.disabled]}
          >
            <Sparkles size={12} color={COLORS.forest} />
            <Text style={styles.optimalBtnText}>Optimal Habits</Text>
          </Pressable>

          <Pressable
            disabled={isSimulating}
            onPress={() => runWhatIfSimulation(whatIfHabits)}
            style={[styles.simulateBtn, isSimulating && styles.disabled]}
          >
            {isSimulating ? (
              <SpinningIcon active>
                <Loader2 size={13} color={COLORS.ivory} />
              </SpinningIcon>
            ) : (
              <Play size={13} color={COLORS.ivory} />
            )}
            <Text style={styles.simulateBtnText}>
              {isSimulating ? 'Simulating…' : 'Simulate What-If Body'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Score Delta Banner */}
      <View style={styles.deltaBanner}>
        <View style={styles.deltaCell}>
          <Text style={styles.deltaLabel}>CURRENT SCORE</Text>
          <Text style={styles.deltaScore}>
            {currentScore}
            <Text style={styles.deltaDenom}>/100</Text>
          </Text>
        </View>

        <View style={[styles.deltaCell, styles.deltaBorder]}>
          <Text style={styles.deltaLabel}>WHAT-IF SCORE</Text>
          <Text style={styles.deltaScore}>
            {whatIfScore}
            <Text style={styles.deltaDenom}>/100</Text>
          </Text>
        </View>

        <View style={[styles.deltaCell, styles.deltaBorder, styles.deltaHighlight]}>
          <Text style={styles.deltaLabel}>DIFFERENCE</Text>
          <Text
            style={[
              styles.deltaScore,
              {
                color:
                  scoreDelta > 0
                    ? COLORS.forest
                    : scoreDelta < 0
                      ? COLORS.rust
                      : COLORS.inkMuted,
              },
            ]}
          >
            {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta}
            <Text style={styles.deltaDenom}> pts</Text>
          </Text>
        </View>
      </View>

      {simError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{simError}</Text>
        </View>
      ) : null}

      {/* 3D Viewport Switcher & Comparison */}
      <View style={styles.modeSwitchRow}>
        {[
          { id: 'whatif', label: 'What-If Body' },
          { id: 'current', label: 'Current Body' },
          { id: 'split', label: 'Compare Both' },
        ].map((mode, idx) => {
          const active = viewMode === mode.id;
          return (
            <Pressable
              key={mode.id}
              onPress={() => setViewMode(mode.id)}
              style={[
                styles.modeTab,
                idx > 0 && { borderLeftWidth: 1, borderLeftColor: COLORS.ruleMid },
                active && styles.modeTabActive,
              ]}
            >
              <Text style={[styles.modeTabText, active && styles.modeTabTextActive]}>
                {mode.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {(viewMode === 'current' || viewMode === 'split') ? (
        <HumanViewport
          onInteractionChange={handleInteractionChange}
          overrideAnalysis={analysis}
          overrideIsAnalyzing={false}
          titleLabel="Current Body"
          figCode="CURRENT"
          compact
          syncedOrganId={comparedOrganId}
          onSelectOrganExternal={setComparedOrganId}
        />
      ) : null}

      {(viewMode === 'whatif' || viewMode === 'split') ? (
        <HumanViewport
          onInteractionChange={handleInteractionChange}
          overrideAnalysis={whatIfAnalysis}
          overrideIsAnalyzing={isSimulating}
          titleLabel="What-If Body"
          figCode="WHAT-IF"
          compact
          syncedOrganId={comparedOrganId}
          onSelectOrganExternal={setComparedOrganId}
        />
      ) : null}

      {/* Organ Impact Delta Table */}
      <View style={styles.sectionPanel}>
        <View style={styles.sectionHeader}>
          <Text style={styles.eyebrow}>ORGAN IMPACT DELTA</Text>
          <Text style={styles.sectionTitle}>Current vs. What-If Organ States</Text>
        </View>

        <View>
          {STANDARD_ORGAN_IDS.map((organId, idx) => {
            const cur = analysis?.organs?.[organId];
            const sim = whatIfAnalysis?.organs?.[organId];
            const curScore = cur?.impact_score ?? 0;
            const simScore = sim?.impact_score ?? 0;
            const delta = simScore - curScore;
            const curMeta = getImpactMeta(cur?.status || 'normal');
            const simMeta = getImpactMeta(sim?.status || 'normal');
            const isSelected = comparedOrganId === organId;

            return (
              <Pressable
                key={organId}
                onPress={() => setComparedOrganId(isSelected ? null : organId)}
                style={[
                  styles.organDeltaRow,
                  idx > 0 && styles.rowDivider,
                  isSelected && styles.organDeltaSelected,
                ]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.organName}>{cur?.fullName || organId}</Text>
                  <Text style={styles.organReasons}>
                    {sim?.reasons?.length
                      ? sim.reasons.join(' · ')
                      : 'No lifestyle alerts triggered'}
                  </Text>
                </View>

                <View style={styles.organScores}>
                  <View style={styles.scoreCol}>
                    <Text style={styles.miniColLabel}>CUR</Text>
                    <Text style={[styles.colVal, { color: curMeta.hex }]}>{curScore}</Text>
                  </View>
                  <View style={styles.scoreCol}>
                    <Text style={styles.miniColLabel}>W-IF</Text>
                    <Text style={[styles.colVal, { color: simMeta.hex }]}>{simScore}</Text>
                  </View>
                  <View style={styles.scoreCol}>
                    <Text style={styles.miniColLabel}>DELTA</Text>
                    <Text
                      style={[
                        styles.colVal,
                        {
                          color:
                            delta < 0
                              ? COLORS.forest
                              : delta > 0
                                ? COLORS.rust
                                : COLORS.inkFaint,
                        },
                      ]}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Hypothetical Habit Sliders */}
      <View style={styles.sectionPanel}>
        <View style={styles.sectionHeader}>
          <Text style={styles.eyebrow}>HYPOTHETICAL PARAMETERS</Text>
          <Text style={styles.sectionTitle}>Adjust What-If Habits</Text>
        </View>

        <View style={styles.controlsInner}>
          <HabitSlider
            control={sliderByKey.sleep_hours}
            value={whatIfHabits.sleep_hours}
            disabled={isSimulating}
            onSliderChange={updateWhatIfField}
            onNumericInput={updateWhatIfField}
            onNumericBlur={() => {}}
          />
          <SelectField
            index="01B"
            label="Sleep Quality"
            options={SLEEP_QUALITY_OPTIONS}
            value={whatIfHabits.sleep_quality || 'good'}
            disabled={isSimulating}
            onChange={(val) => updateWhatIfField('sleep_quality', val)}
          />
          <HabitSlider
            control={sliderByKey.water_intake_liters}
            value={whatIfHabits.water_intake_liters}
            disabled={isSimulating}
            onSliderChange={updateWhatIfField}
            onNumericInput={updateWhatIfField}
            onNumericBlur={() => {}}
          />
          <HabitSlider
            control={sliderByKey.exercise_minutes}
            value={whatIfHabits.exercise_minutes}
            disabled={isSimulating}
            onSliderChange={updateWhatIfField}
            onNumericInput={updateWhatIfField}
            onNumericBlur={() => {}}
          />
          <HabitSlider
            control={sliderByKey.screen_time_hours}
            value={whatIfHabits.screen_time_hours}
            disabled={isSimulating}
            onSliderChange={updateWhatIfField}
            onNumericInput={updateWhatIfField}
            onNumericBlur={() => {}}
          />
          {sliderByKey.sitting_hours ? (
            <HabitSlider
              control={sliderByKey.sitting_hours}
              value={whatIfHabits.sitting_hours ?? 6}
              disabled={isSimulating}
              onSliderChange={updateWhatIfField}
              onNumericInput={updateWhatIfField}
              onNumericBlur={() => {}}
            />
          ) : null}
          <SegmentedField
            index="07"
            label="Stress Level"
            options={STRESS_LEVEL_OPTIONS}
            value={whatIfHabits.stress_level}
            disabled={isSimulating}
            onChange={(val) => updateWhatIfField('stress_level', val)}
          />
          <SegmentedField
            index="08"
            label="Smoking Habits"
            options={SMOKING_OPTIONS}
            value={whatIfHabits.smoking}
            disabled={isSimulating}
            onChange={(val) => updateWhatIfField('smoking', val)}
          />
          <SelectField
            index="09"
            label="Alcohol Consumption"
            options={ALCOHOL_OPTIONS}
            value={whatIfHabits.alcohol_consumption}
            disabled={isSimulating}
            onChange={(val) => updateWhatIfField('alcohol_consumption', val)}
          />
        </View>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  masthead: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: SPACING.lg,
    gap: 8,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.3,
    color: COLORS.inkMuted,
  },
  pageTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 25,
    lineHeight: 30,
    color: COLORS.ink,
  },
  actionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  secondaryBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  optimalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  optimalBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.forest,
  },
  simulateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  simulateBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ivory,
  },
  deltaBanner: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  deltaCell: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
  },
  deltaBorder: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.ruleDivider,
  },
  deltaHighlight: {
    backgroundColor: COLORS.stoneHeader,
  },
  deltaLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 1.0,
    color: COLORS.inkMuted,
  },
  deltaScore: {
    fontFamily: FONTS.serifRegular,
    fontSize: 25,
    color: COLORS.ink,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  deltaDenom: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.inkFaint,
  },
  errorBanner: {
    borderWidth: 1,
    borderColor: COLORS.rustBorder,
    backgroundColor: COLORS.rustSoft,
    padding: 10,
  },
  errorText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.rust,
  },
  modeSwitchRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: COLORS.ink,
  },
  modeTabText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  modeTabTextActive: {
    color: COLORS.ivory,
  },
  sectionPanel: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  sectionHeader: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: 2,
  },
  sectionTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 20,
    color: COLORS.ink,
  },
  organDeltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
  },
  organDeltaSelected: {
    backgroundColor: COLORS.stone,
  },
  organName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ink,
    textTransform: 'capitalize',
  },
  organReasons: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  organScores: {
    flexDirection: 'row',
    gap: 12,
  },
  scoreCol: {
    alignItems: 'flex-end',
    minWidth: 34,
  },
  miniColLabel: {
    fontFamily: FONTS.mono,
    fontSize: 8.5,
    color: COLORS.inkFaint,
  },
  colVal: {
    fontFamily: FONTS.mono,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  controlsInner: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 4,
  },
  disabled: {
    opacity: 0.5,
  },
});
