import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { LifestyleProvider } from './context/LifestyleContext';
import { NutritionProvider } from './context/NutritionContext';
import { MethodologyPage } from './pages/MethodologyPage';
import { NutritionPage } from './pages/NutritionPage';
import { OrgansPage } from './pages/OrgansPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { StudioPage } from './pages/StudioPage';
import { WhatIfPage } from './pages/WhatIfPage';

export default function App() {
  return (
    <NutritionProvider>
      <LifestyleProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<StudioPage />} />
              <Route path="/what-if" element={<WhatIfPage />} />
              <Route path="/nutrition" element={<NutritionPage />} />
              <Route path="/organs" element={<OrgansPage />} />
              <Route path="/organs/:organId" element={<OrgansPage />} />
              <Route path="/recommendations" element={<RecommendationsPage />} />
              <Route path="/methodology" element={<MethodologyPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </LifestyleProvider>
    </NutritionProvider>
  );
}
