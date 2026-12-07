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
}) {
  const incomplete = totals.incompleteFields || {};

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
        <div className="grid grid-cols-3 lg:col-span-7">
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
    </section>
  );
}
