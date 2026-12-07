import { apiClient } from './apiClient';
import { runMockLifestyleAnalysis } from './mockAnalysisService';

/**
 * Probes whether Member 2's FastAPI service is reachable.
 */
export async function checkBackendHealth() {
  try {
    const response = await apiClient.get('/health', { timeout: 1000 });
    return response.status >= 200 && response.status < 300;
  } catch {
    return false;
  }
}

/**
 * Submits validated lifestyle inputs to Member 2's FastAPI backend when online,
 * or falls back cleanly to the temporary mock demonstration service.
 */
export async function analyzeLifestyleInputs(
  habits,
  { preferBackend = false, signal, immediateMock = false } = {}
) {
  if (preferBackend) {
    try {
      const response = await apiClient.post('/api/analyze', habits, { signal });
      const payload = response.data;

      if (payload && typeof payload === 'object') {
        const demoFallback = await runMockLifestyleAnalysis(habits, { immediate: true });
        const mergedOrgans = { ...demoFallback.organs };

        if (payload.organs && typeof payload.organs === 'object') {
          Object.keys(mergedOrgans).forEach((organId) => {
            if (payload.organs[organId]) {
              mergedOrgans[organId] = {
                ...mergedOrgans[organId],
                ...payload.organs[organId],
              };
            }
          });
        }

        const organList = demoFallback.organList.map((item) => mergedOrgans[item.id]);

        return {
          data: {
            ...demoFallback,
            ...payload,
            isDemonstrationData: false,
            dataLabel: 'FASTAPI ANALYSIS RESPONSE',
            organs: mergedOrgans,
            organList,
            recommendations: Array.isArray(payload.recommendations)
              ? payload.recommendations
              : demoFallback.recommendations,
            analyzedAt: new Date().toISOString(),
          },
          source: 'fastapi-ai',
        };
      }
    } catch (error) {
      if (error?.name === 'AbortError' || error?.code === 'ERR_CANCELED') {
        throw error;
      }
      // Fall through to demonstration mock service if backend fails
    }
  }

  const mockData = await runMockLifestyleAnalysis(habits, {
    signal,
    immediate: immediateMock,
  });

  return {
    data: mockData,
    source: 'mock-demo',
  };
}
