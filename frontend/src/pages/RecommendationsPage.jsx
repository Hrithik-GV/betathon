import { ArrowLeft, Loader2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RecommendationsSection } from '../components/recommendations/RecommendationsSection';
import { useLifestyle } from '../hooks/useLifestyle';
import { useNutrition } from '../hooks/useNutrition';

export function RecommendationsPage() {
  const { habits, analysis, isAnalyzing, analyzeLifestyle } = useLifestyle();
  const { entries, totals } = useNutrition();

  const habitRows = [
    { label: 'Sleep Duration', value: `${habits.sleep_hours} hrs/night` },
    { label: 'Water Intake', value: `${habits.water_intake_liters} L/day` },
    { label: 'Physical Activity', value: `${habits.exercise_minutes} min/day` },
    {
      label: 'Nutrition Log',
      value:
        entries.length > 0
          ? `${totals.calories !== null ? `${totals.calories} kcal` : 'Partial'} (${entries.length} logged)`
          : 'Empty (0 entries)',
    },
    { label: 'Stress Level', value: habits.stress_level },
    { label: 'Screen Time', value: `${habits.screen_time_hours} hrs/day` },
    { label: 'Smoking', value: habits.smoking ? 'Smoker' : 'Non-Smoker' },
    { label: 'Alcohol Consumption', value: habits.alcohol_consumption },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#202420]/15 pb-4">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            04 / Action Plan & Input Summary
          </div>
          <h1 className="mt-1 font-serif text-3xl font-normal text-[#202420]">
            Lifestyle Recommendations
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => analyzeLifestyle({ forceBackendRetry: true })}
            className="inline-flex items-center gap-1.5 border border-[#202420] bg-[#202420] px-3.5 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#48634D] hover:bg-[#48634D] disabled:opacity-50"
          >
            {isAnalyzing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isAnalyzing ? 'Refreshing…' : 'Refresh Analysis'}</span>
          </button>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 border border-[#202420]/25 bg-[#F5F3ED] px-3.5 py-2 text-xs font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Inputs in Studio</span>
          </Link>
        </div>
      </div>

      {/* Evaluated Input Snapshot */}
      <details className="bv-details">
        <summary>Lifestyle inputs used</summary>
      <section className="border border-[#202420]/15 bg-[#F5F3ED]">
        <div className="flex items-center justify-between border-b border-[#202420]/15 px-5 py-3">
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Submitted Lifestyle Parameters
          </div>
          <Link
            to="/nutrition"
            className="text-[11px] font-medium text-[#48634D] hover:underline"
          >
            Manage Nutrition Log →
          </Link>
        </div>
        <div className="grid grid-cols-2 divide-y divide-[#202420]/10 sm:grid-cols-4">
          {habitRows.map((row, idx) => (
            <div
              key={row.label}
              className={`px-4 py-3 ${idx % 4 !== 0 ? 'sm:border-l sm:border-[#202420]/10' : ''} ${
                idx % 2 !== 0 ? 'border-l border-[#202420]/10' : ''
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider text-[#595E59]">
                {row.label}
              </div>
              <div className="mt-1 tabular-nums text-sm font-semibold capitalize text-[#202420]">
                {row.value}
              </div>
            </div>
          ))}
        </div>

        {analysis?.nutrition_assessment && (
          <div className="border-t border-[#202420]/12 bg-[#E7E5DF]/35 px-5 py-2.5 text-[11px] text-[#595E59]">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#202420]">
              Nutrition Simulation Status: {analysis.nutrition_assessment.status.replace('_', ' ')}
            </span>
            {analysis.nutrition_summary && (
              <span>
                {' '}
                ·{' '}
                {analysis.nutrition_summary.contains_estimates
                  ? 'Contains AI-estimated meal items'
                  : 'Label-derived / manual verified entries only'}
              </span>
            )}
            {analysis.nutrition_assessment.warnings?.length > 0 && (
              <span> · {analysis.nutrition_assessment.warnings.join(' ')}</span>
            )}
          </div>
        )}
      </section>

      </details>
      {analysis ? (
        <RecommendationsSection />
      ) : (
        <div className="flex items-center gap-2 border border-[#202420]/15 bg-[#F5F3ED] p-8 text-xs text-[#595E59]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Waiting for analysis results…</span>
        </div>
      )}
    </div>
  );
}
