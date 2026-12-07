export function NutritionSummaryGrid({ totals, macroDistribution, entryCount }) {
  const primaryMetrics = [
    { label: 'Total Calories', value: totals.calories, unit: 'kcal' },
    { label: 'Protein', value: totals.protein_g.toFixed(1), unit: 'g' },
    { label: 'Carbohydrates', value: totals.carbs_g.toFixed(1), unit: 'g' },
    { label: 'Fats', value: totals.fats_g.toFixed(1), unit: 'g' },
  ];

  const secondaryMetrics = [
    { label: 'Dietary Fibre', value: totals.fibre_g.toFixed(1), unit: 'g' },
    { label: 'Total Sugars', value: totals.sugar_g.toFixed(1), unit: 'g' },
    { label: 'Sodium', value: totals.sodium_mg, unit: 'mg' },
  ];

  return (
    <section
      aria-label="Daily nutritional totals"
      className="border border-[#202420]/15 bg-[#F5F3ED]"
    >
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#202420]/15 px-5 py-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
          Daily Intake Summary
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#7E827D]">
          {entryCount === 0
            ? 'Empty State · 0 Entries Logged'
            : `${entryCount} ${entryCount === 1 ? 'Entry' : 'Entries'} Logged`}
        </span>
      </div>

      {/* Primary Macros: 4-Column Hairline Grid */}
      <div className="grid grid-cols-2 border-b border-[#202420]/15 sm:grid-cols-4">
        {primaryMetrics.map((metric, idx) => (
          <div
            key={metric.label}
            className={`px-5 py-4 ${idx % 2 !== 0 ? 'border-l border-[#202420]/12' : ''} ${
              idx >= 2 ? 'border-t border-[#202420]/12 sm:border-t-0' : ''
            } ${idx > 0 ? 'sm:border-l sm:border-[#202420]/12' : ''}`}
          >
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
              {metric.label}
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-serif text-3xl font-normal tabular-nums text-[#202420]">
                {metric.value}
              </span>
              <span className="text-xs text-[#595E59]">{metric.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Macro Energy Split Bar + Secondary Nutrients */}
      <div className="grid grid-cols-1 border-[#202420]/15 lg:grid-cols-12">
        {/* Macro Energy Split */}
        <div className="border-b border-[#202420]/12 bg-[#E7E5DF]/35 px-5 py-3.5 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            <span>Macronutrient Energy Split</span>
            <span className="font-mono">
              {macroDistribution.hasData ? 'kcal share' : 'No intake'}
            </span>
          </div>

          <div className="mt-2 flex h-2 w-full overflow-hidden border border-[#202420]/15 bg-[#E7E5DF]">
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
              Protein <strong className="tabular-nums text-[#202420]">{macroDistribution.proteinPct}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 bg-[#B3832D]" aria-hidden="true" />
              Carbs <strong className="tabular-nums text-[#202420]">{macroDistribution.carbsPct}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 bg-[#202420]/75" aria-hidden="true" />
              Fats <strong className="tabular-nums text-[#202420]">{macroDistribution.fatsPct}%</strong>
            </span>
          </div>
        </div>

        {/* Secondary Nutrients: Fibre, Sugar, Sodium */}
        <div className="grid grid-cols-3 lg:col-span-7">
          {secondaryMetrics.map((metric, idx) => (
            <div
              key={metric.label}
              className={`px-5 py-3.5 ${idx > 0 ? 'border-l border-[#202420]/12' : ''}`}
            >
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                {metric.label}
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="tabular-nums text-lg font-semibold text-[#202420]">
                  {metric.value}
                </span>
                <span className="text-[11px] text-[#595E59]">{metric.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
