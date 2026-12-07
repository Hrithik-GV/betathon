import { useEffect, useState } from 'react';
import {
  fetchDailyLifestyle, fetchDailyNutritionSummary, fetchFoodEntries, fetchSimulationHistory,
} from '../../services/nutritionService';
import { getTodayDateKey, PACKAGED_NUTRIENT_FIELDS, shiftDateKey } from '../../utilities/nutritionModel';
import { presentSavedSnapshot } from '../../utilities/historyPresentation';
import { getImpactMeta } from '../../utilities/formatters';
import { HumanViewport } from '../viewport/HumanViewport';

const habitFields = [
  ['sleep_hours', 'Sleep', 'hours'], ['water_intake_liters', 'Water', 'L'],
  ['exercise_minutes', 'Activity', 'minutes'], ['stress_level', 'Stress', ''],
  ['sleep_quality', 'Sleep quality', ''], ['sitting_hours', 'Sitting', 'hours'],
  ['screen_time_hours', 'Screen time', 'hours'], ['smoking', 'Smoking', ''],
  ['alcohol_consumption', 'Alcohol', ''],
];
const valueLabel = (value, unit = '') => value == null ? 'Not recorded' :
  `${typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value} ${unit}`.trim();

function HabitRecord({ record }) {
  return <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
    {habitFields.map(([key, label, unit]) => <div key={key}>
      <dt className="text-[#595E59]">{label}</dt>
      <dd className="mt-1 font-medium capitalize">{valueLabel(record[key], unit)}</dd>
    </div>)}
  </dl>;
}

