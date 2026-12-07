import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Focus } from 'lucide-react';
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
    isAnalyzing,
    selectedOrgan,
    selectedOrganId,
    setSelectedOrganId,
    clearSelectedOrgan,
    setCameraView,
    applyRecommendationPatch,
  } = useLifestyle();

  const selectedImpact = selectedOrgan
    ? getImpactMeta(selectedOrgan.impactCategory)
    : getImpactMeta(analysis.overallCategory);

  return (
    <aside
      aria-label="Organ Information and Educational Insights"
      className="flex flex-col border border-[#202420]/15 bg-[#F5F3ED]"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-[#202420]/15 px-4 py-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            02 / {selectedOrgan ? 'Organ Monograph' : 'Anatomical Overview'}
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

      {/* Educational Simulation Notice */}
      <div className="border-b border-[#202420]/12 bg-[#E7E5DF]/65 px-4 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#595E59]">
        {analysis.dataLabel}
      </div>

      {/* Compact Organ Navigation Index */}
      <div className="grid grid-cols-3 border-b border-[#202420]/15 bg-[#E7E5DF]/35">
        {analysis.organList.map((organ, index) => {
          const active = organ.id === selectedOrganId;
          const organImpact = getImpactMeta(organ.impactCategory);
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

      {/* Main Content: Overview Mode vs Selected Organ Monograph */}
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
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Whole-Body Synthesis
              </div>
              <h3 className="mt-1 font-serif text-2xl font-normal leading-tight text-[#202420]">
                Lifestyle Impact Overview
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#595E59]">
                {analysis.overviewSummary}
              </p>

              <div className="mt-4">
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  Distribution Across 6 Systems
                </div>
                <ImpactDistributionStrip
                  categoryCounts={analysis.categoryCounts}
                  total={analysis.organList.length}
                />
              </div>
            </div>

            <div className="px-4 py-3">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Select an Organ to Inspect
              </div>
              <div className="divide-y divide-[#202420]/10">
                {analysis.organList.map((organ) => {
                  const meta = getImpactMeta(organ.impactCategory);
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
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#202420]">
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
            {/* 1. Organ Name, System & Educational Impact Category */}
            <div className="border-b border-[#202420]/15 px-4 py-4">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                {selectedOrgan.system}
              </div>
              <h3 className="mt-1 font-serif text-2xl font-normal leading-tight text-[#202420]">
                {selectedOrgan.fullName}
              </h3>

              <div className="mt-3 flex items-center gap-2 border-t border-[#202420]/10 pt-3">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0"
                  style={{ backgroundColor: selectedImpact.hex }}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold" style={{ color: selectedImpact.hex }}>
                  {selectedImpact.label}
                </span>
              </div>

              {/* 2. Basic Biological Function */}
              <div className="mt-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  Biological Function
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#202420]/85">
                  {selectedOrgan.biologicalFunction}
                </p>
              </div>
            </div>

            {/* 3. Explanation of Potential Lifestyle Effects */}
            <div className="border-b border-[#202420]/15 bg-[#E7E5DF]/30 px-4 py-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Potential Lifestyle Effects
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#202420]">
                {selectedOrgan.potentialEffectsSummary}
              </p>
            </div>

            {/* 4. Relevant Lifestyle Factors (Numbered Editorial Observations) */}
            <div className="border-b border-[#202420]/15 px-4 py-4">
              <div className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Relevant Lifestyle Factors
              </div>
              <ol className="divide-y divide-[#202420]/10">
                {selectedOrgan.relevantFactors.map((factor, idx) => {
                  const factorImpact = getImpactMeta(factor.category);
                  return (
                    <li key={factor.factorKey} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[10px] text-[#7E827D]">
                            0{idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-[#202420]">
                            {factor.factorLabel}
                          </span>
                        </div>
                        <span className="tabular-nums text-[11px] font-medium text-[#595E59]">
                          {factor.observedValue}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 pl-5">
                        <span
                          className="inline-block h-1.5 w-1.5"
                          style={{ backgroundColor: factorImpact.hex }}
                          aria-hidden="true"
                        />
                        <span
                          className="text-[10px] font-semibold uppercase tracking-wider"
                          style={{ color: factorImpact.hex }}
                        >
                          {factorImpact.shortLabel}
                        </span>
                      </div>

                      <p className="mt-1 pl-5 text-[11px] leading-relaxed text-[#595E59]">
                        {factor.effectExplanation}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* 5. Practical Lifestyle Improvement Suggestions */}
            <div className="px-4 py-4">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Practical Suggestions
              </div>
              <ol className="space-y-2.5">
                {selectedOrgan.practicalSuggestions.map((sug, idx) => (
                  <li key={sug.id} className="text-xs leading-relaxed text-[#202420]">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-[10px] text-[#7E827D]">
                        {idx + 1}.
                      </span>
                      <div className="flex-1">
                        <p>{sug.text}</p>
                        {sug.patch && sug.actionLabel && (
                          <button
                            type="button"
                            disabled={isAnalyzing}
                            onClick={() => applyRecommendationPatch(sug.patch)}
                            className="mt-1.5 inline-flex items-center gap-1.5 border border-[#202420]/30 bg-[#F5F3ED] px-2.5 py-1 text-[11px] font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#202420] hover:text-[#F5F3ED] disabled:opacity-50"
                          >
                            <span>{sug.actionLabel}</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
}
