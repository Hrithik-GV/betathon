import { apiClient } from './apiClient';
import { evaluateOrganPhysiology } from '../utilities/organModel';

/**
 * Probes whether Member 2's FastAPI service is reachable.
 * Uses a short timeout so offline local simulation never stalls.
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
 * Requests AI-enriched organ analysis from FastAPI when available,
 * merging safely with the local deterministic baseline structure.
 */
export async function fetchBackendAnalysis(habits, signal) {
  const localBaseline = evaluateOrganPhysiology(habits);

  try {
    const response = await apiClient.post('/api/analyze', habits, { signal });
    const payload = response.data;

    if (!payload || typeof payload !== 'object') {
      return { data: localBaseline, source: 'local-engine' };
    }

    // Merge backend overrides cleanly onto the canonical organ schema
    const mergedOrgans = { ...localBaseline.organs };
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

    const organList = localBaseline.organList.map((item) => mergedOrgans[item.id]);

    return {
      data: {
        ...localBaseline,
        ...payload,
        organs: mergedOrgans,
        organList,
        recommendations: Array.isArray(payload.recommendations)
          ? payload.recommendations
          : localBaseline.recommendations,
      },
      source: 'fastapi-ai',
    };
  } catch {
    return { data: localBaseline, source: 'local-engine' };
  }
}
