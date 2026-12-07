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
| Animations | `framer-motion` (`AnimatePresence`, `motion.div`, Tailwind `animate-spin`) | `react-native-reanimated` (`FadeIn`/`FadeOut`, `SpinningIcon`, organ pulse rings, focus zoom) | **Done** |
| 3D Specimen Engine | `three` + `@react-three/fiber` + `@react-three/drei` (`human-body.glb`) | `SpecimenStage.js` interactive anatomical silhouette (Stage 2 UI) -> `expo-gl` + `three` GLB renderer (Stage 3) | **Stage 2 UI Done / Stage 3 Pending** |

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
| **Habit Presets & Organ Catalog** (`habitPresets.js`, `organModel.js`, `organMeshMapping.js`, `formatters.js`) | `src/utils/habitPresets.js`, `organModel.js`, `organMeshMapping.js`, `formatters.js` | **Done** | Includes all 4 presets (`PRE-01`–`PRE-04`), 6 organs, and `human-body.glb` mesh mappings. |
| **Editorial Header & Brand Emblem** (`Header.jsx`, `favicon.svg`) | `src/components/layout/HeaderBar.js`, `src/components/common/BrandMark.js` | **Done** | Wordmark, SVG brand mark, overall lifestyle score, backend/demo source probe button with spinning refresh icon, and Reset Lifestyle action. |
| **Mobile Navigation & Screens** (`DashboardPage.jsx`) | `src/navigation/AppNavigator.js`, `DashboardScreen.js`, `HabitsScreen.js`, `InsightsScreen.js`, `RecommendationsScreen.js`, `ScreenLayout.js` | **Done** | Bottom-tab mobile navigation preserving full integrated `DashboardScreen` plus dedicated `Habits`, `Insights`, and `Recommendations` screens. |
| **Lifestyle Habit Controls Panel** (`LifestyleControlsPanel.jsx`, `HabitSlider.jsx`, `SegmentedField.jsx`, `SelectField.jsx`) | `src/components/controls/LifestyleControlsPanel.js`, `HabitSlider.js`, `SegmentedField.js`, `SelectField.js` | **Done** | Reference Profiles grid (`PRE-01`–`PRE-04`), 4 sliders with optimal-range highlight bands + numeric `TextInput`s, 3 segmented controls, modal picker for Alcohol, error banner with Retry/Demo/Dismiss, and action footer. |
| **Organ Monograph & System Insights** (`OrganInsightsPanel.jsx`) | `src/components/insights/OrganInsightsPanel.js`, `src/components/common/ImpactDistributionStrip.js` | **Done** | Source banner, 3x2 organ index grid, Reanimated `FadeIn`/`FadeOut` transitions, Whole-Body Synthesis, distribution bar, and Organ Monograph with `Overview` and `Focus` actions. |
| **Educational Recommendations & Summary** (`RecommendationsSection.jsx`) | `src/components/recommendations/RecommendationsSection.js` | **Done** | Overall score synthesis, distribution strip, motivational quote, disclaimer, and Roman-numeral recommendation ledger (`I`–`V`). |
| **Methodology Footer** (`MethodologyFooter.jsx`) | `src/components/common/MethodologyFooter.js` | **Done** | Educational disclaimer and specimen/endpoint attribution. |
| **3D Anatomical Specimen Viewport UI** (`HumanViewport.jsx`, `ModelErrorBoundary.jsx`) | `src/components/viewport/HumanViewport.js`, `ModelErrorBoundary.js`, `SpecimenStage.js` | **Done (UI) / Pending (GLB 3D)** | Exhibit header (`FIG. 01`), mode toggle (`Lifestyle Impact` / `Original Anatomy`), camera controls (`Full Body`, `Lateral`, `Focus`, `Rotate`, `Reset`), architectural grid, impact legend, and organ selection strip. *Temporary UI placeholder:* `SpecimenStage.js` renders an interactive SVG silhouette + Reanimated organ nodes until Stage 3 connects `human-body.glb` (`expo-gl` + `three`). |
| **3D GLB WebGL Renderer & Orbit Controls** (`HumanGlbModel.jsx`, `CameraRig.jsx`) | `expo-gl` + `three` `GLTFLoader` + touch orbit/pinch & mesh raycasting | **Pending (Stage 3)** | `human-body.glb` (`13` meshes, `13` materials, `21` embedded images) is bundled at `assets/models/human-body.glb`; Stage 3 will wire WebGL GLB texture/material rendering and replace the temporary `SpecimenStage.js` silhouette. |

---

## 4. Browser-Specific Dependencies & Compatibility Notes

1. **DOM & WebGL (`@react-three/drei`, `<Html>`, `document.body.style.cursor`)**:
   - `<Html>` from `@react-three/drei` renders DOM elements inside a portal and cannot run in React Native. Replaced with a native `<View>` floating organ tooltip badge in `SpecimenStage.js`.
   - `document.body.style.cursor` and hover events (`onPointerMove`/`onPointerOut`) do not apply on touch screens; mobile uses tap interactions on organ hotspots and the organ selection strip.
2. **GLB Loading in Expo (`human-body.glb`)**:
   - `human-body.glb` (`8.44 MB`) contains `13` meshes, `13` materials, `21` textures, and `21` embedded images. Parsing embedded images in React Native Hermes requires WebGL texture/image decoding shims (`expo-gl` / `three` texture loader adapter), scheduled for Stage 3. Until then, `SpecimenStage.js` acts as a clearly labeled temporary interactive specimen placeholder.
3. **HTML Form Inputs (`HabitSlider.jsx`, `SelectField.jsx`, `SegmentedField.jsx`)**:
   - `<input type="range">` -> `@react-native-community/slider` with an overlaid optimal-range bar `<View>`.
   - `<input type="number">` -> React Native `<TextInput keyboardType="decimal-pad" | "number-pad" />` inside `KeyboardAvoidingView`.
   - `<select>` -> Custom editorial `Modal` selector component in `SelectField.js`.
4. **Animations (`framer-motion` & CSS `animate-spin`)**:
   - Replaced with `react-native-reanimated` (`FadeIn`, `FadeOut`, `withRepeat`/`withTiming` in `SpinningIcon.js`, pulse rings and focus zoom in `SpecimenStage.js`).
5. **Localhost Networking on Mobile Devices**:
   - `app/src/utils/env.js` automatically maps Android emulators to `10.0.2.2:8000` and physical Expo Go devices to the Metro `hostUri` IP (`<LAN_IP>:8000`) unless overridden by `EXPO_PUBLIC_API_BASE_URL`.
