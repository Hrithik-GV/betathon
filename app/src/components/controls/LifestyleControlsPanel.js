import { useNavigation } from '@react-navigation/native';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  Check,
  Footprints,
  Loader2,
  RotateCcw,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLifestyle } from '../../hooks/useLifestyle';
import { useNutrition } from '../../hooks/useNutrition';
import { useStepCounter } from '../../hooks/useStepCounter';
import { saveDailyLifestyle } from '../../services/nutritionService';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import {
  ALCOHOL_OPTIONS,
  HABIT_PRESETS,
  SLEEP_QUALITY_OPTIONS,
  SLIDER_CONTROLS,
  SMOKING_OPTIONS,
  STRESS_LEVEL_OPTIONS,
} from '../../utils/habitPresets';
import { SpinningIcon } from '../common/SpinningIcon';
import { HabitSlider } from './HabitSlider';
import { SegmentedField } from './SegmentedField';
import { SelectField } from './SelectField';

export function LifestyleControlsPanel({ onAfterAnalyze }) {
  const {
    habits,
    draftNumbers,
    validation,
    activePresetId,
    dataMode,
    backendConnected,
    isAnalyzing,
    analysisError,
    hasPendingChanges,
    updateHabit,
    updateNumericDraft,
    commitNumericDraft,
    applyPreset,
    resetLifestyle,
    analyzeLifestyle,
    retryBackendAnalysis,
    switchToDemoMode,
    clearAnalysisError,
  } = useLifestyle();

  const sliderByKey = Object.fromEntries(SLIDER_CONTROLS.map((c) => [c.key, c]));
  const stepCounter = useStepCounter();
  const navigation = useNavigation();
  const { entries, totals, selectedDate } = useNutrition();
  const [isSavingDaily, setIsSavingDaily] = useState(false);
  const [dailySaveNotice, setDailySaveNotice] = useState(null);

  const handleSaveDailyRecord = async () => {
    setIsSavingDaily(true);
    setDailySaveNotice(null);
    try {
      const saved = await saveDailyLifestyle({
        date: selectedDate,
        sleep_hours: Number(habits.sleep_hours),
        sleep_quality: habits.sleep_quality || 'good',
        water_intake_liters: Number(habits.water_intake_liters),
        exercise_minutes: Math.round(Number(habits.exercise_minutes)),
        stress_level: String(habits.stress_level),
        sitting_hours: Number(habits.sitting_hours ?? 6),
        screen_time_hours: Number(habits.screen_time_hours),
        smoking: Boolean(habits.smoking),
        alcohol_consumption: String(habits.alcohol_consumption),
      });
      setDailySaveNotice(`Saved for ${saved.date} (rev ${saved.revision})`);
    } catch (err) {
      setDailySaveNotice(err?.message || 'Unable to save daily lifestyle record.');
    } finally {
      setIsSavingDaily(false);
    }
  };

  const handleAnalyze = async () => {
    const ok = await analyzeLifestyle();
    if (ok && typeof onAfterAnalyze === 'function') {
      onAfterAnalyze();
    }
  };

  return (
    <View style={styles.panel}>
      {/* Panel Header */}
      <View style={styles.panelHeader}>
        <View style={styles.headerTopRow}>
          <Text style={styles.eyebrow}>01 / HABIT PARAMETERS</Text>
          <Text
            style={[
              styles.syncStatus,
              {
                color: isAnalyzing
                  ? COLORS.forest
                  : hasPendingChanges
                    ? COLORS.rust
                    : COLORS.inkFaint,
              },
            ]}
          >
            {isAnalyzing ? 'ANALYZING…' : hasPendingChanges ? 'MODIFIED' : 'SYNCED'}
          </Text>
        </View>
        <Text style={styles.panelTitle}>Daily Lifestyle Inputs</Text>
      </View>

      {/* Reference Profiles */}
      <View style={styles.presetsSection}>
        <Text style={styles.presetsHeading}>REFERENCE PROFILES</Text>
        <View style={styles.presetsGrid}>
          {HABIT_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <Pressable
                key={preset.id}
                disabled={isAnalyzing}
                onPress={() => applyPreset(preset.id)}
                style={({ pressed }) => [
                  styles.presetBtn,
                  isActive ? styles.presetBtnActive : styles.presetBtnInactive,
                  pressed && !isActive && styles.presetBtnPressed,
                  isAnalyzing && styles.disabled,
                ]}
              >
                <Text
                  style={[
                    styles.presetCode,
                    { color: isActive ? 'rgba(231, 229, 223, 0.75)' : COLORS.inkFaint },
                  ]}
                >
                  {preset.code}
                </Text>
                <Text
                  style={[
                    styles.presetLabel,
                    { color: isActive ? COLORS.ivory : COLORS.ink },
                  ]}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Schema-Aligned Lifestyle Inputs + Nutrition Link */}
      <View style={styles.inputsContainer}>
        <HabitSlider
          control={sliderByKey.sleep_hours}
          value={habits.sleep_hours}
          draftValue={draftNumbers.sleep_hours}
          error={validation.fieldErrors.sleep_hours}
          disabled={isAnalyzing}
          onSliderChange={updateHabit}
          onNumericInput={updateNumericDraft}
          onNumericBlur={commitNumericDraft}
        />

        <SelectField
          index="01B"
          label="Sleep Quality"
          options={SLEEP_QUALITY_OPTIONS}
          value={habits.sleep_quality || 'good'}
          error={validation.fieldErrors.sleep_quality}
          disabled={isAnalyzing}
          onChange={(val) => updateHabit('sleep_quality', val)}
        />

        <HabitSlider
          control={sliderByKey.water_intake_liters}
          value={habits.water_intake_liters}
          draftValue={draftNumbers.water_intake_liters}
          error={validation.fieldErrors.water_intake_liters}
          disabled={isAnalyzing}
          onSliderChange={updateHabit}
          onNumericInput={updateNumericDraft}
          onNumericBlur={commitNumericDraft}
        />

        <HabitSlider
          control={sliderByKey.exercise_minutes}
          value={habits.exercise_minutes}
          draftValue={draftNumbers.exercise_minutes}
          error={validation.fieldErrors.exercise_minutes}
          disabled={isAnalyzing}
          onSliderChange={updateHabit}
          onNumericInput={updateNumericDraft}
          onNumericBlur={commitNumericDraft}
        />

        {/* Optional Native Step Counter (Expo Sensors) -> maps to existing exercise_minutes */}
        <View style={styles.stepSensorBox}>
          <View style={styles.stepTopRow}>
            <View style={styles.stepTitleRow}>
              <Footprints size={12} color={COLORS.inkMuted} />
              <Text style={styles.stepTitle}>DEVICE STEP SENSOR (OPTIONAL)</Text>
            </View>
            {stepCounter.status === 'active' ? (
              <Pressable onPress={stepCounter.disable} style={styles.stepLinkBtn}>
                <Text style={styles.stepLinkText}>Stop</Text>
              </Pressable>
            ) : (
              <Pressable
                disabled={isAnalyzing || stepCounter.status === 'requesting'}
                onPress={stepCounter.enable}
                style={styles.stepActionBtn}
              >
                <Text style={styles.stepActionText}>
                  {stepCounter.status === 'requesting' ? 'Checking…' : 'Sync Steps'}
                </Text>
              </Pressable>
            )}
          </View>

          {stepCounter.status === 'active' ? (
            <View style={styles.stepActiveRow}>
              <Text style={styles.stepMetric}>
                {stepCounter.steps.toLocaleString()} steps · ~{stepCounter.estimatedMinutes} min est.
              </Text>
              <Pressable
                disabled={isAnalyzing}
                onPress={() => updateHabit('exercise_minutes', stepCounter.estimatedMinutes)}
                style={styles.stepApplyBtn}
              >
                <Text style={styles.stepApplyText}>Apply to Activity</Text>
              </Pressable>
            </View>
          ) : null}

          <Text style={styles.stepNote}>
            {stepCounter.statusNote ||
              'Educational estimate (~100 steps ≈ 1 active min). Does not modify backend schema.'}
          </Text>
        </View>

        <SegmentedField
          index="04"
          label="Stress Level"
          options={STRESS_LEVEL_OPTIONS}
          value={habits.stress_level}
          error={validation.fieldErrors.stress_level}
          disabled={isAnalyzing}
          onChange={(val) => updateHabit('stress_level', val)}
        />

        <HabitSlider
          control={sliderByKey.screen_time_hours}
          value={habits.screen_time_hours}
          draftValue={draftNumbers.screen_time_hours}
          error={validation.fieldErrors.screen_time_hours}
          disabled={isAnalyzing}
          onSliderChange={updateHabit}
          onNumericInput={updateNumericDraft}
          onNumericBlur={commitNumericDraft}
        />

        {sliderByKey.sitting_hours ? (
          <HabitSlider
            control={sliderByKey.sitting_hours}
            value={habits.sitting_hours ?? 6}
            draftValue={draftNumbers.sitting_hours}
            error={validation.fieldErrors.sitting_hours}
            disabled={isAnalyzing}
            onSliderChange={updateHabit}
            onNumericInput={updateNumericDraft}
            onNumericBlur={commitNumericDraft}
          />
        ) : null}

        <SegmentedField
          index="07"
          label="Smoking Habits"
          options={SMOKING_OPTIONS}
          value={habits.smoking}
          error={validation.fieldErrors.smoking}
          disabled={isAnalyzing}
          onChange={(val) => updateHabit('smoking', val)}
        />

        <SelectField
          index="08"
          label="Alcohol Consumption"
          options={ALCOHOL_OPTIONS}
          value={habits.alcohol_consumption}
          error={validation.fieldErrors.alcohol_consumption}
          disabled={isAnalyzing}
          onChange={(val) => updateHabit('alcohol_consumption', val)}
        />

        {/* 09 Nutrition Module Link */}
        <View style={styles.nutritionModuleCard}>
          <View style={styles.nutritionModuleHeader}>
            <View style={styles.nutritionTitleRow}>
              <Text style={styles.nutritionIndex}>09</Text>
              <Text style={styles.nutritionLabel}>Nutrition Intake</Text>
            </View>
            <Text style={styles.nutritionKcal}>
              {entries.length > 0
                ? totals.calories !== null
                  ? `${totals.calories} kcal`
                  : 'N/A kcal'
                : 'Not logged'}
            </Text>
          </View>
          <Text style={styles.nutritionCaption}>
            {entries.length > 0
              ? `${entries.length} food ${entries.length === 1 ? 'item' : 'items'} logged (${totals.protein_g ?? 'N/A'}g P · ${totals.carbs_g ?? 'N/A'}g C · ${totals.fats_g ?? 'N/A'}g F).`
              : 'Track meals and packaged foods inside the Nutrition module.'}
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Nutrition')}
            style={({ pressed }) => [
              styles.openNutritionBtn,
              pressed && styles.resetBtnPressed,
            ]}
          >
            <Text style={styles.openNutritionBtnText}>Open Nutrition Tracker</Text>
            <ArrowRight size={12} color={COLORS.ink} />
          </Pressable>
        </View>
      </View>

      {/* Validation / API Error Banner with Retry & Demo Fallback */}
      {validation.formErrors.length > 0 || analysisError ? (
        <View accessibilityRole="alert" style={styles.errorBanner}>
          <AlertCircle size={14} color={COLORS.rust} style={styles.errorIcon} />
          <View style={styles.errorContent}>
            {validation.formErrors.map((msg) => (
              <Text key={msg} style={styles.errorMsg}>
                {msg}
              </Text>
            ))}
            {analysisError ? <Text style={styles.errorMsg}>{analysisError}</Text> : null}

            {analysisError ? (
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
                <Pressable onPress={clearAnalysisError}>
                  <Text style={styles.dismissText}>Dismiss</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Action Footer */}
      <View style={styles.actionFooter}>
        <Pressable
          disabled={isAnalyzing}
          onPress={() => updateHabit('is_what_if', !habits.is_what_if)}
          style={styles.whatIfCheckRow}
        >
          <View
            style={[
              styles.checkboxBox,
              habits.is_what_if && styles.checkboxBoxChecked,
            ]}
          >
            {habits.is_what_if ? <Check size={11} color={COLORS.ivory} /> : null}
          </View>
          <Text style={styles.whatIfCheckLabel}>
            What-If Simulation (hypothetical — not saved to history)
          </Text>
        </Pressable>

        <View style={styles.actionRow}>
          <Pressable
            disabled={!validation.isValid || isAnalyzing}
            onPress={handleAnalyze}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.submitBtn,
              pressed && styles.submitBtnPressed,
              (!validation.isValid || isAnalyzing) && styles.submitBtnDisabled,
            ]}
          >
            {isAnalyzing ? (
              <SpinningIcon active>
                <Loader2 size={14} color={COLORS.ivory} />
              </SpinningIcon>
            ) : null}
            <Text style={styles.submitBtnText}>
              {isAnalyzing ? 'Analyzing…' : 'Analyze'}
            </Text>
          </Pressable>

          <Pressable
            disabled={!validation.isValid || isAnalyzing || isSavingDaily}
            onPress={handleSaveDailyRecord}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.saveDayBtn,
              pressed && styles.resetBtnPressed,
              (!validation.isValid || isAnalyzing || isSavingDaily) && styles.disabled,
            ]}
          >
            <BookmarkCheck size={13} color={COLORS.forest} />
            <Text style={styles.saveDayBtnText}>
              {isSavingDaily ? 'Saving…' : 'Save Day'}
            </Text>
          </Pressable>

          <Pressable
            disabled={isAnalyzing}
            onPress={resetLifestyle}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.resetBtn,
              pressed && styles.resetBtnPressed,
              isAnalyzing && styles.disabled,
            ]}
          >
            <RotateCcw size={13} color={COLORS.ink} />
            <Text style={styles.resetBtnText}>Reset</Text>
          </Pressable>
        </View>

        {dailySaveNotice ? (
          <Text style={styles.dailySaveNotice}>{dailySaveNotice}</Text>
        ) : null}

        <Text style={styles.helperCaption}>
          {isAnalyzing
            ? 'Submitting validated inputs to FastAPI endpoint…'
            : hasPendingChanges
              ? 'Parameters modified. Submit Analyze to update results.'
              : dataMode === 'backend' && backendConnected
                ? 'Connected to FastAPI backend (/api/lifestyle/analyze).'
                : 'Demo Mode active (backend offline). Tap Analyze to retry backend or update demo.'}
        </Text>
      </View>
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: COLORS.inkMuted,
  },
  syncStatus: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    letterSpacing: 0.9,
  },
  panelTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 23,
    lineHeight: 28,
    color: COLORS.ink,
    marginTop: 4,
  },
  presetsSection: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    backgroundColor: COLORS.stonePanel,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  presetsHeading: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.3,
    color: COLORS.inkMuted,
    marginBottom: SPACING.sm,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetBtn: {
    width: '48.8%',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  presetBtnActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  presetBtnInactive: {
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  presetBtnPressed: {
    borderColor: COLORS.ruleHover,
  },
  presetCode: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  presetLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    marginTop: 2,
  },
  inputsContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 4,
  },
  errorBanner: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.rustBorder,
    backgroundColor: COLORS.rustSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  errorIcon: {
    marginTop: 2,
  },
  errorContent: {
    flex: 1,
    gap: 6,
  },
  errorMsg: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    lineHeight: 15,
    color: COLORS.rust,
  },
  errorActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  retryBtn: {
    borderWidth: 1,
    borderColor: COLORS.rust,
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  demoBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.ink,
  },
  dismissText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 10.5,
    color: COLORS.rust,
    textDecorationLine: 'underline',
  },
  actionFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
    backgroundColor: COLORS.stonePanel,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  submitBtnPressed: {
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
  },
  submitBtnDisabled: {
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.disabledBg,
  },
  submitBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.ivory,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  resetBtnPressed: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.stone,
  },
  resetBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  helperCaption: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.inkMuted,
    marginTop: 8,
  },
  disabled: {
    opacity: 0.5,
  },
  stepSensorBox: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ruleSubtle,
    backgroundColor: COLORS.stoneHeader,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 5,
  },
  stepTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepTitle: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
  },
  stepActionBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  stepActionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ink,
  },
  stepLinkBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  stepLinkText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.rust,
    textDecorationLine: 'underline',
  },
  stepActiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 2,
  },
  stepMetric: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.forest,
    fontVariant: ['tabular-nums'],
  },
  stepApplyBtn: {
    borderWidth: 1,
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  stepApplyText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ivory,
  },
  stepNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.inkMuted,
  },
  nutritionModuleCard: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
    paddingVertical: 14,
  },
  nutritionModuleHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  nutritionTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  nutritionIndex: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkFaint,
  },
  nutritionLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  nutritionKcal: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  nutritionCaption: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.inkMuted,
    marginTop: 4,
  },
  openNutritionBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.stonePanel,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  openNutritionBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  whatIfCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  checkboxBox: {
    width: 16,
    height: 16,
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.ivory,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
  },
  whatIfCheckLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.ink,
    flex: 1,
  },
  saveDayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  saveDayBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.forest,
  },
  dailySaveNotice: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: COLORS.forest,
    marginTop: 8,
  },
});
