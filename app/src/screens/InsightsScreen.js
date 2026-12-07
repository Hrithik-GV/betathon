import { OrganInsightsPanel } from '../components/insights/OrganInsightsPanel';
import { ScreenLayout } from '../components/layout/ScreenLayout';

export function InsightsScreen({ navigation }) {
  return (
    <ScreenLayout>
      <OrganInsightsPanel onFocusOrgan={() => navigation.navigate('Dashboard')} />
    </ScreenLayout>
  );
}
