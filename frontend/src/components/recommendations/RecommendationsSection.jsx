import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { useSimulation } from '../../hooks/useSimulation';
import { getStatusMeta, toRomanNumeral } from '../../utilities/formatters';

export function RecommendationsSection() {
  const { analysis, applyRecommendationPatch } = useSimulation();
  const systemicMeta = getStatusMeta(analysis.systemicStatus);

  return (
    <section
      aria-label="Lifestyle Recommendations"
      className="mt-6 border border-[#202420]/15 bg-[#F5F3ED]"
    >
      {/* Top Section Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#202420]/15 px-4 py-3.5 sm:px-6">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            03 / Corrective Protocol
          </div>
          <h2 className="mt-1 font-serif text-2xl font-normal text-[#202420]">
            Targeted Lifestyle Adjustments
          </h2>
        </div>
        <div className="text-[11px] text-[#595E59]">
          Ordered by projected physiological impact
        </div>
      </div>

      {/* Asymmetric Editorial Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Synthesis Column */}
        <div className="flex flex-col justify-between border-b border-[#202420]/15 bg-[#E7E5DF]/40 p-5 sm:p-6 lg:col-span-4 lg:border-b-0 lg:border-r">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
              Systemic Synthesis
            </div>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-serif text-4xl font-normal tabular-nums text-[#202420]">
                {analysis.systemicScore}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: systemicMeta.hex }}>
                {systemicMeta.label}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#202420]/85">
              {analysis.summaryNarrative}
            </p>
          </div>

          <div className="mt-6 border-t border-[#202420]/12 pt-4 text-[11px] leading-relaxed text-[#595E59]">
            Applying a recommendation updates the corresponding habit parameter immediately so you can observe real-time organ shifts in the 3D specimen.
          </div>
        </div>

        {/* Right Recommendations Ledger */}
        <div className="divide-y divide-[#202420]/12 lg:col-span-8">
          {analysis.recommendations.map((rec, index) => (
            <motion.article
              key={rec.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2, delay: index * 0.04 }}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-6"
            >
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  <span className="font-mono text-[#202420]">
                    Protocol {toRomanNumeral(index + 1)}
                  </span>
                  <span className="text-[#202420]/25">/</span>
                  <span>{rec.targetOrgans.join(' · ')}</span>
                  <span className="text-[#202420]/25">/</span>
                  <span className="text-[#48634D]">{rec.impactEstimate}</span>
                </div>

                <h3 className="mt-1.5 font-serif text-lg font-normal text-[#202420]">
                  {rec.title}
                </h3>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#595E59]">
                  {rec.rationale}
                </p>
              </div>

              <div className="shrink-0">
                {rec.patch ? (
                  <button
                    type="button"
                    onClick={() => applyRecommendationPatch(rec.patch)}
                    className="inline-flex items-center gap-2 border border-[#202420] bg-[#F5F3ED] px-3.5 py-2 text-xs font-medium text-[#202420] transition-colors hover:bg-[#202420] hover:text-[#F5F3ED]"
                  >
                    <span>{rec.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 border border-[#48634D]/40 bg-[#48634D]/10 px-3.5 py-2 text-xs font-medium text-[#48634D]">
                    <Check className="h-3.5 w-3.5" />
                    <span>{rec.actionLabel}</span>
                  </span>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
