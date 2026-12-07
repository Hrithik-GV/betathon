# BODYVERSE Mobile Migration Plan

This document tracks the migration of the **BODYVERSE** web application (`frontend/`) to the native **React Native + Expo** mobile application (`app/`), preserving full compatibility with the existing FastAPI backend (`backend/`).

---

## 1. Architecture & Technology Mapping

| Layer | Website (`frontend/`) | Mobile App (`app/`) | Stage 1 Status |
|---|---|---|---|
| Framework | React 19 + Vite | React Native 0.88 + Expo SDK 58 | **Done** |
| Language | JavaScript (`.jsx`, `.js`) | JavaScript (`.js`) | **Done** |
| Styling | Tailwind CSS v4 + CSS custom properties (`tokens.css`) | React Native `StyleSheet` + `src/theme/tokens.js` | **Done** |
| Typography | Google Fonts CSS (`Manrope`, `Newsreader`) | `expo-font` + `@expo-google-fonts/manrope` + `@expo-google-fonts/newsreader` | **Done** |
| Navigation | Single-page anchor (`#top`) | `@react-navigation/native` + `@react-navigation/native-stack` (`AppNavigator`) | **Done (Shell)** |
| Safe Areas | Browser viewport | `react-native-safe-area-context` | **Done** |
| HTTP Client | `axios` (`import.meta.env.VITE_API_BASE_URL`) | `axios` (`src/utils/env.js` + `EXPO_PUBLIC_API_BASE_URL`) | **Done** |
| Icons | `lucide-react` | `lucide-react-native` + `react-native-svg` | **Done** |
| 3D Engine | `three` + `@react-three/fiber` + `@react-three/drei` | `expo-gl` + `expo-asset` + `expo-file-system` + `three` (metro `.glb` config) | **Configured (Stage 1)** |
| Animations | `framer-motion` (`AnimatePresence`, `motion.div`) | React Native `Animated` / `LayoutAnimation` | **Planned (Stage 2)** |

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
| **Global State & Guards** (`frontend/src/context/LifestyleContext.jsx`, `useLifestyle.js`) | `app/src/context/LifestyleContext.js`, `app/src/hooks/useLifestyle.js` | **Done** | Preserves request sequence IDs, `AbortController` cancellation, duplicate-submission prevention, and pending-change tracking. |
| **Centralized API Client & Schema Validation** (`apiClient.js`, `analysisService.js`, `lifestyleValidation.js`) | `app/src/services/apiClient.js`, `analysisService.js`, `app/src/utils/lifestyleValidation.js`, `app/src/utils/env.js` | **Done** | `env.js` auto-resolves `EXPO_PUBLIC_API_BASE_URL`, Expo LAN `hostUri`, Android `10.0.2.2`, and iOS `localhost`. |
| **Offline Demo Fallback** (`mockAnalysisService.js`) | `app/src/services/mockAnalysisService.js` | **Done** | Mirrors `backend/services/health_engine.py`; replaced `DOMException` with standard `Error` (`name = 'AbortError'`) for Hermes compatibility. |
| **Habit Presets & Organ Catalog** (`habitPresets.js`, `organModel.js`, `organMeshMapping.js`, `formatters.js`) | `app/src/utils/habitPresets.js`, `organModel.js`, `organMeshMapping.js`, `formatters.js` | **Done** | Includes all 4 presets (`PRE-01`–`PRE-04`), 6 organs, and `human-body.glb` mesh mappings. |
| **Editorial Header & Score Status** (`Header.jsx`) | `app/src/components/HeaderBar.js` | **Done (Stage 1)** | Displays wordmark, overall lifestyle score, backend source indicator (`probeBackend`), and reset button. |
| **3D Anatomical Specimen Viewport** (`HumanViewport.jsx`, `HumanGlbModel.jsx`, `HumanPlaceholderModel.jsx`, `CameraRig.jsx`, `ModelErrorBoundary.jsx`) | `app/src/components/viewport/*` (`GLView` + `three` `GLTFLoader` + touch orbit/pinch + native organ overlay) | **Planned (Stage 2)** | `human-body.glb` (~8.44 MB) copied to `app/assets/models/human-body.glb` and Metro configured for `.glb`/`.gltf`/`.bin`. |
| **Lifestyle Habit Controls Panel** (`LifestyleControlsPanel.jsx`, `HabitSlider.jsx`, `SegmentedField.jsx`, `SelectField.jsx`) | `app/src/components/controls/*` (`@react-native-community/slider`, `TextInput`, custom RN segmented buttons, modal/action-sheet picker for Alcohol) | **Planned (Stage 2)** | Replaces HTML `<input type="range">`, `<input type="number">`, and `<select>` with accessible native controls. |
| **Organ Monograph & System Insights** (`OrganInsightsPanel.jsx`) | `app/src/components/insights/*` | **Planned (Stage 2)** | Overview mode, distribution bar, 6-organ index grid, and per-organ monograph with `Overview` and `Focus` actions. |
| **Educational Recommendations & Summary** (`RecommendationsSection.jsx`) | `app/src/components/recommendations/*` | **Planned (Stage 2)** | Overall score synthesis, distribution strip, motivational quote, disclaimer, and Roman-numeral recommendation ledger. |
| **Methodology Footer** (`MethodologyFooter.jsx`) | `app/src/components/common/MethodologyFooter.js` | **Planned (Stage 2)** | Educational disclaimer and specimen/endpoint attribution. |

