import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Focus, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLifestyle } from '../../hooks/useLifestyle';
import { getImpactMeta, IMPACT_CATEGORIES_LIST } from '../../utilities/formatters';

function ImpactDistributionStrip({ categoryCounts, total }) {
  return (
    <div>
      <div className="flex h-2 w-full overflow-hidden border border-[#202420]/15 bg-[#E7E5DF]">
        {IMPACT_CATEGORIES_LIST.map((cat) => {
          const count = categoryCounts[cat.key] || 0;
          if (count === 0) return null;
          return (
            <div
              key={cat.key}
              style={{
                width: `${(count / Math.max(1, total)) * 100}%`,
                backgroundColor: cat.hex,
              }}
              title={`${count} ${cat.shortLabel}`}
            />
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#595E59]">
        {IMPACT_CATEGORIES_LIST.map((cat) => (
          <span key={cat.key} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2"
              style={{ backgroundColor: cat.hex }}
              aria-hidden="true"
            />
            <span className="tabular-nums font-semibold text-[#202420]">
              {categoryCounts[cat.key] || 0}
            </span>
            <span>{cat.shortLabel}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function OrganInsightsPanel() {
  const {
    analysis,
    dataMode,
    isAnalyzing,
    selectedOrgan,
    selectedOrganId,
    setSelectedOrganId,
    clearSelectedOrgan,
    setCameraView,
  } = useLifestyle();

  const sourceBanner =
    dataMode === 'backend' && analysis?.ai_source === 'gemini'
      ? 'FASTAPI BACKEND · GEMINI AI EXPLANATION'
      : dataMode === 'backend' && analysis?.ai_source === 'rule_based_fallback'
        ? 'FASTAPI BACKEND · RULE-BASED FALLBACK'
        : 'DEMO MODE (BACKEND OFFLINE) · ILLUSTRATIVE SIMULATION';

  const selectedImpact = selectedOrgan ? getImpactMeta(selectedOrgan.status) : null;

  return (
    <aside
      aria-label="Organ Information and Educational Insights"
      className="flex flex-col border border-[#202420]/15 bg-[#F5F3ED]"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-[#202420]/15 px-4 py-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            {selectedOrgan ? 'Selected organ' : 'Anatomy'}
          </div>
          <h2 className="mt-1 font-serif text-xl font-normal text-[#202420]">
            {selectedOrgan ? selectedOrgan.name : 'System Insights'}
          </h2>
        </div>

        {selectedOrgan ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={clearSelectedOrgan}
              className="inline-flex items-center gap-1 border border-[#202420]/20 px-2.5 py-1 text-[11px] font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF]"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={() => setCameraView('focused')}
              className="inline-flex items-center gap-1 border border-[#202420]/20 px-2.5 py-1 text-[11px] font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF]"
              title="Focus 3D camera on this organ"
            >
              <Focus className="h-3 w-3" aria-hidden="true" />
              <span>Focus</span>
            </button>
          </div>
        ) : (
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#7E827D]">
            6 Systems
          </span>
        )}
      </div>

      {/* Explicit Source Notice (Backend AI / Backend Fallback / Demo Mode) */}
      <div
        className={`flex items-center justify-between border-b border-[#202420]/12 px-4 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
          dataMode === 'demo'
            ? 'bg-[#B3832D]/15 text-[#202420]'
            : 'bg-[#E7E5DF]/65 text-[#595E59]'
        }`}
      >
        <span>{sourceBanner}</span>
        {isAnalyzing && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
      </div>

      {!analysis ? (
        <div className="flex items-center gap-2 px-4 py-8 text-xs text-[#595E59]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>Connecting to BODYVERSE analysis service…</span>
        </div>
      ) : (
        <>
          {/* Compact Organ Navigation Index */}
          <div className="grid grid-cols-3 border-b border-[#202420]/15 bg-[#E7E5DF]/35">
            {analysis.organList.map((organ, index) => {
              const active = organ.id === selectedOrganId;
              const organImpact = getImpactMeta(organ.status);
              const colBorder = index % 3 !== 0 ? 'border-l border-[#202420]/12' : '';
              const rowBorder = index >= 3 ? 'border-t border-[#202420]/12' : '';

              return (
                <button
                  key={organ.id}
                  type="button"
                  onClick={() => setSelectedOrganId(organ.id, true)}
                  className={`relative px-3 py-2 text-left transition-colors ${colBorder} ${rowBorder} ${
                    active ? 'bg-[#F5F3ED]' : 'hover:bg-[#E7E5DF]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[9px] text-[#7E827D]">{organ.code}</span>
                    <span
                      className="inline-block h-2 w-2"
                      style={{ backgroundColor: organImpact.hex }}
                      title={organImpact.label}
                    />
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#202420]">
                    {organ.name}
                  </div>
                  {active && (
                    <div
                      className="absolute inset-x-0 bottom-0 h-[2px]"
                      style={{ backgroundColor: organImpact.hex }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {!selectedOrgan ? (
              <motion.div
                key="overview-mode"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: isAnalyzing ? 0.6 : 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="flex flex-1 flex-col"
              >
                <div className="border-b border-[#202420]/15 px-4 py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                      Whole-Body Synthesis
                    </span>
                    <span className="tabular-nums text-xs font-semibold text-[#202420]">
                      Score {analysis.overall_score}/100
                    </span>
                  </div>
                  <h3 className="mt-1 font-serif text-2xl font-normal leading-tight text-[#202420]">
                    Lifestyle summary
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#202420]/85">
                    {analysis.summary}
                  </p>

                  <details className="bv-details">
                    <summary>Impact distribution</summary>
                  <div className="mt-4">
                    <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                      Distribution Across 6 Organs
                    </div>
                    <ImpactDistributionStrip
                      categoryCounts={analysis.categoryCounts}
                      total={analysis.organList.length}
                    />
                  </div>
                  </details>
                </div>

                <details className="bv-details">
                  <summary>Nutrition and system details</summary>
                {/* Confirmed Nutrition Integration Snapshot */}
                <div className="border-b border-[#202420]/15 bg-[#E7E5DF]/30 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                      Nutrition Input Status
                    </span>
                    <Link
                      to="/nutrition"
                      className="text-[10px] font-medium text-[#48634D] hover:underline"
                    >
                      Open Nutrition →
                    </Link>
                  </div>
                  {dataMode === 'backend' && analysis.nutrition_summary ? (
                    <div className="mt-1.5 space-y-1 text-[11px] text-[#202420]">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                        <span className="font-semibold">
                          {analysis.nutrition_summary.calories_kcal ?? 'N/A'} kcal
                        </span>
                        <span className="text-[#202420]/25">·</span>
                        <span>P {analysis.nutrition_summary.protein_g ?? 'N/A'}g</span>
                        <span>C {analysis.nutrition_summary.carbohydrates_g ?? 'N/A'}g</span>
                        <span>F {analysis.nutrition_summary.fat_g ?? 'N/A'}g</span>
                        <span>Na {analysis.nutrition_summary.sodium_mg ?? 'N/A'}mg</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-wider text-[#595E59]">
                        <span>
                          {analysis.nutrition_summary.day_complete
                            ? 'Day Complete'
                            : 'Partial Day Log'}
                        </span>
                        <span>·</span>
                        <span
                          className={
                            analysis.nutrition_summary.contains_estimates
                              ? 'text-[#9A6E1F]'
                              : 'text-[#48634D]'
                          }
                        >
                          {analysis.nutrition_summary.contains_estimates
                            ? 'Includes AI Meal Estimates'
                            : 'Label / Manual Verified'}
                        </span>
                      </div>
                      {analysis.nutrition_assessment?.warnings?.length > 0 && (
                        <p className="text-[10px] text-[#595E59]">
                          {analysis.nutrition_assessment.warnings[0]}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-[11px] leading-snug text-[#595E59]">
                      {analysis.nutrition_assessment?.warnings?.[0] ||
                        'No confirmed nutrition entries logged for the active date. Non-nutrition lifestyle rules remain active.'}
                    </p>
                  )}
                </div>

                <div className="px-4 py-3">
                  <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                    Select an Organ to Inspect
                  </div>
                  <div className="divide-y divide-[#202420]/10">
                    {analysis.organList.map((organ) => {
                      const meta = getImpactMeta(organ.status);
                      return (
                        <button
                          key={organ.id}
                          type="button"
                          onClick={() => setSelectedOrganId(organ.id, true)}
                          className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-[#E7E5DF]/40"
                        >
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono text-[10px] text-[#7E827D]">
                              {organ.code}
                            </span>
                            <div>
                              <div className="text-xs font-semibold text-[#202420]">
                                {organ.name}
                              </div>
                              <div className="text-[11px] text-[#595E59]">{organ.system}</div>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-2 text-[11px] font-medium text-[#202420]">
                            <span
                              className="inline-block h-2 w-2"
                              style={{ backgroundColor: meta.hex }}
                              aria-hidden="true"
                            />
                            <span>{meta.shortLabel}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                </details>
              </motion.div>
            ) : (
              <motion.div
                key={selectedOrgan.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: isAnalyzing ? 0.6 : 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="flex flex-1 flex-col"
              >
                {/* Organ Name, System, Impact Category & Biological Function */}
                <div className="border-b border-[#202420]/15 px-4 py-4">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                    {selectedOrgan.system}
                  </div>
                  <h3 className="mt-1 font-serif text-2xl font-normal leading-tight text-[#202420]">
                    {selectedOrgan.fullName}
                  </h3>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#202420]/10 pt-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0"
                        style={{ backgroundColor: selectedImpact.hex }}
                        aria-hidden="true"
                      />
                      <span
                        className="text-xs font-semibold"
                        style={{ color: selectedImpact.hex }}
                      >
                        {selectedImpact.label}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#595E59]">
                      Impact {selectedOrgan.impact_score}/100
                    </span>
                  </div>

                  <div className="mt-3">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                      Biological Function
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#202420]/85">
                      {selectedOrgan.biologicalFunction}
                    </p>
                  </div>
                </div>

                {/* AI / Educational Explanation from Backend */}
                <div className="border-b border-[#202420]/15 bg-[#E7E5DF]/30 px-4 py-3.5">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                    {dataMode === 'backend' && analysis.ai_source === 'gemini'
                      ? 'Gemini Educational Explanation'
                      : 'Educational Lifestyle Explanation'}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#202420]">
                    {selectedOrgan.explanation}
                  </p>
                </div>

                {/* Triggered Lifestyle Factors (Real backend `reasons`) */}
                <div className="px-4 py-4">
                  <div className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                    Relevant Triggered Factors
                  </div>
                  {selectedOrgan.reasons.length === 0 ? (
                    <p className="text-xs leading-relaxed text-[#595E59]">
                      No adverse lifestyle rules were triggered for {selectedOrgan.name.toLowerCase()} under current inputs.
                    </p>
                  ) : (
                    <ol className="divide-y divide-[#202420]/10">
                      {selectedOrgan.reasons.map((reason, idx) => (
                        <li key={reason} className="flex items-baseline gap-2.5 py-2 first:pt-0 last:pb-0">
                          <span className="font-mono text-[10px] text-[#7E827D]">
                            0{idx + 1}
                          </span>
                          <span className="text-xs font-medium text-[#202420]">{reason}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </aside>
  );
}
