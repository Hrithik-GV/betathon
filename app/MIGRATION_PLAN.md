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
| HTTP Client | `axios` (`import.meta.env.VITE_API_BASE_URL`) | `axios` (`src/utils/env.js` + `EXPO_PUBLIC_API_BASE_URL`) | **Done** |
| Icons & Brand Mark | `lucide-react` + `public/favicon.svg` | `lucide-react-native` + `react-native-svg` (`BrandMark.js`) | **Done** |
| Animations | `framer-motion` (`AnimatePresence`, `motion.div`, Tailwind `animate-spin`) | `react-native-reanimated` (`FadeIn`/`FadeOut`, `SpinningIcon`) + Three.js `useFrame` organ pulse | **Done** |
| 3D Specimen Engine | `three` + `@react-three/fiber` + `@react-three/drei` (`human-body.glb`) | `@react-three/fiber/native` + `expo-gl` + `three` (`GLTFLoader`) + Expo SDK 58 `File`/`Paths` texture polyfills | **Done (Stage 3)** |

---

## 2. Backend Contract Alignment (`backend/`)

The mobile app connects directly to the existing FastAPI backend with zero changes to `backend/`:

- **Health Probe:** `GET /api/health` -> expects `{ "status": "healthy", "service": "bodyverse-backend" }`
- **Lifestyle Analysis:** `POST /api/lifestyle/analyze`
  - **Strict 8-field `LifestyleInput` (`extra="forbid"`):**
    - `sleep_hours` (`float`, `0..24`)
    - `water_intake_liters` (`float`, `0..10`)
    - `exercise_minutes` (`int`, `0..1440`)
    - `junk_food_frequency` (`"low" | "moderate" | "high"`)
    - `stress_level` (`"low" | "moderate" | "high"`)
    - `screen_time_hours` (`float`, `0..24`)
    - `smoking` (`boolean`)
    - `alcohol_consumption` (`"none" | "occasional" | "frequent"`)
  - **`LifestyleAnalysis` Response:**
    - `overall_score` (`0..100`)
    - `organs` (`brain`, `heart`, `lungs`, `liver`, `kidneys`, `stomach`) with `status`, `impact_score`, `color`, `animation`, `reasons`, `explanation`
    - `summary`, `recommendations` (3–5 items), `motivational_message`, `ai_source` (`"gemini" | "rule_based_fallback"`), `disclaimer`

---

## 3. Feature-by-Feature Migration Matrix

