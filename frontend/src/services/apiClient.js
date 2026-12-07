import axios from 'axios';

const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

export const REQUEST_TIMEOUT_MS = 15000;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/**
 * Extracts a clear, user-facing error descriptor from an Axios or validation error.
 */
export function normalizeApiError(error) {
  if (axios.isCancel(error) || error?.name === 'AbortError' || error?.code === 'ERR_CANCELED') {
    return { isAborted: true, message: 'Request cancelled.' };
  }

  if (error?.code === 'ECONNABORTED' || error?.message?.toLowerCase().includes('timeout')) {
    return {
      isAborted: false,
      code: 'TIMEOUT',
      message: 'Backend analysis request timed out. Please retry or use Demo Mode.',
    };
  }

  if (!error?.response) {
    return {
      isAborted: false,
      code: 'NETWORK_ERROR',
      message: `Unable to reach FastAPI backend at ${API_BASE_URL}. Verify the server is running or switch to Demo Mode.`,
    };
  }

  const { status, data } = error.response;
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
  };
}

export { API_BASE_URL };
