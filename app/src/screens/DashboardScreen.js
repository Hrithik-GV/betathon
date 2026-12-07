import { useRef, useState } from 'react';
import { LifestyleControlsPanel } from '../components/controls/LifestyleControlsPanel';
import { OrganInsightsPanel } from '../components/insights/OrganInsightsPanel';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { RecommendationsSection } from '../components/recommendations/RecommendationsSection';
import { HumanViewport } from '../components/viewport/HumanViewport';

/**
 * Full mobile adaptation of frontend/src/pages/DashboardPage.jsx
 * preserving the mobile stacking order:
 * 3D Specimen -> Habit Parameters -> Organ Insights -> Recommendations -> Footer.
 */
export function DashboardScreen() {
  const scrollRef = useRef(null);
  const [scrollEnabled, setScrollEnabled] = useState(true);

  const handleFocusOrgan = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <ScreenLayout
      scrollRef={scrollRef}
      scrollEnabled={scrollEnabled}
      withKeyboardAvoiding
    >
      <HumanViewport onInteractionChange={(active) => setScrollEnabled(!active)} />
      <LifestyleControlsPanel />
      <OrganInsightsPanel onFocusOrgan={handleFocusOrgan} />
      <RecommendationsSection />
    </ScreenLayout>
  );
}
