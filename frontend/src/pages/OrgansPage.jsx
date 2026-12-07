import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLifestyle } from '../hooks/useLifestyle';
import { getImpactMeta, IMPACT_CATEGORIES_LIST } from '../utilities/formatters';

export function OrgansPage() {
  const { organId: routeOrganId } = useParams();
  const navigate = useNavigate();
  const {
    analysis,
    dataMode,
    isAnalyzing,
    selectedOrganId,
    setSelectedOrganId,
  } = useLifestyle();

  // Sync URL param into centralized selected organ state when visiting /organs/:organId
  useEffect(() => {
    if (routeOrganId && analysis?.organs?.[routeOrganId] && routeOrganId !== selectedOrganId) {
      setSelectedOrganId(routeOrganId, false);
    }
  }, [routeOrganId, analysis, selectedOrganId, setSelectedOrganId]);

  if (!analysis) {
    return (
      <div className="flex items-center gap-2 border border-[#202420]/15 bg-[#F5F3ED] p-8 text-xs text-[#595E59]">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Loading anatomical organ records…</span>
      </div>
    );
  }

  const activeOrgan =
    analysis.organs[routeOrganId || selectedOrganId] || analysis.organList[0];
  const activeImpact = getImpactMeta(activeOrgan.status);

  const handleSelectOrgan = (id) => {
    setSelectedOrganId(id, false);
    navigate(`/organs/${id}`);
  };

  const handleInspectIn3D = (id) => {
    setSelectedOrganId(id, true);
    navigate('/');
  };

  const sourceLabel =
    dataMode === 'backend' && analysis.ai_source === 'gemini'
      ? 'FastAPI Backend · Gemini AI'
      : dataMode === 'backend'
        ? 'FastAPI Backend · Rule-Based Fallback'
        : 'Demo Mode (Backend Offline)';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#202420]/15 pb-4">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            03 / Anatomical Atlas · {sourceLabel}
          </div>
          <h1 className="mt-1 font-serif text-3xl font-normal text-[#202420]">
            Organ Atlas
          </h1>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 border border-[#202420]/25 bg-[#F5F3ED] px-3.5 py-2 text-xs font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to 3D Studio</span>
        </Link>
      </div>

      {/* Main Editorial Atlas Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 6-Organ Catalog */}
        <div className="border border-[#202420]/15 bg-[#F5F3ED] lg:col-span-4">
          <div className="border-b border-[#202420]/15 bg-[#E7E5DF]/40 px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
              Standardized Organ Index
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#595E59]">
              {IMPACT_CATEGORIES_LIST.map((cat) => (
                <span key={cat.key} className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2"
                    style={{ backgroundColor: cat.hex }}
                    aria-hidden="true"
                  />
                  <strong className="tabular-nums text-[#202420]">
                    {analysis.categoryCounts[cat.key] || 0}
                  </strong>
                  <span>{cat.shortLabel}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#202420]/12">
            {analysis.organList.map((organ) => {
              const isSelected = organ.id === activeOrgan.id;
              const impact = getImpactMeta(organ.status);
              return (
                <button
                  key={organ.id}
                  type="button"
                  onClick={() => handleSelectOrgan(organ.id)}
                  className={`flex w-full items-center justify-between gap-3 border-l-2 px-4 py-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-l-[#202420] bg-[#E7E5DF]/55'
                      : 'border-l-transparent hover:bg-[#E7E5DF]/30'
                  }`}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[10px] text-[#7E827D]">{organ.code}</span>
                    <div>
                      <div className="text-sm font-semibold text-[#202420]">
                        {organ.fullName}
                      </div>
                      <div className="text-[11px] text-[#595E59]">{organ.system}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1.5 text-xs font-medium">
                      <span
                        className="inline-block h-2 w-2"
                        style={{ backgroundColor: impact.hex }}
                        aria-hidden="true"
                      />
                      <span style={{ color: impact.hex }}>{impact.shortLabel}</span>
                    </div>
                    <div className="mt-0.5 tabular-nums font-mono text-[10px] text-[#7E827D]">
                      Impact {organ.impact_score}/100
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Detailed Organ Dossier */}
        <article className="flex flex-col justify-between border border-[#202420]/15 bg-[#F5F3ED] lg:col-span-8">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#202420]/15 px-6 py-5">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
                  Specimen Plate {activeOrgan.code} · {activeOrgan.system}
                </div>
                <h2 className="mt-1 font-serif text-3xl font-normal text-[#202420]">
                  {activeOrgan.fullName}
                </h2>
              </div>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => handleInspectIn3D(activeOrgan.id)}
                className="inline-flex items-center gap-2 border border-[#202420] bg-[#202420] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#48634D] hover:bg-[#48634D]"
              >
                <span>Inspect in 3D Specimen</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Impact Classification & Visualization Intensity */}
            <div className="grid grid-cols-1 border-b border-[#202420]/15 sm:grid-cols-3">
              <div className="px-6 py-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  Educational Impact State
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5"
                    style={{ backgroundColor: activeImpact.hex }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold" style={{ color: activeImpact.hex }}>
                    {activeImpact.label}
                  </span>
                </div>
              </div>

              <div className="border-t border-[#202420]/12 px-6 py-4 sm:border-l sm:border-t-0">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  Visualization Intensity
                </div>
                <div className="mt-1.5 tabular-nums font-serif text-2xl text-[#202420]">
                  {activeOrgan.impact_score}
                  <span className="text-xs font-sans text-[#7E827D]"> / 100</span>
                </div>
              </div>

              <div className="border-t border-[#202420]/12 px-6 py-4 sm:border-l sm:border-t-0">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  3D Animation State
                </div>
                <div className="mt-1.5 font-mono text-xs uppercase tracking-wider text-[#202420]">
                  {activeOrgan.animation}
                </div>
              </div>
            </div>

            {/* Biological Function & AI Explanation */}
            <div className="grid grid-cols-1 border-b border-[#202420]/15 md:grid-cols-2">
              <div className="px-6 py-5">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  Basic Biological Function
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#202420]/85">
                  {activeOrgan.biologicalFunction}
                </p>
              </div>

              <div className="border-t border-[#202420]/12 bg-[#E7E5DF]/35 px-6 py-5 md:border-l md:border-t-0">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                  {dataMode === 'backend' && analysis.ai_source === 'gemini'
                    ? 'Gemini Educational Explanation'
                    : 'Educational Lifestyle Explanation'}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#202420]">
                  {activeOrgan.explanation}
                </p>
              </div>
            </div>

            {/* Triggered Factors */}
            <div className="px-6 py-5">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                Relevant Triggered Lifestyle Factors
              </h3>
              {activeOrgan.reasons.length === 0 ? (
                <p className="mt-2 text-sm text-[#595E59]">
                  No adverse lifestyle rules were triggered for {activeOrgan.name.toLowerCase()} under the current habit inputs.
                </p>
              ) : (
                <ol className="mt-3 divide-y divide-[#202420]/10">
                  {activeOrgan.reasons.map((reason, idx) => (
                    <li key={reason} className="flex items-baseline gap-3 py-2.5">
                      <span className="font-mono text-xs text-[#7E827D]">0{idx + 1}</span>
                      <span className="text-sm font-medium text-[#202420]">{reason}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          <div className="border-t border-[#202420]/12 bg-[#E7E5DF]/40 px-6 py-3 text-[11px] text-[#595E59]">
            {analysis.disclaimer}
          </div>
        </article>
      </div>

      {/* Full Comparative Table */}
      <details className="bv-details">
        <summary>Compare all systems</summary>
      <section className="border border-[#202420]/15 bg-[#F5F3ED]">
        <div className="border-b border-[#202420]/15 px-6 py-3.5">
          <h2 className="font-serif text-xl font-normal text-[#202420]">
            Comparative System Summary
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#202420]/15 bg-[#E7E5DF]/50 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
                <th className="px-4 py-2.5">Plate</th>
                <th className="px-4 py-2.5">Organ</th>
                <th className="px-4 py-2.5">System</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Impact</th>
                <th className="px-4 py-2.5">Triggered Factors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202420]/10">
              {analysis.organList.map((organ) => {
                const impact = getImpactMeta(organ.status);
                return (
                  <tr key={organ.id} className="hover:bg-[#E7E5DF]/30">
                    <td className="px-4 py-3 font-mono text-[11px] text-[#7E827D]">
                      {organ.code}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#202420]">
                      <button
                        type="button"
                        onClick={() => handleSelectOrgan(organ.id)}
                        className="underline decoration-[#202420]/25 underline-offset-4 hover:decoration-[#202420]"
                      >
                        {organ.name}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-[#595E59]">{organ.system}</td>
                    <td className="px-4 py-3 font-medium" style={{ color: impact.hex }}>
                      {impact.shortLabel}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-mono">{organ.impact_score}/100</td>
                    <td className="px-4 py-3 text-[#595E59]">
                      {organ.reasons.length > 0 ? organ.reasons.join(', ') : 'None triggered'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      </details>
    </div>
  );
}
