import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LifestyleControlsPanel } from '../components/controls/LifestyleControlsPanel';
import { OrganInsightsPanel } from '../components/insights/OrganInsightsPanel';
import { HumanViewport } from '../components/viewport/HumanViewport';
import { useLifestyle } from '../hooks/useLifestyle';
import { HistoryView } from '../components/insights/HistoryView';

export function StudioPage() {
  const [view, setView] = useState('current');
  const { analysis, selectedOrganId } = useLifestyle();
  const organHref = selectedOrganId ? `/organs/${selectedOrganId}` : '/organs';

  return (
    <div className="space-y-5">
      <div role="group" aria-label="Studio view" className="flex gap-1 border-b border-[#202420]/15">
        {['current', 'history'].map((mode) => <button key={mode} type="button" aria-pressed={view === mode}
          onClick={() => setView(mode)} className={`border-b-2 px-4 py-2 text-sm ${view === mode ? 'border-[#48634D] font-semibold text-[#48634D]' : 'border-transparent text-[#595E59]'}`}>
          {mode === 'current' ? 'Current' : 'History'}
        </button>)}
      </div>
      {view === 'history' ? <HistoryView /> : <>
      {/* Responsive anatomical workspace:
          Desktop (>=1280px): Controls (260px) | 3D Specimen (1fr) | Organ Insights (290px)
          Tablet (768px-1279px): 3D Specimen full width, Controls & Monograph side-by-side below
          Mobile (<768px): Stacked single column (3D Specimen -> Controls -> Organ Monograph)
      */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[260px_minmax(0,1fr)_290px] xl:items-start">
        <div className="md:col-span-2 xl:order-2 xl:col-span-1">
          <HumanViewport />
        </div>

        <div className="xl:order-1">
          <LifestyleControlsPanel />
        </div>

        <div className="space-y-3 xl:order-3">
          <OrganInsightsPanel />

          {/* Clean Cross-Page Navigation Strip */}
          <div className="grid grid-cols-2 border border-[#202420]/15 bg-[#F5F3ED] text-xs font-medium">
            <Link
              to={organHref}
              className="flex items-center justify-between px-3.5 py-2.5 text-[#202420] transition-colors hover:bg-[#E7E5DF]"
            >
              <span>Organ Atlas</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#595E59]" aria-hidden="true" />
            </Link>
            <Link
              to="/recommendations"
              className="flex items-center justify-between border-l border-[#202420]/15 px-3.5 py-2.5 text-[#202420] transition-colors hover:bg-[#E7E5DF]"
            >
              <span>
                Recommendations
                {analysis?.recommendations ? ` (${analysis.recommendations.length})` : ''}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#595E59]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
      </>}
    </div>
  );
}
