import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import { useLifestyle } from '../../hooks/useLifestyle';
import {
  ALCOHOL_OPTIONS,
  DIET_QUALITY_OPTIONS,
  HABIT_PRESETS,
  SLIDER_CONTROLS,
  SMOKING_OPTIONS,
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
    isAnalyzing,
    analysisError,
    hasPendingChanges,
    updateHabit,
    updateNumericDraft,
    commitNumericDraft,
    applyPreset,
    resetLifestyle,
    analyzeLifestyle,
    clearAnalysisError,
  } = useLifestyle();

  const sliderByKey = Object.fromEntries(SLIDER_CONTROLS.map((c) => [c.key, c]));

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
            01 / Habit Parameters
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
          Daily Lifestyle Inputs
        </h2>
      </div>

      {/* Reference Profiles */}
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

      {/* 8 Ordered Scientific Inputs */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col">
        <div className="px-4 py-1">
          {/* 01 Sleep */}
          <HabitSlider
            control={sliderByKey.sleepHours}
            value={habits.sleepHours}
            draftValue={draftNumbers.sleepHours}
            error={validation.fieldErrors.sleepHours}
            disabled={isAnalyzing}
            onSliderChange={updateHabit}
            onNumericInput={updateNumericDraft}
            onNumericBlur={commitNumericDraft}
          />

          {/* 02 Water Intake */}
          <HabitSlider
            control={sliderByKey.waterIntakeLiters}
            value={habits.waterIntakeLiters}
            draftValue={draftNumbers.waterIntakeLiters}
            error={validation.fieldErrors.waterIntakeLiters}
            disabled={isAnalyzing}
            onSliderChange={updateHabit}
            onNumericInput={updateNumericDraft}
            onNumericBlur={commitNumericDraft}
          />

          {/* 03 Physical Activity */}
          <HabitSlider
            control={sliderByKey.activityMinutes}
            value={habits.activityMinutes}
            draftValue={draftNumbers.activityMinutes}
            error={validation.fieldErrors.activityMinutes}
            disabled={isAnalyzing}
            onSliderChange={updateHabit}
            onNumericInput={updateNumericDraft}
            onNumericBlur={commitNumericDraft}
          />

          {/* 04 Diet Quality */}
          <SegmentedField
            id="habit-diet"
            index="04"
            label="Diet Quality"
            options={DIET_QUALITY_OPTIONS}
            value={habits.dietQuality}
            error={validation.fieldErrors.dietQuality}
            disabled={isAnalyzing}
            onChange={(val) => updateHabit('dietQuality', val)}
          />

          {/* 05 Stress Level */}
          <HabitSlider
            control={sliderByKey.stressLevel}
            value={habits.stressLevel}
            draftValue={draftNumbers.stressLevel}
            error={validation.fieldErrors.stressLevel}
            disabled={isAnalyzing}
            onSliderChange={updateHabit}
            onNumericInput={updateNumericDraft}
            onNumericBlur={commitNumericDraft}
          />

          {/* 06 Screen Time */}
          <HabitSlider
            control={sliderByKey.screenTimeHours}
            value={habits.screenTimeHours}
            draftValue={draftNumbers.screenTimeHours}
            error={validation.fieldErrors.screenTimeHours}
            disabled={isAnalyzing}
            onSliderChange={updateHabit}
            onNumericInput={updateNumericDraft}
            onNumericBlur={commitNumericDraft}
          />

          {/* 07 Smoking Habits */}
          <SegmentedField
            id="habit-smoking"
            index="07"
            label="Smoking Habits"
            options={SMOKING_OPTIONS}
            value={habits.smokingHabit}
            error={validation.fieldErrors.smokingHabit}
            disabled={isAnalyzing}
            onChange={(val) => updateHabit('smokingHabit', val)}
          />

          {/* 08 Alcohol Consumption */}
          <SelectField
            id="habit-alcohol"
            index="08"
            label="Alcohol Consumption"
            options={ALCOHOL_OPTIONS}
            value={habits.alcoholConsumption}
            error={validation.fieldErrors.alcoholConsumption}
            disabled={isAnalyzing}
            onChange={(val) => updateHabit('alcoholConsumption', val)}
          />
        </div>

        {/* Validation / Analysis Error Banner */}
        {(validation.formErrors.length > 0 || analysisError) && (
          <div
            role="alert"
            className="mx-4 mb-3 border border-[#B84F38]/50 bg-[#B84F38]/8 px-3 py-2.5 text-[11px] text-[#B84F38]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div className="flex-1 space-y-1">
                {validation.formErrors.map((msg) => (
                  <p key={msg}>{msg}</p>
                ))}
                {analysisError && <p>{analysisError}</p>}
              </div>
              {analysisError && (
                <button
                  type="button"
                  onClick={clearAnalysisError}
                  className="font-mono text-[10px] uppercase underline"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        )}

        {/* Action Footer */}
        <div className="border-t border-[#202420]/15 bg-[#E7E5DF]/50 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={!validation.isValid || isAnalyzing}
              className="inline-flex flex-1 items-center justify-center gap-2 border border-[#202420] bg-[#202420] px-3.5 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:bg-[#48634D] hover:border-[#48634D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#202420] disabled:cursor-not-allowed disabled:border-[#202420]/25 disabled:bg-[#202420]/30 disabled:text-[#F5F3ED]/80"
            >
              {isAnalyzing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{isAnalyzing ? 'Analyzing Lifestyle…' : 'Analyze Lifestyle'}</span>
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
          <p className="mt-2 text-[10px] leading-snug text-[#595E59]">
            {hasPendingChanges
              ? 'Parameters changed. Run Analyze Lifestyle to update specimen insights.'
              : 'All 8 parameters validated. Demonstration simulation active.'}
          </p>
        </div>
      </form>
    </aside>
  );
}
