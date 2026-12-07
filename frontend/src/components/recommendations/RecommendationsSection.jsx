import { motion } from 'framer-motion';
import { useLifestyle } from '../../hooks/useLifestyle';
import {
  getImpactMeta,
  IMPACT_CATEGORIES_LIST,
  toRomanNumeral,
} from '../../utilities/formatters';

export function RecommendationsSection() {
  const { analysis, dataMode } = useLifestyle();

  if (!analysis) {
    return null;
  }

  const overallMeta = getImpactMeta(analysis.overallCategory);
  const totalOrgans = analysis.organList.length;

  const modeBadge =
    dataMode === 'backend' && analysis.ai_source === 'gemini'
      ? 'FastAPI · Gemini AI'
      : dataMode === 'backend'
        ? 'FastAPI · Rule-Based Fallback'
        : 'Demo Mode · Backend Offline';

  return (
    <section
      aria-label="Lifestyle Recommendations"
      className="mt-6 border border-[#202420]/15 bg-[#F5F3ED]"
    >
      {/* Top Section Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#202420]/15 px-4 py-3.5 sm:px-6">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            03 / Lifestyle Recommendations
          </div>
          <h2 className="mt-1 font-serif text-2xl font-normal text-[#202420]">
            Educational Suggestions & Summary
          </h2>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-wider text-[#595E59]">
          {modeBadge}
        </div>
      </div>

      {/* Asymmetric Editorial Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Synthesis Column */}
        <div className="flex flex-col justify-between border-b border-[#202420]/15 bg-[#E7E5DF]/40 p-5 sm:p-6 lg:col-span-4 lg:border-b-0 lg:border-r">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
              Overall Lifestyle Score
            </div>

            <div className="mt-2 flex items-baseline gap-3">
              <span className="font-serif text-4xl font-normal tabular-nums text-[#202420]">
                {analysis.overall_score}
              </span>
              <span className="text-xs font-medium" style={{ color: overallMeta.hex }}>
                {overallMeta.label}
              </span>
            </div>

            <div className="mt-4">
              <div className="flex h-2 w-full overflow-hidden border border-[#202420]/15 bg-[#F5F3ED]">
                {IMPACT_CATEGORIES_LIST.map((cat) => {
                  const count = analysis.categoryCounts[cat.key] || 0;
                  if (count === 0) return null;
                  return (
                    <div
                      key={cat.key}
                      style={{
                        width: `${(count / Math.max(1, totalOrgans)) * 100}%`,
                        backgroundColor: cat.hex,
                      }}
                    />
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#595E59]">
                {IMPACT_CATEGORIES_LIST.map((cat) => (
                  <span key={cat.key}>
                    <strong className="tabular-nums text-[#202420]">
                      {analysis.categoryCounts[cat.key] || 0}
                    </strong>{' '}
                    {cat.shortLabel}
                  </span>
                ))}
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#202420]/85">
              {analysis.summary}
            </p>

            {analysis.motivational_message && (
              <p className="mt-3 border-l-2 border-[#48634D]/50 pl-3 font-serif text-sm italic text-[#202420]">
                {analysis.motivational_message}
              </p>
            )}
          </div>

          <div className="mt-6 border-t border-[#202420]/12 pt-4 text-[11px] leading-relaxed text-[#595E59]">
            {analysis.disclaimer}
          </div>
        </div>

        {/* Right Recommendations Ledger (directly from backend recommendations array) */}
        <div className="divide-y divide-[#202420]/12 lg:col-span-8">
          {analysis.recommendations.map((recText, index) => (
            <motion.article
              key={`${index}-${recText}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2, delay: index * 0.04 }}
              className="flex flex-col gap-1.5 p-5 sm:px-6"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Recommendation {toRomanNumeral(index + 1)}
              </div>
              <p className="font-serif text-lg leading-snug text-[#202420]">{recText}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
