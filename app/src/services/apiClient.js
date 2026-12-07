import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { ENV } from '../utils/env';

const { API_BASE_URL, REQUEST_TIMEOUT_MS, SCANNER_TIMEOUT_MS } = ENV;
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
  return memorySessionId;
}

async function persistSessionId(sessionId) {
  memorySessionId = sessionId || null;
  try {
    if (sessionId) {
      await AsyncStorage.setItem(SESSION_STORAGE_KEY, sessionId);
    } else {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore AsyncStorage restrictions
  }
}

export async function invalidateNutritionSession() {
  await persistSessionId(null);
}

/**
 * Ensures an opaque MVP nutrition session exists on the FastAPI backend
 * (`POST /api/nutrition/session`). Restores from AsyncStorage if available
 * and deduplicates concurrent session creation calls.
 */
export async function ensureNutritionSession({ forceNew = false, signal } = {}) {
  if (!forceNew && memorySessionId) {
    return memorySessionId;
  }

  if (!forceNew) {
    try {
      const stored = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
      if (stored && stored.trim()) {
        memorySessionId = stored.trim();
        return memorySessionId;
      }
    } catch {
      // Ignore AsyncStorage read errors
    }
  } else {
    await invalidateNutritionSession();
  }

  if (!sessionPromise) {
    sessionPromise = apiClient
      .post(ENV.ENDPOINTS.NUTRITION_SESSION, null, { timeout: 10000, signal })
      .then(async (res) => {
        const sid = res?.data?.session_id;
        if (!sid || typeof sid !== 'string') {
          throw new Error('Backend session endpoint did not return a valid session_id.');
        }
        await persistSessionId(sid);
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
 * or structured scanner `{ success: false, error: {...} }` payload.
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
      message: 'Backend request timed out. Please retry or use Demo Mode.',
      retryable: true,
      manualEntryAvailable: true,
    };
  }

  if (!error?.response) {
    return {
      isAborted: false,
      code: 'NETWORK_ERROR',
      message: `Unable to reach FastAPI backend at ${API_BASE_URL}. Verify the server is running or switch to Demo Mode.`,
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

export { API_BASE_URL, SCANNER_TIMEOUT_MS };