function HistoryDay({ date }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [snapshotId, setSnapshotId] = useState('');
  const [organId, setOrganId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.allSettled([
      fetchDailyLifestyle(date, options), fetchDailyNutritionSummary(date, options),
      fetchFoodEntries({ date, ...options }), fetchSimulationHistory(date, options),
    ]).then((responses) => {
      if (controller.signal.aborted) return;
      const keys = ['lifestyle', 'nutrition', 'foods', 'snapshots'];
      const next = { errors: [] };
      responses.forEach((response, index) => {
        if (response.status === 'fulfilled') next[keys[index]] = response.value;
        else next.errors.push(`Could not load ${keys[index]}: ${response.reason?.message || 'Request failed.'}`);
      });
      setResult(next);
    });
    return () => controller.abort();
  }, [date, attempt]);

  if (!result) return <p role="status" className="py-8 text-sm text-[#595E59]">Loading saved records for {date}...</p>;
  const snapshots = (result.snapshots || []).filter((item) => item.date === date && !item.lifestyle_input?.is_what_if);
  const snapshot = snapshots.find((item) => item.snapshot_id === snapshotId) || snapshots[0];
  const analysis = presentSavedSnapshot(snapshot, date);
  const selectedOrgan = analysis?.organs?.[organId];

  return <div className="space-y-5">
    {result.errors.length > 0 && <div role="alert" className="border border-[#B84F38]/30 p-4 text-xs text-[#B84F38]">
      {result.errors.map((error) => <p key={error}>{error}</p>)}
      <button type="button" className="mt-2 underline" onClick={() => { setResult(null); setAttempt((value) => value + 1); }}>Retry loading records</button>
    </div>}

    <section aria-label="Saved digital condition" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl">Saved digital condition</h2>
        {snapshots.length > 0 && <label className="flex flex-wrap items-center gap-2 text-xs">
          Simulation
          <select value={snapshot.snapshot_id} onChange={(event) => { setSnapshotId(event.target.value); setOrganId(null); }} className="border border-[#202420]/20 bg-transparent p-2">
            {snapshots.map((item) => <option key={item.snapshot_id} value={item.snapshot_id}>
              {new Date(item.created_at).toLocaleString()}
            </option>)}
          </select>
        </label>}
      </div>
      <p className="text-xs text-[#595E59]">Saved educational simulation, not a measured medical condition. Viewing history does not run a new analysis.</p>
      {analysis ? <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <HumanViewport key={snapshot.snapshot_id} overrideAnalysis={analysis} overrideHabits={snapshot.lifestyle_input}
          overrideIsAnalyzing={false} titleLabel={`Digital twin: ${date}`} figCode="SAVED"
          syncedOrganId={organId} onSelectOrganExternal={setOrganId} />
        <aside className="space-y-4 border border-[#202420]/15 p-4">
          <div><p className="text-xs text-[#595E59]">Saved lifestyle score</p><p className="mt-1 text-2xl tabular-nums">{analysis.overall_score}<span className="text-sm text-[#595E59]"> / 100</span></p></div>
          <p className="text-xs text-[#595E59]">Select an organ to inspect its saved effects.</p>
          <div className="divide-y divide-[#202420]/10">
            {analysis.organList.map((organ) => <button key={organ.id} type="button" aria-pressed={organId === organ.id}
              onClick={() => setOrganId(organ.id)} className="flex w-full justify-between gap-3 py-2 text-left text-xs">
              <span className={organId === organ.id ? 'font-semibold underline' : ''}>{organ.name}</span>
              <span style={{ color: getImpactMeta(organ.status).hex }}>{getImpactMeta(organ.status).shortLabel}</span>
            </button>)}
          </div>
          {selectedOrgan && <div className="space-y-2 text-xs">
            <h3 className="font-semibold">{selectedOrgan.fullName}</h3>
            <p>Simulated impact: {selectedOrgan.impact_score}/100</p>
            {selectedOrgan.reasons.length ? <ul className="list-disc space-y-1 pl-4">{selectedOrgan.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul> : <p>No adverse lifestyle rules were triggered.</p>}
          </div>}
          <details className="bv-details"><summary>Inputs used in this simulation</summary><HabitRecord record={snapshot.lifestyle_input} />
            <p className="my-3 text-xs text-[#595E59]">These inputs may differ from the day's subsequently edited records.</p>
            <p className="text-xs">Nutrition at simulation time: {valueLabel(snapshot.nutrition_summary?.calories_kcal, 'kcal')}.</p>
          </details>
        </aside>
      </div> : result.snapshots && <div className="border border-[#202420]/15 p-5 text-sm text-[#595E59]">
        {snapshot ? 'This saved simulation is incomplete and cannot be displayed.' : 'No saved simulation for this date. Saved food and lifestyle records are shown below when available.'}
      </div>}
      {snapshots.length === 50 && <p className="text-xs text-[#595E59]">Showing the latest 50 simulations for this date.</p>}
    </section>

    {result.lifestyle !== undefined && <section className="space-y-3 border-t border-[#202420]/15 pt-4">
      <h2 className="font-serif text-xl">Saved daily habits</h2>
      {result.lifestyle ? <HabitRecord record={result.lifestyle} /> : <p className="text-xs text-[#595E59]">No daily lifestyle record saved for {date}. Use Save Day in Current view to record your habits.</p>}
    </section>}

    {result.nutrition && <section className="space-y-3 border-t border-[#202420]/15 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-serif text-xl">Recorded nutrition</h2><span className="text-xs text-[#595E59]">{result.nutrition.dayComplete ? 'Day marked complete' : 'Partial day log'}</span></div>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">{PACKAGED_NUTRIENT_FIELDS.slice(0, 4).map((field) => <div key={field.key}>
        <dt className="text-xs text-[#595E59]">{field.label}</dt><dd className="mt-1 text-lg">{valueLabel(result.nutrition.totals[field.key], field.unit)}</dd>
      </div>)}</dl>
      {result.nutrition.totals.hasIncompleteTotals && <p className="text-xs text-[#9A6E1F]">Totals are incomplete. Missing nutrient values are not counted as zero.</p>}
      {result.nutrition.containsEstimates && <p className="text-xs text-[#595E59]">Includes AI-estimated food entries.</p>}
      <details className="bv-details"><summary>Additional nutrients</summary><dl className="grid grid-cols-2 gap-3 p-3 text-xs sm:grid-cols-3">
        {PACKAGED_NUTRIENT_FIELDS.slice(4).map((field) => <div key={field.key}><dt>{field.label}</dt><dd>{valueLabel(result.nutrition.totals[field.key], field.unit)}</dd></div>)}
      </dl></details>
    </section>}
    {result.foods && <section className="space-y-2"><h2 className="font-serif text-xl">Saved meals</h2>
      {result.foods.length === 0 ? <p className="text-xs text-[#595E59]">No food entries for this date.</p> : <ul className="divide-y divide-[#202420]/10">
        {result.foods.map((food) => <li key={food.entryId} className="flex flex-wrap justify-between gap-2 py-3 text-xs"><div className="space-y-1"><p className="font-medium">{food.name}</p><p className="capitalize text-[#595E59]">{food.mealCategory} / {food.servingLabel}</p></div><span>{valueLabel(food.calories, 'kcal')}</span></li>)}
      </ul>}
    </section>}
  </div>;
}

export function HistoryView() {
  const today = getTodayDateKey();
  const [date, setDate] = useState(() => shiftDateKey(today, -1));
  return <section aria-label="Daily history" className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#202420]/15 pb-4">
      <div><h1 className="font-serif text-2xl">Your history</h1><p className="mt-1 text-xs text-[#595E59]">Saved records for {date}</p></div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button type="button" onClick={() => setDate(shiftDateKey(date, -1))} className="border border-[#202420]/20 px-3 py-2" aria-label="Previous day">Previous</button>
        <label className="flex items-center gap-2">Date<input type="date" value={date} max={today} onChange={(event) => { if (event.target.value && event.target.value <= today) setDate(event.target.value); }} className="border border-[#202420]/20 bg-transparent p-2" /></label>
        <button type="button" disabled={date >= today} onClick={() => setDate(shiftDateKey(date, 1))} className="border border-[#202420]/20 px-3 py-2 disabled:opacity-40" aria-label="Next day">Next</button>
        <button type="button" onClick={() => setDate(shiftDateKey(today, -1))} className="px-2 py-2 underline">Yesterday</button>
      </div>
    </div>
    <HistoryDay key={date} date={date} />
  </section>;
}
