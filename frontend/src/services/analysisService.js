import { apiClient, normalizeApiError } from './apiClient.js';
import {
  buildApiPayload,
  validateBackendAnalysisResponse,
} from '../utilities/lifestyleValidation.js';
import { formatAnalysisForDisplay } from '../utilities/organModel.js';

/**
 * Probes Member 2's FastAPI health endpoint: GET /api/health.
 */
export async function checkBackendHealth(signal) {
  try {
    const response = await apiClient.get('/api/health', {
      timeout: 1500,
      signal,
    });
    return response.status === 200 && response.data?.status === 'healthy';
  } catch {
    return false;
  }
}

/**
 * Submits validated LifestyleInput JSON to POST /api/lifestyle/analyze,
 * validates the returned LifestyleAnalysis response schema, and returns
 * display-ready data without silently falling back to mock data.
 */
export async function fetchBackendLifestyleAnalysis(
  habits,
  { derivedDietTier = 'low', signal } = {}
) {
  const payload = buildApiPayload(habits, derivedDietTier);

  try {
    const response = await apiClient.post('/api/lifestyle/analyze', payload, {
      signal,
    });

    const validated = validateBackendAnalysisResponse(response.data);
    return {
      ...formatAnalysisForDisplay(validated, { isDemo: false }),
      analyzedAt: new Date().toISOString(),
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    const wrapped = new Error(normalized.message);
    wrapped.isAborted = normalized.isAborted;
    wrapped.code = normalized.code;
    wrapped.status = normalized.status;
    throw wrapped;
  }
}
