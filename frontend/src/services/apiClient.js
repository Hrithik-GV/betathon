import axios from 'axios';

const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

export const REQUEST_TIMEOUT_MS = 15000;
export const SCANNER_TIMEOUT_MS = 45000;

const SESSION_STORAGE_KEY = 'bodyverse_nutrition_session_id';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let memorySessionId = null;
let sessionPromise = null;

export function getNutritionSessionId() {
  if (memorySessionId) return memorySessionId;
  try {
    const stored = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (stored && stored.trim()) {
      memorySessionId = stored.trim();
      return memorySessionId;
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
  return null;
}

function setNutritionSessionId(sessionId) {
  memorySessionId = sessionId || null;
  try {
    if (sessionId) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    } else {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
}

export function invalidateNutritionSession() {
  setNutritionSessionId(null);
}

/**
 * Ensures an opaque MVP nutrition session exists on the FastAPI backend
 * (`POST /api/nutrition/session`). Deduplicates concurrent session creation calls.
 */
export async function ensureNutritionSession({ forceNew = false, signal } = {}) {
  const existing = forceNew ? null : getNutritionSessionId();
  if (existing) {
    return existing;
  }

  if (forceNew) {
    invalidateNutritionSession();
  }

  if (!sessionPromise) {
    sessionPromise = apiClient
      .post('/api/nutrition/session', null, { timeout: 10000, signal })
      .then((res) => {
        const sid = res?.data?.session_id;
        if (!sid || typeof sid !== 'string') {
          throw new Error('Backend session endpoint did not return a valid session_id.');
        }
        setNutritionSessionId(sid);
        return sid;
      })
      .finally(() => {
        sessionPromise = null;
      });
  }

  return sessionPromise;
}

/**
 * Extracts a clear, user-facing error descriptor from an Axios, FastAPI detail,
 * or Member 2 structured scanner `{ success: false, error: {...} }` payload.
 */
export function normalizeApiError(error) {
  if (axios.isCancel(error) || error?.name === 'AbortError' || error?.code === 'ERR_CANCELED') {
    return {
      isAborted: true,
      code: 'ABORTED',
      message: 'Request cancelled.',
      retryable: false,
      manualEntryAvailable: false,
    };
  }

  if (error?.code === 'ECONNABORTED' || error?.message?.toLowerCase().includes('timeout')) {
    return {
      isAborted: false,
      code: 'TIMEOUT',
      message: 'Backend request timed out. Please retry or check server availability.',
      retryable: true,
      manualEntryAvailable: true,
    };
  }

  if (!error?.response) {
    return {
      isAborted: false,
      code: 'NETWORK_ERROR',
      message: `Unable to reach FastAPI backend at ${API_BASE_URL}. Verify the backend server is running.`,
      retryable: true,
      manualEntryAvailable: true,
    };
  }

  const { status, data } = error.response;

  // Structured nutrition scanner / validation error envelope
  if (data?.error && typeof data.error === 'object') {
    return {
      isAborted: false,
      code: data.error.code || `HTTP_${status}`,
      status,
      message: data.error.message || `Backend returned HTTP ${status}.`,
      retryable: Boolean(data.error.retryable),
      manualEntryAvailable:
        data.error.manual_entry_available !== undefined
          ? Boolean(data.error.manual_entry_available)
          : true,
    };
  }

  let detailMessage = '';
  if (Array.isArray(data?.detail)) {
    detailMessage = data.detail
      .map((item) => {
        const loc = Array.isArray(item?.loc) ? item.loc[item.loc.length - 1] : '';
        return loc ? `${loc}: ${item.msg}` : item?.msg;
      })
      .filter(Boolean)
      .join('; ');
  } else if (typeof data?.detail === 'string') {
    detailMessage = data.detail;
  }

  return {
    isAborted: false,
    code: `HTTP_${status}`,
    status,
    message: detailMessage || `Backend returned HTTP ${status}.`,
    retryable: status >= 500 || status === 429,
    manualEntryAvailable: true,
  };
}

export { API_BASE_URL };
