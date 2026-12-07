import { RefreshCw, RotateCcw } from 'lucide-react';
import { useLifestyle } from '../../hooks/useLifestyle';
import { getImpactMeta } from '../../utilities/formatters';

export function Header() {
  const {
    analysis,
    dataMode,
    backendConnected,
    isAnalyzing,
    resetLifestyle,
    probeBackend,
  } = useLifestyle();

  const overallMeta = analysis ? getImpactMeta(analysis.overallCategory) : null;

  const sourceLabel = isAnalyzing
    ? 'Analyzing…'
    : dataMode === 'backend' && analysis?.ai_source === 'gemini'
      ? 'Backend · Gemini AI'
      : dataMode === 'backend' && analysis?.ai_source === 'rule_based_fallback'
        ? 'Backend · Rule Fallback'
        : backendConnected === null
          ? 'Checking Backend…'
          : 'Demo Mode (Offline)';

  return (
    <header className="border-b border-[#202420]/15 bg-[#F5F3ED]">
      <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Wordmark & Editorial Subtitle */}
        <div className="flex items-baseline gap-3 sm:gap-4">
          <a
            href="#top"
            className="font-serif text-2xl font-medium tracking-[-0.025em] text-[#202420] sm:text-[26px]"
          >
            BODYVERSE
          </a>
          <span className="hidden h-3.5 w-px bg-[#202420]/20 sm:inline-block" aria-hidden="true" />
          <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-[#595E59] sm:inline">
            Interactive Lifestyle & Anatomy Atlas
          </span>
        </div>

        {/* Status & Actions */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {analysis && overallMeta && (
            <div className="flex items-center gap-2 text-xs">
              <span
                className="inline-block h-2 w-2"
                style={{ backgroundColor: overallMeta.hex }}
                aria-hidden="true"
              />
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Lifestyle Score
              </span>
              <span className="tabular-nums font-semibold text-[#202420]">
                {analysis.overall_score}
                <span className="font-normal text-[#7E827D]">/100</span>
              </span>
            </div>
          )}

          <span className="hidden h-4 w-px bg-[#202420]/15 md:inline-block" aria-hidden="true" />

          {/* Backend Connection / Source Indicator */}
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={probeBackend}
            className="hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59] transition-colors hover:text-[#202420] disabled:opacity-50 md:inline-flex"
            title="Check FastAPI backend connection and refresh"
          >
            <span
              className={`inline-block h-1.5 w-1.5 ${
                dataMode === 'backend' && backendConnected ? 'bg-[#48634D]' : 'bg-[#B3832D]'
              }`}
            />
            <span>{sourceLabel}</span>
            <RefreshCw className={`h-2.5 w-2.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
          </button>

          {/* Reset Action */}
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={resetLifestyle}
            className="inline-flex items-center gap-1.5 border border-[#202420]/20 bg-[#F5F3ED] px-3 py-1.5 text-[11px] font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Lifestyle</span>
          </button>
        </div>
      </div>
    </header>
  );
}
