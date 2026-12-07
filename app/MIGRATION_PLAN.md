# BODYVERSE Mobile Migration Plan

This document tracks the migration of the **BODYVERSE** web application (`frontend/`) to the native **React Native + Expo** mobile application (`app/`), preserving full compatibility with the existing FastAPI backend (`backend/`).

---

## 1. Architecture & Technology Mapping

| Layer | Website (`frontend/`) | Mobile App (`app/`) | Status |
|---|---|---|---|
| Framework | React 19 + Vite | React Native 0.88 + Expo SDK 58 | **Done** |
| Language | JavaScript (`.jsx`, `.js`) | JavaScript (`.js`) | **Done** |
| Styling | Tailwind CSS v4 + CSS custom properties (`tokens.css`) | React Native `StyleSheet` + `src/theme/tokens.js` | **Done** |
| Typography | Google Fonts CSS (`Manrope`, `Newsreader`) + system mono | `expo-font` + `@expo-google-fonts/manrope` + `@expo-google-fonts/newsreader` + platform mono | **Done** |
| Navigation | Single-page anchor (`#top`) | `@react-navigation/native` + `@react-navigation/bottom-tabs` (`Dashboard`, `Habits`, `Insights`, `Recommendations`) | **Done** |
| Safe Areas & Keyboard | Browser viewport | `react-native-safe-area-context` + `KeyboardAvoidingView` (`ScreenLayout.js`) | **Done** |
| HTTP Client & Config | `axios` (`import.meta.env.VITE_API_BASE_URL`) | `axios` (`src/utils/env.js` + `EXPO_PUBLIC_API_URL`) | **Done** |
| Icons & Brand Mark | `lucide-react` + `public/favicon.svg` | `lucide-react-native` + `react-native-svg` (`BrandMark.js`) | **Done** |
| Animations | `framer-motion` (`AnimatePresence`, `motion.div`, Tailwind `animate-spin`) | `react-native-reanimated` (`FadeIn`/`FadeOut`, `SpinningIcon`) + Three.js `useFrame` organ pulse | **Done** |
| 3D Specimen Engine | `three` + `@react-three/fiber` + `@react-three/drei` (`human-body.glb`) | `@react-three/fiber/native` + `expo-gl` + `three` (`GLTFLoader`) + Expo SDK 58 `File`/`Paths` texture polyfills | **Done** |

---

## 2. Backend API Integration Status (`backend/`)

All existing FastAPI endpoints are integrated directly in `app/src/services/apiClient.js` and `app/src/services/analysisService.js` via `EXPO_PUBLIC_API_URL` (`app/src/utils/env.js`), with no new backend created and no backend schemas altered:

| Endpoint | Method | Purpose | Schema / Contract | Mobile Integration Status | Verification |
|---|---|---|---|---|---|
| `/` | `GET` | Service status & API version | `{ message, version }` | **Integrated** (`fetchBackendRootInfo`) | Verified `200 OK` against live FastAPI |
| `/api/health` | `GET` | Startup & manual backend availability probe (`probeBackend`) | `{ status: "healthy", service: "bodyverse-backend" }` | **Integrated** (`checkBackendHealth`) | Verified `200 OK` against live FastAPI |
| `/api/lifestyle/analyze` | `POST` | Deterministic lifestyle rule evaluation, organ visualization metadata & Gemini/fallback explanations | Strict 8-field `LifestyleInput` (`extra="forbid"`) → `LifestyleAnalysis` (`overall_score`, `organs`, `summary`, `recommendations`, `motivational_message`, `ai_source`, `disclaimer`) | **Integrated** (`fetchBackendLifestyleAnalysis`) | Verified `200 OK` across all 4 presets (`PRE-01`–`PRE-04`) and `422` validation against live FastAPI |

### Environment & Security Configuration
- **Env Var:** `EXPO_PUBLIC_API_URL` (documented in `app/.env.example`, no secrets stored).
- **URL Resolution (`src/utils/env.js`):**
  1. Uses explicit `EXPO_PUBLIC_API_URL` (supports local LAN `http://<LAN_IP>:8000` or deployed HTTPS URL).
  2. Falls back to `EXPO_PUBLIC_API_BASE_URL` if set.
  3. Auto-detects the developer computer's LAN IP from Expo `Constants.expoConfig?.hostUri` when running on a physical device.
  4. Maps Android emulator to `http://10.0.2.2:8000` and iOS/Web to `http://localhost:8000`.
- **Error & Fallback Guarantees:**
  - When the FastAPI backend is reachable, failed API requests (`422`, `500`, `TIMEOUT`, `NETWORK_ERROR`) never fabricate physiological results and never silently fall back to mock data; explicit error, retry (`Retry Backend`), and optional offline Demo Mode controls are presented.
  - While `analysis === null` (loading or startup error), `HumanViewport`, `OrganInsightsPanel`, and `RecommendationsScreen` display neutral awaiting/error states rather than placeholder organ scores.
  - `backend/` secrets (such as `GEMINI_API_KEY`) remain strictly server-side.

