import { AlertCircle, ArrowRight, BookmarkCheck, Loader2, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLifestyle } from '../../hooks/useLifestyle';
import { useNutrition } from '../../hooks/useNutrition';
import { saveDailyLifestyle } from '../../services/nutritionService';
import {
  ALCOHOL_OPTIONS,
  HABIT_PRESETS,
  SLEEP_QUALITY_OPTIONS,
  SLIDER_CONTROLS,
  SMOKING_OPTIONS,
  STRESS_LEVEL_OPTIONS,
} from '../../utilities/habitPresets';
import { HabitSlider } from './HabitSlider';
import { SegmentedField } from './SegmentedField';
import { SelectField } from './SelectField';

export function LifestyleControlsPanel() {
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

  const { entries, totals, selectedDate } = useNutrition();
  const [isSavingDaily, setIsSavingDaily] = useState(false);
  const [dailySaveNotice, setDailySaveNotice] = useState(null);

  const sliderByKey = Object.fromEntries(SLIDER_CONTROLS.map((c) => [c.key, c]));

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

  const handleSubmit = (e) => {
    e.preventDefault();
    analyzeLifestyle();
  };

  return (
    <aside
      aria-label="Lifestyle Parameters"
      className="flex flex-col border border-[#202420]/15 bg-[#F5F3ED]"
    >
      {/* Panel Header */}
      <div className="border-b border-[#202420]/15 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            Lifestyle
          </span>
          <span
            aria-live="polite"
            className={`font-mono text-[10px] uppercase tracking-wider ${
              isAnalyzing
                ? 'text-[#48634D]'
                : hasPendingChanges
                  ? 'text-[#B84F38]'
                  : 'text-[#7E827D]'
            }`}
          >
            {isAnalyzing ? 'Analyzing…' : hasPendingChanges ? 'Modified' : 'Synced'}
          </span>
        </div>
        <h2 className="mt-1 font-serif text-xl font-normal text-[#202420]">
          Daily habits
        </h2>
      </div>

      {/* Reference Profiles */}
      <details className="bv-details">
        <summary>Reference profiles</summary>
      <div className="border-b border-[#202420]/15 bg-[#E7E5DF]/50 px-4 py-3">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
          Reference Profiles
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {HABIT_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => applyPreset(preset.id)}
                className={`border px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#202420] disabled:cursor-not-allowed disabled:opacity-50 ${
                  isActive
                    ? 'border-[#202420] bg-[#202420] text-[#F5F3ED]'
                    : 'border-[#202420]/15 bg-[#F5F3ED] text-[#202420] hover:border-[#202420]/45'
                }`}
              >
                <div
                  className={`font-mono text-[9px] uppercase tracking-wider ${
                    isActive ? 'text-[#E7E5DF]/75' : 'text-[#7E827D]'
                  }`}
                >
                  {preset.code}
                </div>
                <div className="mt-0.5 text-[11px] font-medium leading-tight">
                  {preset.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      </details>
      {/* Lifestyle Parameters + Nutrition Module Link */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col">
        <div className="px-4 py-1">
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
            id="habit-sleep-quality"
            index="01B"
            label="Sleep Quality"
            options={SLEEP_QUALITY_OPTIONS}
            value={habits.sleep_quality || 'good'}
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

          <SegmentedField
            id="habit-stress"
            index="04"
            label="Stress Level"
            options={STRESS_LEVEL_OPTIONS}
            value={habits.stress_level}
            error={validation.fieldErrors.stress_level}
            disabled={isAnalyzing}
            onChange={(val) => updateHabit('stress_level', val)}
          />

          <details className="bv-details">
            <summary>More lifestyle inputs</summary>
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

          {sliderByKey.sitting_hours && (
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
          )}

          <SegmentedField
            id="habit-smoking"
            index="06"
            label="Smoking Habits"
            options={SMOKING_OPTIONS}
            value={habits.smoking}
            error={validation.fieldErrors.smoking}
            disabled={isAnalyzing}
            onChange={(val) => updateHabit('smoking', val)}
          />

          <SelectField
            id="habit-alcohol"
            index="07"
            label="Alcohol Consumption"
            options={ALCOHOL_OPTIONS}
            value={habits.alcohol_consumption}
            error={validation.fieldErrors.alcohol_consumption}
            disabled={isAnalyzing}
            onChange={(val) => updateHabit('alcohol_consumption', val)}
          />

          </details>
          {/* 08 Nutrition Module Link */}
          <div className="border-t border-[#202420]/10 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="flex items-baseline gap-2 text-xs font-medium text-[#202420]">
                <span className="font-mono text-[10px] text-[#7E827D]">08</span>
                <span>Nutrition Intake</span>
              </span>
              <span className="tabular-nums text-xs font-semibold text-[#202420]">
                {entries.length > 0
                  ? totals.calories !== null
                    ? `${totals.calories} kcal`
                    : 'N/A kcal'
                  : 'Not logged'}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[#595E59]">
              {entries.length > 0
                ? `${entries.length} food ${entries.length === 1 ? 'item' : 'items'} logged (${totals.protein_g ?? 'N/A'}g P · ${totals.carbs_g ?? 'N/A'}g C · ${totals.fats_g ?? 'N/A'}g F).`
                : 'Track meals and packaged foods inside the Nutrition module.'}
            </p>
            <Link
              to="/nutrition"
              className="mt-2 inline-flex items-center gap-1.5 border border-[#202420]/25 bg-[#E7E5DF]/60 px-2.5 py-1 text-[11px] font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF]"
            >
              <span>Open Nutrition Tracker</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Validation / API Error Banner with Retry & Demo Fallback */}
        {(validation.formErrors.length > 0 || analysisError) && (
          <div
            role="alert"
            className="mx-4 mb-3 border border-[#B84F38]/50 bg-[#B84F38]/8 px-3 py-2.5 text-[11px] text-[#B84F38]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <div className="flex-1 space-y-1.5">
                {validation.formErrors.map((msg) => (
                  <p key={msg}>{msg}</p>
                ))}
                {analysisError && <p>{analysisError}</p>}

                {analysisError && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={retryBackendAnalysis}
                      className="border border-[#B84F38] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#B84F38] hover:bg-[#B84F38] hover:text-[#F5F3ED]"
                    >
                      Retry Backend
                    </button>
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={switchToDemoMode}
                      className="border border-[#202420]/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#202420] hover:bg-[#E7E5DF]"
                    >
                      Use Demo Mode
                    </button>
                    <button
                      type="button"
                      onClick={clearAnalysisError}
                      className="text-[10px] underline"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Action Footer */}
        <div className="border-t border-[#202420]/15 bg-[#E7E5DF]/50 px-4 py-3.5">
          <label className="mb-2.5 flex cursor-pointer items-center gap-2 text-[11px] text-[#202420]">
            <input
              type="checkbox"
              checked={Boolean(habits.is_what_if)}
              disabled={isAnalyzing}
              onChange={(e) => updateHabit('is_what_if', e.target.checked)}
              className="h-3.5 w-3.5 accent-[#48634D]"
            />
            <span>What-If Simulation (hypothetical — not saved to history)</span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={!validation.isValid || isAnalyzing}
              className="inline-flex flex-1 items-center justify-center gap-2 border border-[#202420] bg-[#202420] px-3.5 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#48634D] hover:bg-[#48634D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#202420] disabled:cursor-not-allowed disabled:border-[#202420]/25 disabled:bg-[#202420]/30 disabled:text-[#F5F3ED]/80"
            >
              {isAnalyzing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{isAnalyzing ? 'Analyzing Lifestyle…' : 'Analyze Lifestyle'}</span>
            </button>

            <button
              type="button"
              disabled={!validation.isValid || isAnalyzing || isSavingDaily}
              onClick={handleSaveDailyRecord}
              className="inline-flex items-center justify-center gap-1.5 border border-[#48634D]/50 bg-[#F5F3ED] px-2.5 py-2 text-xs font-medium text-[#48634D] transition-colors hover:border-[#48634D] hover:bg-[#48634D] hover:text-[#F5F3ED] disabled:cursor-not-allowed disabled:opacity-50"
              title="Save lifestyle record for the selected day"
            >
              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isSavingDaily ? 'Saving…' : 'Save Day'}</span>
            </button>

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={resetLifestyle}
              className="inline-flex items-center justify-center gap-1.5 border border-[#202420]/25 bg-[#F5F3ED] px-3 py-2 text-xs font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#202420] disabled:cursor-not-allowed disabled:opacity-50"
              title="Reset all lifestyle inputs to default values"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
          {dailySaveNotice && (
            <p className="mt-1.5 font-mono text-[10px] text-[#48634D]">{dailySaveNotice}</p>
          )}
          <p className="mt-2 text-[10px] leading-snug text-[#595E59]">
            {isAnalyzing
              ? 'Analyzing your inputs...'
              : hasPendingChanges
                ? 'Parameters modified. Submit Analyze Lifestyle to update results.'
                : dataMode === 'backend' && backendConnected
                  ? 'Analysis up to date.'
                  : 'Demo Mode active (backend offline). Click Analyze to retry backend or update demo.'}
          </p>
        </div>
      </form>
    </aside>
  );
}
