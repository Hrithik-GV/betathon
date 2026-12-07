import { LifestyleProvider } from './context/LifestyleContext';
import { DashboardPage } from './pages/DashboardPage';

export default function App() {
  return (
    <LifestyleProvider>
      <DashboardPage />
    </LifestyleProvider>
  );
}
