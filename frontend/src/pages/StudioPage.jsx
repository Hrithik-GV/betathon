import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LifestyleControlsPanel } from '../components/controls/LifestyleControlsPanel';
import { OrganInsightsPanel } from '../components/insights/OrganInsightsPanel';
import { HumanViewport } from '../components/viewport/HumanViewport';
import { useLifestyle } from '../hooks/useLifestyle';

export function StudioPage() {
  const { analysis, selectedOrganId } = useLifestyle();
  const organHref = selectedOrganId ? `/organs/${selectedOrganId}` : '/organs';

  return (
    <div className="space-y-5">
      {/* Primary 3-Region Workspace:
          Desktop (>=1280px): Controls (335px) | 3D Specimen (1fr) | Organ Monograph (350px)
          Tablet (768px-1279px): 3D Specimen full width, Controls & Monograph side-by-side below
          Mobile (<768px): Stacked single column (3D Specimen -> Controls -> Organ Monograph)
      */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-[335px_minmax(0,1fr)_350px] xl:items-start">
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
    </div>
  );
}
