import { SimulationProvider } from './context/SimulationContext';
import { DashboardPage } from './pages/DashboardPage';

export default function App() {
  return (
    <SimulationProvider>
      <DashboardPage />
    </SimulationProvider>
  );
}