---

## 3. Feature-by-Feature Migration Matrix

| Website Feature & Source | Mobile Equivalent | Status | Notes |
|---|---|---|---|
| **Global State & Guards** (`LifestyleContext.jsx`, `useLifestyle.js`) | `src/context/LifestyleContext.js`, `src/hooks/useLifestyle.js` | **Done** | Preserves request sequence IDs, `AbortController` cancellation, duplicate-submission prevention, and pending-change tracking. |
| **Centralized API Client & Schema Validation** (`apiClient.js`, `analysisService.js`, `lifestyleValidation.js`) | `src/services/apiClient.js`, `analysisService.js`, `src/utils/lifestyleValidation.js`, `src/utils/env.js` | **Done** | Strict 8-field `buildApiPayload` and full `validateBackendAnalysisResponse` checks. |
| **Offline Demo Fallback** (`mockAnalysisService.js`) | `src/services/mockAnalysisService.js` | **Done** | Used strictly when backend is offline (`healthy === false`) or explicitly chosen by user; labeled `DEMO MODE (BACKEND OFFLINE)`. |
| **Habit Presets & Organ Catalog** (`habitPresets.js`, `organModel.js`, `organMeshMapping.js`, `formatters.js`) | `src/utils/habitPresets.js`, `organModel.js`, `organMeshMapping.js`, `formatters.js` | **Done** | Includes all 4 presets (`PRE-01`–`PRE-04`), 6 organs, and exact `human-body.glb` mesh mappings. |
| **Browser `localStorage` Usage** | None required | **N/A** | Audited `frontend/src/`; no `localStorage`/`sessionStorage` persistence exists in the website, so `AsyncStorage` is not needed. |
| **Editorial Header & Brand Emblem** (`Header.jsx`, `favicon.svg`) | `src/components/layout/HeaderBar.js`, `src/components/common/BrandMark.js` | **Done** | Wordmark, SVG brand mark, overall lifestyle score, backend/demo probe button, and Reset Lifestyle action. |
| **Mobile Navigation & Screens** (`DashboardPage.jsx`) | `src/navigation/AppNavigator.js`, `DashboardScreen.js`, `HabitsScreen.js`, `InsightsScreen.js`, `RecommendationsScreen.js`, `ScreenLayout.js` | **Done** | Bottom-tab mobile navigation preserving full integrated `DashboardScreen` plus dedicated `Habits`, `Insights`, and `Recommendations` screens. |
| **Lifestyle Habit Controls Panel** (`LifestyleControlsPanel.jsx`, `HabitSlider.jsx`, `SegmentedField.jsx`, `SelectField.jsx`) | `src/components/controls/LifestyleControlsPanel.js`, `HabitSlider.js`, `SegmentedField.js`, `SelectField.js` | **Done** | Reference Profiles (`PRE-01`–`PRE-04`), 4 sliders with optimal-range highlight bands + numeric `TextInput`s, 3 segmented controls, modal picker for Alcohol, error banner, and action footer. |
| **Organ Monograph & System Insights** (`OrganInsightsPanel.jsx`) | `src/components/insights/OrganInsightsPanel.js`, `src/components/common/ImpactDistributionStrip.js` | **Done** | Source banner (`Gemini` / `Rule Fallback` / `Demo`), 3x2 organ index grid, Whole-Body Synthesis, distribution bar, and Organ Monograph. |
| **Educational Recommendations & Summary** (`RecommendationsSection.jsx`) | `src/components/recommendations/RecommendationsSection.js` | **Done** | Overall score synthesis, distribution strip, motivational quote, disclaimer, and Roman-numeral recommendation ledger (`I`–`V`). |
| **3D Anatomical Digital Twin & Camera Rig** (`HumanViewport.jsx`, `HumanGlbModel.jsx`, `CameraRig.jsx`) | `src/components/viewport/HumanViewport.js`, `HumanGlbModel.js`, `CameraRig.js`, `ModelErrorBoundary.js`, `src/hooks/useHumanGlb.js`, `src/utils/threeNativePolyfills.js` | **Done** | Connects backend organ `status`, `impact_score`, and `animation` (`idle`/`pulse`/`intense_pulse`) directly to `human-body.glb` meshes, touch orbit/pinch, and organ focusing. |

---

## 4. Browser-Specific Compatibility & Verification Notes

1. **Expo SDK 58 `expo-file-system` vs `@react-three/fiber/native` (`9.8.2`):**
   - Handled via `src/utils/threeNativePolyfills.js` using Expo SDK 58 `File` and `Paths.cache`.
2. **Drei `<OrbitControls>` & `<Html>` Alternatives:**
   - Replaced with custom native spherical `CameraRig.js` (1-finger orbit + 2-finger pinch) and native `<View>` floating tooltip badge.
3. **Device Verification Limitation:**
   - No Android device or emulator (`adb`) is installed on this workstation; Metro bundling (`npx expo export --platform android`) and `npx expo-doctor` (`20/20`) passed, and live API contracts were verified against the local FastAPI `uvicorn` server.
