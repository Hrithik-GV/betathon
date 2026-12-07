import { ArrowRightLeft, Copy, Loader2, Play, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { HabitSlider } from '../components/controls/HabitSlider';
import { SegmentedField } from '../components/controls/SegmentedField';
import { SelectField } from '../components/controls/SelectField';
import { HumanViewport } from '../components/viewport/HumanViewport';
import { useLifestyle } from '../hooks/useLifestyle';
import { useNutrition } from '../hooks/useNutrition';
import { fetchBackendLifestyleAnalysis } from '../services/analysisService';
import { runMockLifestyleAnalysis } from '../services/mockAnalysisService';
import { getImpactMeta } from '../utilities/formatters';
import {
  ALCOHOL_OPTIONS,
  SLEEP_QUALITY_OPTIONS,
  SLIDER_CONTROLS,
  SMOKING_OPTIONS,
  STRESS_LEVEL_OPTIONS,
} from '../utilities/habitPresets';
import { STANDARD_ORGAN_IDS } from '../utilities/lifestyleValidation';

export function WhatIfPage() {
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

  const sliderByKey = useMemo(
    () => Object.fromEntries(SLIDER_CONTROLS.map((c) => [c.key, c])),
    []
  );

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
    <div className="space-y-6">
      {/* Page Masthead */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#202420]/15 pb-4">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            Hypothetical Digital Twin Comparison · Not Saved to History
          </div>
          <h1 className="mt-1 font-serif text-3xl font-normal text-[#202420]">
            What-If Simulator
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSimulating}
            onClick={handleCopyCurrent}
            className="inline-flex items-center gap-1.5 border border-[#202420]/25 bg-[#F5F3ED] px-3 py-2 text-xs font-medium text-[#202420] hover:bg-[#E7E5DF] disabled:opacity-50"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset to Current Habits</span>
          </button>
          <button
            type="button"
            disabled={isSimulating}
            onClick={handleOptimalPreset}
            className="inline-flex items-center gap-1.5 border border-[#48634D]/40 bg-[#F5F3ED] px-3 py-2 text-xs font-medium text-[#48634D] hover:bg-[#48634D] hover:text-[#F5F3ED] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Try Optimal Habits</span>
          </button>
          <button
            type="button"
            disabled={isSimulating}
            onClick={() => runWhatIfSimulation(whatIfHabits)}
            className="inline-flex items-center gap-2 border border-[#202420] bg-[#202420] px-4 py-2 text-xs font-medium text-[#F5F3ED] hover:border-[#48634D] hover:bg-[#48634D] disabled:opacity-50"
          >
            {isSimulating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isSimulating ? 'Simulating…' : 'Simulate What-If Body'}</span>
          </button>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[#595E59]">
        Compare your current lifestyle inputs with a hypothetical scenario. Current inputs are the baseline, not a historical measurement. Hypothetical changes are not saved to history.
      </p>
      {/* Score Delta Banner */}
      <div className="grid grid-cols-1 border border-[#202420]/15 bg-[#F5F3ED] sm:grid-cols-3">
        <div className="px-5 py-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Current simulated score
          </div>
          <div className="mt-1 font-serif text-3xl tabular-nums text-[#202420]">
            {currentScore}
            <span className="text-sm text-[#7E827D]">/100</span>
          </div>
        </div>
        <div className="border-t border-[#202420]/12 px-5 py-3.5 sm:border-l sm:border-t-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Hypothetical score
          </div>
          <div className="mt-1 font-serif text-3xl tabular-nums text-[#202420]">
            {whatIfScore}
            <span className="text-sm text-[#7E827D]">/100</span>
          </div>
        </div>
        <div className="border-t border-[#202420]/12 bg-[#E7E5DF]/35 px-5 py-3.5 sm:border-l sm:border-t-0">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            <ArrowRightLeft className="h-3 w-3" aria-hidden="true" />
            <span>Simulated difference</span>
          </div>
          <div
            className={`mt-1 font-serif text-3xl tabular-nums ${
              scoreDelta > 0
                ? 'text-[#48634D]'
                : scoreDelta < 0
                  ? 'text-[#B84F38]'
                  : 'text-[#595E59]'
            }`}
          >
            {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta}
            <span className="ml-1.5 font-sans text-xs font-normal text-[#595E59]">pts</span>
          </div>
        </div>
      </div>

      {simError && (
        <div role="alert" className="border border-[#B84F38]/40 bg-[#B84F38]/10 px-4 py-2 text-xs text-[#B84F38]">
          {simError}
        </div>
      )}

      {/* Side-by-Side 3D Model Comparison */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <HumanViewport
          overrideAnalysis={analysis}
          overrideHabits={habits}
          overrideIsAnalyzing={false}
          titleLabel="Current Body"
          figCode="CURRENT"
          compact
          syncedOrganId={comparedOrganId}
          onSelectOrganExternal={setComparedOrganId}
        />
        <HumanViewport
          overrideAnalysis={whatIfAnalysis}
          overrideHabits={whatIfHabits}
          overrideIsAnalyzing={isSimulating}
          titleLabel="What-If Body"
          figCode="WHAT-IF"
          compact
          syncedOrganId={comparedOrganId}
          onSelectOrganExternal={setComparedOrganId}
        />
      </div>

      {/* Controls + Organ Delta Comparison */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Hypothetical Habit Sliders */}
        <section className="border border-[#202420]/15 bg-[#F5F3ED] p-5 xl:col-span-6">
          <div className="border-b border-[#202420]/12 pb-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
              Hypothetical Parameters
            </div>
            <h2 className="mt-0.5 font-serif text-xl font-normal text-[#202420]">
              Adjust What-If Habits
            </h2>
          </div>

          <div className="mt-2 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            <HabitSlider
              control={sliderByKey.sleep_hours}
              baseline={`${habits.sleep_hours ?? 'Not available'} ${sliderByKey.sleep_hours.unit}`}
              value={whatIfHabits.sleep_hours}
              disabled={isSimulating}
              onSliderChange={updateWhatIfField}
              onNumericInput={updateWhatIfField}
              onNumericBlur={() => {}}
            />
            <HabitSlider
              control={sliderByKey.water_intake_liters}
              baseline={`${habits.water_intake_liters ?? 'Not available'} ${sliderByKey.water_intake_liters.unit}`}
              value={whatIfHabits.water_intake_liters}
              disabled={isSimulating}
              onSliderChange={updateWhatIfField}
              onNumericInput={updateWhatIfField}
              onNumericBlur={() => {}}
            />
            <HabitSlider
              control={sliderByKey.exercise_minutes}
              baseline={`${habits.exercise_minutes ?? 'Not available'} ${sliderByKey.exercise_minutes.unit}`}
              value={whatIfHabits.exercise_minutes}
              disabled={isSimulating}
              onSliderChange={updateWhatIfField}
              onNumericInput={updateWhatIfField}
              onNumericBlur={() => {}}
            />
          </div>
          <details className="bv-details mt-3">
            <summary>More lifestyle controls</summary>
            <div className="grid grid-cols-1 gap-x-6 px-3 sm:grid-cols-2">
            <HabitSlider
              control={sliderByKey.screen_time_hours}
              baseline={`${habits.screen_time_hours ?? 'Not available'} ${sliderByKey.screen_time_hours.unit}`}
              value={whatIfHabits.screen_time_hours}
              disabled={isSimulating}
              onSliderChange={updateWhatIfField}
              onNumericInput={updateWhatIfField}
              onNumericBlur={() => {}}
            />
            {sliderByKey.sitting_hours && (
              <HabitSlider
                control={sliderByKey.sitting_hours}
              baseline={`${habits.sitting_hours ?? 'Not available'} ${sliderByKey.sitting_hours.unit}`}
                value={whatIfHabits.sitting_hours ?? 6}
                disabled={isSimulating}
                onSliderChange={updateWhatIfField}
                onNumericInput={updateWhatIfField}
                onNumericBlur={() => {}}
              />
            )}
            <SelectField
              id="whatif-sleep-quality"
              index="06"
              label="Sleep Quality"
              options={SLEEP_QUALITY_OPTIONS}
              baseline={SLEEP_QUALITY_OPTIONS.find((option) => option.value === habits.sleep_quality)?.label ?? 'Not available'}
              value={whatIfHabits.sleep_quality || 'good'}
              disabled={isSimulating}
              onChange={(val) => updateWhatIfField('sleep_quality', val)}
            />
            <SegmentedField
              id="whatif-stress"
              index="07"
              label="Stress Level"
              options={STRESS_LEVEL_OPTIONS}
              baseline={STRESS_LEVEL_OPTIONS.find((option) => option.value === habits.stress_level)?.label ?? 'Not available'}
              value={whatIfHabits.stress_level}
              disabled={isSimulating}
              onChange={(val) => updateWhatIfField('stress_level', val)}
            />
            <SegmentedField
              id="whatif-smoking"
              index="08"
              label="Smoking Habits"
              options={SMOKING_OPTIONS}
              baseline={SMOKING_OPTIONS.find((option) => option.value === habits.smoking)?.label ?? 'Not available'}
              value={whatIfHabits.smoking}
              disabled={isSimulating}
              onChange={(val) => updateWhatIfField('smoking', val)}
            />
            <SelectField
              id="whatif-alcohol"
              index="09"
              label="Alcohol Consumption"
              options={ALCOHOL_OPTIONS}
              baseline={ALCOHOL_OPTIONS.find((option) => option.value === habits.alcohol_consumption)?.label ?? 'Not available'}
              value={whatIfHabits.alcohol_consumption}
              disabled={isSimulating}
              onChange={(val) => updateWhatIfField('alcohol_consumption', val)}
            />
            </div>
          </details>
        </section>

        {/* Organ-by-Organ Comparison Table */}
        <section className="border border-[#202420]/15 bg-[#F5F3ED] p-5 xl:col-span-6">
          <div className="border-b border-[#202420]/12 pb-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
              Organ Impact Delta
            </div>
            <h2 className="mt-0.5 font-serif text-xl font-normal text-[#202420]">
              Current vs. What-If Organ States
            </h2>
          </div>

          <div className="mt-3 divide-y divide-[#202420]/12">
            {STANDARD_ORGAN_IDS.map((organId) => {
              const cur = analysis?.organs?.[organId];
              const sim = whatIfAnalysis?.organs?.[organId];
              const curScore = cur?.impact_score ?? 0;
              const simScore = sim?.impact_score ?? 0;
              const delta = simScore - curScore;
              const curMeta = getImpactMeta(cur?.status || 'normal');
              const simMeta = getImpactMeta(sim?.status || 'normal');
              const isSelected = comparedOrganId === organId;

              return (
                <button
                  key={organId}
                  type="button"
                  onClick={() => setComparedOrganId(isSelected ? null : organId)}
                  aria-expanded={isSelected}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition-colors hover:bg-[#E7E5DF]/60 ${
                    isSelected ? 'bg-[#E7E5DF]' : ''
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold capitalize text-[#202420]">
                      {cur?.fullName || organId}
                    </div>
                    <div className={`${isSelected ? '' : 'hidden'} mt-0.5 text-[11px] text-[#595E59]`}>
                      {sim?.reasons?.length
                        ? sim.reasons.join(' · ')
                        : 'No lifestyle alerts triggered'}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 text-right font-mono text-xs">
                    <div>
                      <div className="text-[9px] uppercase text-[#7E827D]">Current</div>
                      <span className="font-semibold" style={{ color: curMeta.hex }}>
                        {curScore}
                      </span>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-[#7E827D]">What-If</div>
                      <span className="font-semibold" style={{ color: simMeta.hex }}>
                        {simScore}
                      </span>
                    </div>
                    <div className="w-10">
                      <div className="text-[9px] uppercase text-[#7E827D]">Delta</div>
                      <span
                        className={`font-semibold ${
                          delta < 0
                            ? 'text-[#48634D]'
                            : delta > 0
                              ? 'text-[#B84F38]'
                              : 'text-[#7E827D]'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
      <p className="text-xs leading-relaxed text-[#595E59]">{analysis?.disclaimer}</p>
    </div>
  );
}