---

## 4. Browser-Specific Dependencies & Compatibility Notes

1. **DOM & WebGL (`@react-three/drei`, `<Html>`, `document.body.style.cursor`)**:
   - `<Html>` from `@react-three/drei` renders DOM elements inside a portal and cannot run in React Native. On mobile, organ tooltips will be rendered as native React Native `<View>` overlays positioned outside/above the `GLView`.
   - `document.body.style.cursor` and hover events (`onPointerMove`/`onPointerOut`) do not apply on touch screens; mobile will use tap raycasting plus the outside organ selection strip.
2. **GLB Loading in Expo (`useModelAvailability.js` & `useGLTF`)**:
   - Web `fetch('/models/human-body.glb')` with `ReadableStream` magic-header probing is unnecessary in mobile because `human-body.glb` is bundled locally via `expo-asset` (`require('../../assets/models/human-body.glb')`) and Metro's `assetExts`.
   - `GLTFLoader` parsing in React Native Hermes requires careful handling of binary array buffers (`expo-file-system` / `Asset.fromModule` + `THREE.GLTFLoader.parse`) and texture decoding without browser `Image`/`Blob` URLs (`URL.createObjectURL` is unavailable in Hermes, so embedded textures or `expo-three`/custom texture loader polyfills will be evaluated in Stage 2).
3. **HTML Form Inputs (`HabitSlider.jsx`, `SelectField.jsx`, `SegmentedField.jsx`)**:
   - `<input type="range">` -> `@react-native-community/slider` with an overlaid optimal-range bar `<View>`.
   - `<input type="number">` -> React Native `<TextInput keyboardType="decimal-pad" />` (or `number-pad` for integer `exercise_minutes`).
   - `<select>` -> Custom editorial modal/bottom-sheet selector component in React Native.
4. **Animations (`framer-motion`)**:
   - Replaced with React Native `Animated` API for smooth transitions without DOM dependencies.
5. **Abort & Error Handling (`mockAnalysisService.js`)**:
   - Replaced `new DOMException('Aborted', 'AbortError')` with standard `Error` (`err.name = 'AbortError'`) because `DOMException` is not guaranteed in React Native Hermes.
6. **Localhost Networking on Mobile Devices**:
   - `localhost:8000` inside an Android emulator or physical phone refers to the device itself, not the developer machine. `app/src/utils/env.js` automatically maps Android emulators to `10.0.2.2:8000` and physical Expo Go devices to the Metro `hostUri` IP (`<LAN_IP>:8000`) unless overridden by `EXPO_PUBLIC_API_BASE_URL`.
