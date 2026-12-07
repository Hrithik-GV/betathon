import { RefreshCw, RotateCcw } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useLifestyle } from '../../hooks/useLifestyle';
import { getImpactMeta } from '../../utilities/formatters';

const NAV_ITEMS = [
  { to: '/', index: '01', label: '3D Studio', end: true },
  { to: '/what-if', index: '02', label: 'What-If Simulator', end: false },
  { to: '/nutrition', index: '03', label: 'Nutrition', end: false },
  { to: '/organs', index: '04', label: 'Organ Atlas', end: false },
  { to: '/recommendations', index: '05', label: 'Recommendations', end: false },
  { to: '/methodology', index: '06', label: 'Methodology', end: false },
];

export function Header() {
  const {
    analysis,
    dataMode,
    backendConnected,
    isAnalyzing,
    hasPendingChanges,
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
      {/* Top Masthead Row */}
      <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-baseline gap-3 sm:gap-4">
          <Link
            to="/"
            className="font-serif text-2xl font-medium tracking-[-0.025em] text-[#202420] sm:text-[26px]"
          >
            BODYVERSE
          </Link>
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

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={resetLifestyle}
            className="inline-flex items-center gap-1.5 border border-[#202420]/20 bg-[#F5F3ED] px-3 py-1.5 text-[11px] font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Editorial Navigation Strip */}
      <nav
        aria-label="Primary sections"
        className="border-t border-[#202420]/10 bg-[#E7E5DF]/35"
      >
        <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-4 overflow-x-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-stretch">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex shrink-0 items-baseline gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors sm:px-4 ${
                    isActive
                      ? 'border-[#202420] bg-[#F5F3ED] text-[#202420]'
                      : 'border-transparent text-[#595E59] hover:text-[#202420]'
                  }`
                }
              >
                <span className="font-mono text-[10px] text-[#7E827D]">{item.index}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>

          {hasPendingChanges && (
            <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#B84F38] sm:inline">
              Inputs Modified · Pending Analysis
            </span>
          )}
        </div>
      </nav>
    </header>
  );
}
