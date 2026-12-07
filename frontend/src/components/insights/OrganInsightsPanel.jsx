import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Focus } from 'lucide-react';
import { useLifestyle } from '../../hooks/useLifestyle';
import { getStatusMeta } from '../../utilities/formatters';

export function OrganInsightsPanel() {
  const {
    analysis,
    isAnalyzing,
    selectedOrgan,
    selectedOrganId,
    setSelectedOrganId,
    setCameraView,
  } = useLifestyle();

  const statusMeta = getStatusMeta(selectedOrgan.status);

  return (
    <aside
      aria-label="Organ Information and Physiological Insights"
      className="flex flex-col border border-[#202420]/15 bg-[#F5F3ED]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#202420]/15 px-4 py-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            02 / Organ Monograph
          </div>
          <h2 className="mt-1 font-serif text-xl font-normal text-[#202420]">
            Anatomical Insights
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setCameraView('focused')}
          className="inline-flex items-center gap-1.5 border border-[#202420]/20 px-2.5 py-1 text-[11px] font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF]"
          title="Zoom specimen camera to this organ"
        >
          <Focus className="h-3 w-3" />
          <span>Locate</span>
        </button>
      </div>

      {/* Explicit Demonstration Data Banner */}
      {analysis.isDemonstrationData && (
        <div className="border-b border-[#202420]/12 bg-[#E7E5DF]/70 px-4 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#595E59]">
          {analysis.dataLabel}
        </div>
      )}

      {/* 6-Organ Index Grid */}
      <div className="grid grid-cols-3 border-b border-[#202420]/15 bg-[#E7E5DF]/40">
        {analysis.organList.map((organ, index) => {
          const active = organ.id === selectedOrganId;
          const organMeta = getStatusMeta(organ.status);
          const colBorder = index % 3 !== 0 ? 'border-l border-[#202420]/12' : '';
          const rowBorder = index >= 3 ? 'border-t border-[#202420]/12' : '';

          return (
            <button
              key={organ.id}
              type="button"
              onClick={() => setSelectedOrganId(organ.id)}
              className={`relative px-3 py-2.5 text-left transition-colors ${colBorder} ${rowBorder} ${
                active ? 'bg-[#F5F3ED]' : 'hover:bg-[#E7E5DF]/70'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[9px] text-[#7E827D]">{organ.code}</span>
                <span
                  className="tabular-nums text-[11px] font-semibold"
                  style={{ color: organMeta.hex }}
                >
                  {organ.score}
                </span>
              </div>
              <div className="mt-0.5 text-xs font-medium text-[#202420]">
                {organ.shortName}
              </div>
              {active && (
                <div
                  className="absolute inset-x-0 bottom-0 h-[2px]"
                  style={{ backgroundColor: organMeta.hex }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Monograph Body */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedOrgan.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: isAnalyzing ? 0.6 : 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="flex flex-1 flex-col justify-between"
        >
          {/* Identity & Illustrative Indicator */}
          <div className="border-b border-[#202420]/15 px-4 py-4">
            <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#595E59]">
              {selectedOrgan.latinName}
            </div>
            <h3 className="mt-1 font-serif text-2xl font-normal leading-tight text-[#202420]">
              {selectedOrgan.name}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#595E59]">
              {selectedOrgan.summary}
            </p>

            {/* Illustrative Habit Alignment Meter */}
            <div className="mt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  Demo Habit Alignment
                </span>
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: statusMeta.hex }}
                  >
                    {statusMeta.label}
                  </span>
                  <span className="tabular-nums text-lg font-semibold text-[#202420]">
                    {selectedOrgan.score}
                    <span className="text-xs font-normal text-[#7E827D]">/100</span>
                  </span>
                </div>
              </div>

              <div className="mt-2 h-1.5 w-full bg-[#E7E5DF]">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${selectedOrgan.score}%`,
                    backgroundColor: statusMeta.hex,
                  }}
                />
              </div>
            </div>
          </div>

          {/* 3-Column Qualitative Habit Links */}
          <div className="grid grid-cols-3 border-b border-[#202420]/15">
            {selectedOrgan.metrics.map((metric, idx) => (
              <div
                key={metric.label}
                className={`px-3 py-3 ${idx > 0 ? 'border-l border-[#202420]/12' : ''}`}
              >
                <div className="text-[10px] leading-tight text-[#595E59]">
                  {metric.label}
                </div>
                <div className="mt-1 tabular-nums text-xs font-semibold text-[#202420]">
                  {metric.value}
                </div>
              </div>
            ))}
          </div>

          {/* Habit Drivers Ledger */}
          <div className="px-4 py-4">
            <div className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
              Primary Habit Drivers
            </div>
            <div className="divide-y divide-[#202420]/10">
              {selectedOrgan.drivers.map((driver) => {
                const isPositive = driver.direction === 'positive';
                return (
                  <div key={driver.label} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#202420]">
                        {isPositive ? (
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#48634D]" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5 text-[#B84F38]" />
                        )}
                        <span>{driver.label}</span>
                      </div>
                      <span
                        className={`font-mono text-[10px] font-semibold uppercase ${
                          isPositive ? 'text-[#48634D]' : 'text-[#B84F38]'
                        }`}
                      >
                        {isPositive ? 'Supportive' : 'Load Factor'}
                      </span>
                    </div>
                    <p className="mt-1 pl-5 text-[11px] leading-relaxed text-[#595E59]">
                      {driver.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </aside>
  );
}
