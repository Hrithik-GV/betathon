import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLifestyle } from '../hooks/useLifestyle';
import { useModelAvailability } from '../hooks/useModelAvailability';
import { API_BASE_URL } from '../services/apiClient';
import { IMPACT_CATEGORIES_LIST } from '../utilities/formatters';
import { ORGANS_CATALOG } from '../utilities/organModel';

export function MethodologyPage() {
  const { analysis, dataMode, backendConnected, isAnalyzing, probeBackend } = useLifestyle();
  const { modelFilename, isModelAvailable } = useModelAvailability();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#202420]/15 pb-4">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            05 / System Documentation & Scope
          </div>
          <h1 className="mt-1 font-serif text-3xl font-normal text-[#202420]">
            Methodology
          </h1>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 border border-[#202420]/25 bg-[#F5F3ED] px-3.5 py-2 text-xs font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Open 3D Studio</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Educational Scope & Impact Legend */}
        <section className="space-y-5 border border-[#202420]/15 bg-[#F5F3ED] p-6 lg:col-span-7">
          <div>
            <h2 className="font-serif text-2xl font-normal text-[#202420]">
              Educational Simulation Purpose
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#202420]/85">
              BODYVERSE visualizes how everyday lifestyle habits—sleep duration, hydration,
              movement, nutrition, stress, screen exposure, smoking, and alcohol—relate to six
              major anatomical systems inside an interactive 3D human model.
            </p>
            <p className="mt-2 border-l-2 border-[#B84F38]/60 pl-3 text-xs leading-relaxed text-[#595E59]">
              This application is strictly an educational visualization exhibit. It does not
              diagnose diseases, calculate clinical risk probabilities, or replace medical care.
            </p>
          </div>

          <div className="border-t border-[#202420]/12 pt-5">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
              Three-Tier Visualization Key
            </h3>
            <div className="mt-3 divide-y divide-[#202420]/10">
              {IMPACT_CATEGORIES_LIST.map((cat) => (
                <div key={cat.key} className="flex items-start gap-3 py-3">
                  <span
                    className="mt-1 inline-block h-3 w-3 shrink-0"
                    style={{ backgroundColor: cat.hex }}
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#202420]">{cat.label}</div>
                    <div className="mt-0.5 text-xs text-[#595E59]">
                      {cat.key === 'normal' &&
                        'Backend state "normal" (impact score 0–29). Habit inputs sit within supportive ranges.'}
                      {cat.key === 'warning' &&
                        'Backend state "warning" (impact score 30–59). Moderate habit rules triggered; room for improvement.'}
                      {cat.key === 'critical' &&
                        'Backend state "critical" (impact score 60–100). Multiple or high-intensity lifestyle rules triggered.'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Runtime System Status */}
        <details className="bv-details self-start lg:col-span-5">
<summary>Integration and anatomical systems</summary>
<div className="space-y-5 p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-2xl font-normal text-[#202420]">
                Integration Status
              </h2>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={probeBackend}
                className="inline-flex items-center gap-1.5 border border-[#202420]/25 px-2.5 py-1 text-[11px] font-medium text-[#202420] hover:border-[#202420] hover:bg-[#E7E5DF] disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${isAnalyzing ? 'animate-spin' : ''}`} />
                <span>Check API</span>
              </button>
            </div>

            <dl className="mt-4 divide-y divide-[#202420]/10 text-xs">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#595E59]">Backend Base URL</dt>
                <dd className="font-mono text-[#202420]">{API_BASE_URL}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#595E59]">Backend Health</dt>
                <dd
                  className={`font-semibold ${
                    backendConnected ? 'text-[#48634D]' : 'text-[#B84F38]'
                  }`}
                >
                  {backendConnected === null
                    ? 'Checking…'
                    : backendConnected
                      ? 'Healthy (/api/health)'
                      : 'Offline / Unreachable'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#595E59]">Active Data Source</dt>
                <dd className="font-mono text-[#202420]">
                  {dataMode === 'backend' ? analysis?.ai_source : 'demo_offline'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#595E59]">3D Specimen Asset</dt>
                <dd className="font-mono text-[#202420]">
                  {isModelAvailable ? `/models/${modelFilename}` : 'Placeholder Geometry'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-[#202420]/12 pt-4">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
              Mapped Anatomical Systems
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#202420]">
              {ORGANS_CATALOG.map((organ) => (
                <li key={organ.id} className="flex items-baseline justify-between">
                  <span>
                    <span className="mr-2 font-mono text-[10px] text-[#7E827D]">
                      {organ.code}
                    </span>
                    {organ.fullName}
                  </span>
                  <span className="text-[11px] text-[#595E59]">{organ.system}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
</details>
      </div>
    </div>
  );
}
