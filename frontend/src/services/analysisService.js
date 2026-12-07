import {
  apiClient,
  ensureNutritionSession,
  getNutritionSessionId,
  normalizeApiError,
} from './apiClient.js';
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
 * Submits validated LifestyleInput JSON to `POST /api/lifestyle/analyze` with
 * optional `X-Session-Id` + `nutrition_date`, validates `LifestyleAnalysis`,
 * and returns display-ready data without silently falling back to mock data.
 */
export async function fetchBackendLifestyleAnalysis(
  habits,
  { nutritionDate = null, signal } = {}
) {
  const payload = buildApiPayload(habits, { nutritionDate });
  let sessionId = getNutritionSessionId();

  if (!sessionId) {
    try {
      sessionId = await ensureNutritionSession({ signal });
    } catch {
      sessionId = null;
    }
  }

  const sendRequest = async (sid) => {
    const headers = sid ? { 'X-Session-Id': sid } : {};
    return apiClient.post('/api/lifestyle/analyze', payload, {
      headers,
      signal,
    });
  };

  try {
    let response;
    try {
      response = await sendRequest(sessionId);
    } catch (innerErr) {
      if (innerErr?.response?.status === 401 && sessionId) {
        // Session expired on backend: create a fresh session and retry analysis cleanly
        const freshSid = await ensureNutritionSession({ forceNew: true, signal });
        response = await sendRequest(freshSid);
      } else {
        throw innerErr;
      }
    }

    const validated = validateBackendAnalysisResponse(response.data);
    return {
      ...formatAnalysisForDisplay(validated, { isDemo: false }),
      nutrition_summary: validated.nutrition_summary || null,
      nutrition_assessment: validated.nutrition_assessment || null,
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
