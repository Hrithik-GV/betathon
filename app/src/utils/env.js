import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_BACKEND_PORT = 8000;

/**
 * Resolves the FastAPI backend base URL for Expo across environments:
 * 1. Explicit EXPO_PUBLIC_API_URL from app/.env (local LAN IP or deployed HTTPS URL)
 * 2. Backwards-compatible fallback to EXPO_PUBLIC_API_BASE_URL if defined
 * 3. Expo dev server LAN host IP when running on a physical device
 * 4. Android emulator host loopback (10.0.2.2)
 * 5. iOS Simulator / Web localhost fallback
 */
function resolveApiBaseUrl() {
  const configured =
    process.env.EXPO_PUBLIC_API_URL || process.env.EXPO_PUBLIC_API_BASE_URL;
  if (configured && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    '';

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:${DEFAULT_BACKEND_PORT}`;
    }
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${DEFAULT_BACKEND_PORT}`;
  }

  return `http://localhost:${DEFAULT_BACKEND_PORT}`;
}

export const ENV = {
  API_BASE_URL: resolveApiBaseUrl(),
  REQUEST_TIMEOUT_MS: 15000,
  SCANNER_TIMEOUT_MS: 45000,
  HEALTH_CHECK_TIMEOUT_MS: 2000,
  ENDPOINTS: {
    ROOT: '/',
    HEALTH: '/api/health',
    ANALYZE: '/api/lifestyle/analyze',
    LIFESTYLE_DAILY: '/api/lifestyle/daily',
    LIFESTYLE_HISTORY: '/api/lifestyle/history',
    NUTRITION_SESSION: '/api/nutrition/session',
    SCAN_MEAL: '/api/nutrition/scan/meal',
    SCAN_PACKAGE: '/api/nutrition/scan/package',
    CALCULATE_PORTION: '/api/nutrition/calculate',
    NUTRITION_ENTRIES: '/api/nutrition/entries',
    NUTRITION_DAILY: '/api/nutrition/daily',
    NUTRITION_DAILY_COMPLETE: '/api/nutrition/daily/complete',
    NUTRITION_PROFILE: '/api/nutrition/profile',
  },
};