| Website Feature & Source | Mobile Equivalent | Status | Notes |
|---|---|---|---|
| **Global State & Guards** (`LifestyleContext.jsx`, `useLifestyle.js`) | `src/context/LifestyleContext.js`, `src/hooks/useLifestyle.js` | **Done** | Preserves request sequence IDs, `AbortController` cancellation, duplicate-submission prevention, and pending-change tracking. |
| **Centralized API Client & Schema Validation** (`apiClient.js`, `analysisService.js`, `lifestyleValidation.js`) | `src/services/apiClient.js`, `analysisService.js`, `src/utils/lifestyleValidation.js`, `src/utils/env.js` | **Done** | `env.js` auto-resolves `EXPO_PUBLIC_API_BASE_URL`, Expo LAN `hostUri`, Android `10.0.2.2`, and iOS `localhost`. |
| **Offline Demo Fallback** (`mockAnalysisService.js`) | `src/services/mockAnalysisService.js` | **Done** | Mirrors `backend/services/health_engine.py` for offline fallback without DOM globals (`DOMException` replaced with `Error`). |
| **Habit Presets & Organ Catalog** (`habitPresets.js`, `organModel.js`, `organMeshMapping.js`, `formatters.js`) | `src/utils/habitPresets.js`, `organModel.js`, `organMeshMapping.js`, `formatters.js` | **Done** | Includes all 4 presets (`PRE-01`–`PRE-04`), 6 organs, and exact `human-body.glb` mesh mappings. |
| **Editorial Header & Brand Emblem** (`Header.jsx`, `favicon.svg`) | `src/components/layout/HeaderBar.js`, `src/components/common/BrandMark.js` | **Done** | Wordmark, SVG brand mark, overall lifestyle score, backend/demo source probe button, and Reset Lifestyle action. |
| **Mobile Navigation & Screens** (`DashboardPage.jsx`) | `src/navigation/AppNavigator.js`, `DashboardScreen.js`, `HabitsScreen.js`, `InsightsScreen.js`, `RecommendationsScreen.js`, `ScreenLayout.js` | **Done** | Bottom-tab mobile navigation preserving full integrated `DashboardScreen` plus dedicated `Habits`, `Insights`, and `Recommendations` screens. |
| **Lifestyle Habit Controls Panel** (`LifestyleControlsPanel.jsx`, `HabitSlider.jsx`, `SegmentedField.jsx`, `SelectField.jsx`) | `src/components/controls/LifestyleControlsPanel.js`, `HabitSlider.js`, `SegmentedField.js`, `SelectField.js` | **Done** | Reference Profiles grid (`PRE-01`–`PRE-04`), 4 sliders with optimal-range highlight bands + numeric `TextInput`s, 3 segmented controls, modal picker for Alcohol, error banner, and action footer. |
| **Organ Monograph & System Insights** (`OrganInsightsPanel.jsx`) | `src/components/insights/OrganInsightsPanel.js`, `src/components/common/ImpactDistributionStrip.js` | **Done** | Source banner, 3x2 organ index grid, Reanimated transitions, Whole-Body Synthesis, distribution bar, and Organ Monograph with `Overview` and `Focus` actions. |
| **Educational Recommendations & Summary** (`RecommendationsSection.jsx`) | `src/components/recommendations/RecommendationsSection.js` | **Done** | Overall score synthesis, distribution strip, motivational quote, disclaimer, and Roman-numeral recommendation ledger (`I`–`V`). |
| **Methodology Footer** (`MethodologyFooter.jsx`) | `src/components/common/MethodologyFooter.js` | **Done** | Educational disclaimer and specimen/endpoint attribution. |
| **3D Anatomical Digital Twin & GLB Renderer** (`HumanViewport.jsx`, `HumanGlbModel.jsx`, `ModelErrorBoundary.jsx`) | `src/components/viewport/HumanViewport.js`, `HumanGlbModel.js`, `ModelErrorBoundary.js`, `src/hooks/useHumanGlb.js`, `src/utils/threeNativePolyfills.js` | **Done** | Bundles exact `human-body.glb` (`8.44 MB`, `13` meshes, `21` embedded PNG textures), normalizes height (`1.74`), preserves `Outer_Body_Shell` `depthWrite: false` transparency & structural layers, runs status color transitions and `pulse`/`intense_pulse` emissive animations, handles tap raycasting, and pauses `frameloop` when inactive/backgrounded. |
| **3D Camera Controls & Organ Focus** (`CameraRig.jsx`) | `src/components/viewport/CameraRig.js` | **Done** | Native spherical orbit (1-finger drag), pinch-to-zoom (2-finger gesture), `Full Body` / `Lateral` / `Focus` camera presets, `Auto-Rotate`, and `Reset` with `ScrollView` lock during gestures. |

---

## 4. Browser-Specific Dependencies, Compatibility & Limitations

1. **Expo SDK 58 `expo-file-system` vs `@react-three/fiber/native` (`9.8.2`)**:
   - `@react-three/fiber/native` internally invokes legacy `expo-file-system` methods (`readAsStringAsync`, `writeAsStringAsync`, `cacheDirectory`) that throw in Expo SDK 58.
   - `src/utils/threeNativePolyfills.js` overrides `THREE.FileLoader.prototype.load`, `THREE.TextureLoader.prototype.load`, and binary `Blob` / `URL.createObjectURL` using Expo SDK 58's `File` (`bytes()`, `write()`) and `Paths.cache` so `human-body.glb` and its 21 embedded PNG images load without legacy API crashes or UTF-8 `BlobManager` corruption.
2. **Drei `<OrbitControls>` & `<Html>` Alternatives**:
   - `@react-three/drei`'s `<Html>` uses DOM portals (unsupported in React Native); replaced with a native `<View>` floating tooltip badge inside `HumanViewport.js`.
   - `three-stdlib` `<OrbitControls>` relies on DOM pointer events and conflicts with React Native `ScrollView`; replaced with a custom spherical `CameraRig.js` + multi-touch `PanResponder`/touch handler that locks parent `ScrollView` during drag/pinch and supports 1-finger orbit + 2-finger pinch-to-zoom.
3. **Android Shadow Map Resolution**:
   - Directional shadow map size is set to `512x512` (vs `1024x1024` on desktop) to maintain smooth frame rates on mid-range Android GPUs.
4. **Device Verification Limitation**:
   - No physical Android device or Android emulator (`adb` / Android SDK) is installed on this development workstation, so verification was performed via `npx expo-doctor` and `npx expo export --platform android` Metro bundling. Runtime GLES verification on an Android device/emulator remains recommended.
