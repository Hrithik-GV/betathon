import { MethodologyFooter } from '../components/common/MethodologyFooter';
import { LifestyleControlsPanel } from '../components/controls/LifestyleControlsPanel';
import { OrganInsightsPanel } from '../components/insights/OrganInsightsPanel';
import { Header } from '../components/layout/Header';
import { RecommendationsSection } from '../components/recommendations/RecommendationsSection';
import { HumanViewport } from '../components/viewport/HumanViewport';

export function DashboardPage() {
  return (
    <div id="top" className="min-h-screen bg-[#F5F3ED] text-[#202420]">
      <Header />

      <main className="mx-auto max-w-[1520px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        {/* Primary 3-Region Workspace:
            Desktop (>=1280px): Controls (305px) | 3D Specimen (1fr) | Organ Monograph (355px)
            Tablet (768px-1279px): 3D Specimen full width, Controls & Monograph side-by-side below
            Mobile (<768px): Stacked single column (3D Specimen -> Controls -> Organ Monograph)
        */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-[305px_minmax(0,1fr)_355px] xl:items-start">
          {/* Central 3D Specimen Viewport (shown first on mobile/tablet for immediate visual context, middle column on xl) */}
          <div className="md:col-span-2 xl:order-2 xl:col-span-1">
            <HumanViewport />
          </div>

          {/* Left Lifestyle Habit Controls */}
          <div className="xl:order-1">
            <LifestyleControlsPanel />
          </div>

          {/* Right Organ Monograph & Insights */}
          <div className="xl:order-3">
            <OrganInsightsPanel />
          </div>
        </div>

        {/* Section 03: Corrective Protocol & Recommendations */}
        <RecommendationsSection />

        <MethodologyFooter />
      </main>
    </div>
  );
}
