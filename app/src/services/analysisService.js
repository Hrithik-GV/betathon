import { ENV } from '../utils/env';
import {
  buildApiPayload,
  validateBackendAnalysisResponse,
} from '../utils/lifestyleValidation';
import { formatAnalysisForDisplay } from '../utils/organModel';
import { apiClient, normalizeApiError } from './apiClient';

/**
 * Probes the FastAPI root endpoint: GET /.
 */
export async function fetchBackendRootInfo(signal) {
  const response = await apiClient.get(ENV.ENDPOINTS.ROOT, {
    timeout: ENV.HEALTH_CHECK_TIMEOUT_MS,
    signal,
  });
  return response.data;
}

/**
 * Probes the FastAPI health endpoint: GET /api/health.
 */
export async function checkBackendHealth(signal) {
  try {
    const response = await apiClient.get(ENV.ENDPOINTS.HEALTH, {
      timeout: ENV.HEALTH_CHECK_TIMEOUT_MS,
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
export async function fetchBackendLifestyleAnalysis(habits, { signal } = {}) {
  const payload = buildApiPayload(habits);

  try {
    const response = await apiClient.post(ENV.ENDPOINTS.ANALYZE, payload, {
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
