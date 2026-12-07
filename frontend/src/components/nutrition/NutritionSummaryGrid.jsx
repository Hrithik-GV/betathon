import { useState } from 'react';

function formatTotalMetric(value, decimals, unit, entryCount) {
  if (entryCount === 0) {
    return { display: '0', unit, isUnavailable: false };
  }
  if (value === null || value === undefined) {
    return { display: 'Not Available', isUnavailable: true };
  }
  const formatted = decimals === 0 ? Math.round(value) : Number(value).toFixed(decimals);
  return { display: formatted, unit, isUnavailable: false };
}

export function NutritionSummaryGrid({
  totals,
  macroDistribution,
  dailySummary,
  entryCount,
  selectedDate,
  energyProfile = null,
  onSaveProfile = null,
}) {
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [profileDraft, setProfileDraft] = useState({
    weight_kg: energyProfile?.weight_kg ?? 70,
    height_cm: energyProfile?.height_cm ?? 170,
    age_years: energyProfile?.age_years ?? 25,
    biological_sex: energyProfile?.biological_sex ?? 'male',
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const expenditure = dailySummary?.estimatedEnergyExpenditureKcal ?? null;
  const balance = dailySummary?.estimatedEnergyBalanceKcal ?? null;
  const incomplete = totals.incompleteFields || {};

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!onSaveProfile) return;
    setIsSavingProfile(true);
    try {
      await onSaveProfile({
        weight_kg: Number(profileDraft.weight_kg),
        height_cm: Number(profileDraft.height_cm),
        age_years: Math.round(Number(profileDraft.age_years)),
        biological_sex: profileDraft.biological_sex,
      });
      setShowProfileForm(false);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const primaryMetrics = [
    { key: 'calories', label: 'Total Calories', decimals: 0, unit: 'kcal' },
    { key: 'protein_g', label: 'Protein', decimals: 1, unit: 'g' },
    { key: 'carbs_g', label: 'Carbohydrates', decimals: 1, unit: 'g' },
    { key: 'fats_g', label: 'Total Fat', decimals: 1, unit: 'g' },
  ];

  const secondaryMetrics = [
    { key: 'fibre_g', label: 'Dietary Fibre', decimals: 1, unit: 'g' },
    { key: 'sugar_g', label: 'Total Sugar', decimals: 1, unit: 'g' },
    { key: 'sodium_mg', label: 'Sodium', decimals: 0, unit: 'mg' },
    { key: 'saturated_fat_g', label: 'Saturated Fat', decimals: 1, unit: 'g' },
    { key: 'trans_fat_g', label: 'Trans Fat', decimals: 1, unit: 'g' },
    { key: 'added_sugar_g', label: 'Added Sugar', decimals: 1, unit: 'g' },
  ];

  return (
    <section
      aria-label="Daily nutritional totals"
      className="border border-[#202420]/15 bg-[#F5F3ED]"
    >
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#202420]/15 px-5 py-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
          Daily Intake Summary · {selectedDate}
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[#7E827D]">
          {entryCount > 0 && (
            <>
              {(dailySummary?.estimatedEntryCount || 0) > 0 && (
                <span className="text-[#9A6E1F]">
                  {dailySummary.estimatedEntryCount} AI-Estimated
                </span>
              )}
              {(dailySummary?.labelDerivedEntryCount || 0) > 0 && (
                <span className="text-[#48634D]">
                  {dailySummary.labelDerivedEntryCount} Label-Derived
                </span>
              )}
            </>
          )}
          <span>
            {entryCount === 0
              ? 'Empty State · 0 Entries Logged'
              : `${entryCount} ${entryCount === 1 ? 'Entry' : 'Entries'} Logged`}
          </span>
        </div>
      </div>

      {/* Incomplete Totals Banner (never counts missing values as zero) */}
      {totals.hasIncompleteTotals && entryCount > 0 && (
        <div
          role="status"
          className="border-b border-[#202420]/12 bg-[#B3832D]/12 px-5 py-2 text-[11px] text-[#202420]"
        >
          <strong className="font-semibold text-[#9A6E1F]">Incomplete Daily Totals:</strong>{' '}
          Some logged entries contain <span className="font-medium">Not Available</span> nutrient
          values. Missing fields are excluded from backend sums rather than counted as zero.
        </div>
      )}

      {/* Primary Macros: 4-Column Hairline Grid */}
      <div className="grid grid-cols-2 border-b border-[#202420]/15 sm:grid-cols-4">
        {primaryMetrics.map((metric, idx) => {
          const formatted = formatTotalMetric(
            totals[metric.key],
            metric.decimals,
            metric.unit,
            entryCount
          );
          const missingCount = incomplete[metric.key] || 0;

          return (
            <div
              key={metric.key}
              className={`px-5 py-4 ${idx % 2 !== 0 ? 'border-l border-[#202420]/12' : ''} ${
                idx >= 2 ? 'border-t border-[#202420]/12 sm:border-t-0' : ''
              } ${idx > 0 ? 'sm:border-l sm:border-[#202420]/12' : ''}`}
            >
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                {metric.label}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                {formatted.isUnavailable ? (
                  <span className="text-sm font-medium text-[#7E827D]">Not Available</span>
                ) : (
                  <>
                    <span className="font-serif text-3xl font-normal tabular-nums text-[#202420]">
                      {formatted.display}
                    </span>
                    <span className="text-xs text-[#595E59]">{formatted.unit}</span>
                  </>
                )}
              </div>
              {missingCount > 0 && !formatted.isUnavailable && (
                <div className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[#9A6E1F]">
                  Partial · {missingCount} N/A
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Macro Energy Split + Secondary Nutrients */}
      <details className="bv-details">
        <summary>Nutritional details</summary>
      <div className="grid grid-cols-1 border-[#202420]/15 lg:grid-cols-12">
        <div className="border-b border-[#202420]/12 bg-[#E7E5DF]/35 px-5 py-3.5 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            <span>Macronutrient Distribution</span>
            <span className="font-mono">
              {macroDistribution.hasData
                ? macroDistribution.hasIncompleteMacros
                  ? 'partial kcal share'
                  : 'kcal share'
                : 'No intake'}
            </span>
          </div>

          <div className="mt-2 flex h-2.5 w-full overflow-hidden border border-[#202420]/15 bg-[#E7E5DF]">
            {macroDistribution.hasData && (
              <>
                <div
                  style={{ width: `${macroDistribution.proteinPct}%` }}
                  className="bg-[#48634D]"
                  title={`Protein ${macroDistribution.proteinPct}%`}
                />
                <div
                  style={{ width: `${macroDistribution.carbsPct}%` }}
                  className="bg-[#B3832D]"
                  title={`Carbohydrates ${macroDistribution.carbsPct}%`}
                />
                <div
                  style={{ width: `${macroDistribution.fatsPct}%` }}
                  className="bg-[#202420]/75"
                  title={`Fats ${macroDistribution.fatsPct}%`}
                />
              </>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#595E59]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 bg-[#48634D]" aria-hidden="true" />
              Protein{' '}
              <strong className="tabular-nums text-[#202420]">
                {macroDistribution.proteinPct}%
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 bg-[#B3832D]" aria-hidden="true" />
              Carbs{' '}
              <strong className="tabular-nums text-[#202420]">
                {macroDistribution.carbsPct}%
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 bg-[#202420]/75" aria-hidden="true" />
              Fat{' '}
              <strong className="tabular-nums text-[#202420]">
                {macroDistribution.fatsPct}%
              </strong>
            </span>
          </div>
        </div>

        {/* Secondary Nutrients: Fibre, Sugar, Sodium */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:col-span-7">
          {secondaryMetrics.map((metric, idx) => {
            const formatted = formatTotalMetric(
              totals[metric.key],
              metric.decimals,
              metric.unit,
              entryCount
            );
            const missingCount = incomplete[metric.key] || 0;

            return (
              <div
                key={metric.key}
                className={`px-5 py-3.5 ${idx > 0 ? 'border-l border-[#202420]/12' : ''}`}
              >
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  {metric.label}
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  {formatted.isUnavailable ? (
                    <span className="text-xs font-medium text-[#7E827D]">Not Available</span>
                  ) : (
                    <>
                      <span className="tabular-nums text-lg font-semibold text-[#202420]">
                        {formatted.display}
                      </span>
                      <span className="text-[11px] text-[#595E59]">{formatted.unit}</span>
                    </>
                  )}
                </div>
                {missingCount > 0 && !formatted.isUnavailable && (
                  <div className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-[#9A6E1F]">
                    Partial · {missingCount} N/A
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      </details>
      {/* Energy Expenditure & Energy Balance Strip */}
      <div className="border-t border-[#202420]/15 bg-[#E7E5DF]/25 px-5 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Est. Energy Expenditure
              </div>
              <div className="mt-0.5 flex items-baseline gap-1">
                {expenditure !== null ? (
                  <>
                    <span className="tabular-nums text-base font-semibold text-[#202420]">
                      {Math.round(expenditure)}
                    </span>
                    <span className="text-[11px] text-[#595E59]">kcal/day</span>
                  </>
                ) : (
                  <span className="text-xs text-[#7E827D]">Profile required</span>
                )}
              </div>
            </div>

            <div className="border-l border-[#202420]/12 pl-6">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Est. Energy Balance
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                {balance !== null && entryCount > 0 ? (
                  <>
                    <span
                      className={`tabular-nums text-base font-semibold ${
                        balance > 0 ? 'text-[#9A6E1F]' : 'text-[#48634D]'
                      }`}
                    >
                      {balance > 0 ? `+${Math.round(balance)}` : Math.round(balance)}
                    </span>
                    <span className="text-[11px] text-[#595E59]">kcal</span>
                    {!dailySummary?.dayComplete && (
                      <span className="font-mono text-[9px] uppercase tracking-wider text-[#9A6E1F]">
                        · Partial Day Log
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-xs text-[#7E827D]">
                    {expenditure === null ? 'Set profile to estimate' : 'Log intake to estimate'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {onSaveProfile && (
            <button
              type="button"
              onClick={() => setShowProfileForm((prev) => !prev)}
              className="border border-[#202420]/25 bg-[#F5F3ED] px-3 py-1.5 text-[11px] font-medium text-[#202420] hover:bg-[#E7E5DF]"
            >
              {showProfileForm ? 'Close Profile' : expenditure !== null ? 'Edit Energy Profile' : 'Set Energy Profile'}
            </button>
          )}
        </div>

        {energyProfile && (
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#202420]/12 pt-3 text-xs">
            <div><dt className="text-[#595E59]">Age</dt><dd>{energyProfile.age_years ?? 'Not available'} years</dd></div>
            <div><dt className="text-[#595E59]">Height</dt><dd>{energyProfile.height_cm ?? 'Not available'} cm</dd></div>
            <div><dt className="text-[#595E59]">Weight</dt><dd>{energyProfile.weight_kg ?? 'Not available'} kg</dd></div>
          </dl>
        )}
        {showProfileForm && onSaveProfile && (
          <form onSubmit={handleProfileSubmit} className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#202420]/12 pt-3 sm:grid-cols-5">
            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#595E59]">
              Weight (kg)
              <input
                type="number"
                min="20"
                max="300"
                step="0.5"
                required
                value={profileDraft.weight_kg}
                onChange={(e) => setProfileDraft((p) => ({ ...p, weight_kg: e.target.value }))}
                className="border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1 text-xs text-[#202420]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#595E59]">
              Height (cm)
              <input
                type="number"
                min="80"
                max="250"
                step="1"
                required
                value={profileDraft.height_cm}
                onChange={(e) => setProfileDraft((p) => ({ ...p, height_cm: e.target.value }))}
                className="border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1 text-xs text-[#202420]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#595E59]">
              Age (yrs)
              <input
                type="number"
                min="13"
                max="120"
                step="1"
                required
                value={profileDraft.age_years}
                onChange={(e) => setProfileDraft((p) => ({ ...p, age_years: e.target.value }))}
                className="border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1 text-xs text-[#202420]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#595E59]">
              Sex
              <select
                value={profileDraft.biological_sex}
                onChange={(e) => setProfileDraft((p) => ({ ...p, biological_sex: e.target.value }))}
                className="border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1 text-xs text-[#202420]"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="w-full border border-[#202420] bg-[#202420] px-3 py-1.5 text-xs font-medium text-[#F5F3ED] hover:bg-[#48634D] disabled:opacity-50"
              >
                {isSavingProfile ? 'Saving…' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
