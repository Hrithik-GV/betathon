# BODYVERSE Mobile Migration Plan

This document records the completed migration and feature parity status between the **BODYVERSE** web application (`frontend/`), FastAPI backend (`backend/`), and the native **React Native + Expo** mobile application (`app/`).

---

## 1. Architecture & Technology Mapping

| Layer | Website (`frontend/`) | Mobile App (`app/`) | Parity Status |
|---|---|---|---|
| Framework | React 19 + Vite | React Native 0.88 + Expo SDK 58 | **Complete** |
| Language | JavaScript (`.jsx`, `.js`) | JavaScript (`.js`) | **Complete** |
| Design System | Tailwind CSS v4 + `tokens.css` (`#F5F3ED`, `#E7E5DF`, `#202420`, `#48634D`, `#B3832D`, `#B84F38`) | `StyleSheet` + `src/theme/tokens.js` | **Complete (100% palette & typography parity)** |
| Typography | `Manrope`, `Newsreader`, system mono | `@expo-google-fonts/manrope`, `@expo-google-fonts/newsreader`, platform mono | **Complete** |
| Branding & Icons | `favicon.svg` + `lucide-react` | `BrandMark.js` + generated app/adaptive/splash PNGs + `lucide-react-native` | **Complete** |
| Navigation & Pages | 6-route React Router app (`StudioPage`, `WhatIfPage`, `NutritionPage`, `OrgansPage`, `RecommendationsPage`, `MethodologyPage`) | `@react-navigation/bottom-tabs` (`Studio`, `What-If`, `Nutrition`, `Habits`, `Insights` + direct routes `Recommendations`, `Methodology`) | **Complete** |
| Animations | `framer-motion` + CSS `animate-spin` | `react-native-reanimated` (`FadeIn`/`FadeOut`, `SpinningIcon`) + Three.js `useFrame` pulse | **Complete** |
| 3D Specimen Engine | `three` + `@react-three/fiber` + `@react-three/drei` (`human-body.glb`) | `@react-three/fiber/native` + `expo-gl` + `three` (`GLTFLoader`) + Expo SDK 58 `File`/`Paths` polyfills | **Complete** |
| Camera & Media Upload | HTML `<input type="file">`, `getUserMedia` | `expo-image-picker` (`launchCameraAsync` + `launchImageLibraryAsync` with permission handling) | **Complete** |
| Session Persistence | `window.sessionStorage` (`bodyverse_nutrition_session_id`) | `@react-native-async-storage/async-storage` | **Complete** |
| Voice Narration | Not present in `frontend/` | `expo-speech` (`useVoiceNarration.js` + `OrganInsightsPanel.js`) | **Complete (Mobile Enhancement)** |
| Device Step Counter | Not present in `frontend/` | `expo-sensors` `Pedometer` (`useStepCounter.js` + `LifestyleControlsPanel.js`) | **Complete (Mobile Enhancement)** |

---

## 2. Backend API Integration Status (`backend/`)

All FastAPI endpoints on `main` are integrated in `app/src/services/apiClient.js`, `app/src/services/analysisService.js`, and `app/src/services/nutritionService.js` via `EXPO_PUBLIC_API_URL` (`app/src/utils/env.js`) with zero modifications to `backend/`:

| Endpoint | Method | Purpose | Schema / Contract | Integration Status |
|---|---|---|---|---|
| `/` | `GET` | Service status & API version | `{ message, version }` | **Integrated** (`fetchBackendRootInfo`) |
| `/api/health` | `GET` | Startup & manual backend probe (`probeBackend`) | `{ status: "healthy", service: "bodyverse-backend" }` | **Integrated** (`checkBackendHealth`) |
| `/api/lifestyle/analyze` | `POST` | Lifestyle + nutrition rule evaluation, organ metadata & Gemini explanations | `LifestyleInput` (`sleep_quality`, `sitting_hours`, `nutrition_date`, `is_what_if`) + `X-Session-Id` -> `LifestyleAnalysis` | **Integrated** (`fetchBackendLifestyleAnalysis`) |
| `/api/lifestyle/daily` | `PUT`, `GET` | Persist/retrieve daily lifestyle record | `DailyLifestyleUpsert` -> `DailyLifestyleRecord` | **Integrated** (`saveDailyLifestyle`, `fetchDailyLifestyle`) |
| `/api/lifestyle/history` | `GET` | Retrieve saved digital twin simulation snapshots by date | `date=YYYY-MM-DD` + `X-Session-Id` -> saved snapshot list | **Integrated** (`fetchSimulationHistory`, `HistoryView.js`) |
| `/api/nutrition/session` | `POST` | Opaque nutrition/lifestyle session creation | `SessionCreateResponse` (`session_id`) | **Integrated** (`ensureNutritionSession`) |
| `/api/nutrition/scan/meal` | `POST` | Multimodal AI meal photograph analysis | `multipart/form-data` image -> `MealScanResponse` | **Integrated** (`analyzeMealPhotograph`) |
| `/api/nutrition/scan/package` | `POST` | Packaged nutrition facts label OCR extraction | `multipart/form-data` image -> `PackageScanResponse` | **Integrated** (`analyzePackagedLabelPhotograph`) |
| `/api/nutrition/calculate` | `POST` | Deterministic Decimal portion scaling engine | `NutritionCalculationRequest` -> `NutritionCalculationResponse` | **Integrated** (`calculatePackagedPortion`) |
| `/api/nutrition/entries` | `POST`, `GET`, `PATCH`, `DELETE` | Food entry CRUD with `Idempotency-Key` & `expected_revision` | `FoodEntryCreate` / `FoodEntryUpdate` -> `FoodEntry` | **Integrated** (`createFoodEntry`, `fetchFoodEntries`, `updateFoodEntry`, `deleteFoodEntry`) |
| `/api/nutrition/daily` | `GET`, `PUT /complete` | Aggregated daily nutrient totals, coverage, & day completion toggle | `DailyNutritionSummary` | **Integrated** (`fetchDailyNutritionSummary`, `updateDayCompletionStatus`) |
| `/api/nutrition/profile` | `GET`, `PUT` | Energy expenditure/balance anthropometric profile | `UserEnergyProfile` | **Integrated** (`fetchEnergyProfile`, `saveEnergyProfile`) |

---

## 3. Final Feature Parity Matrix

| Feature | Website (`frontend/`) | Mobile (`app/`) | Final Parity Status |
|---|---|---|---|
| **Header & Score Badge** | `Header.jsx` | `HeaderBar.js` | **Full Parity** (wordmark, score, `PENDING` indicator, backend probe, Reset) |
| **3D Anatomical Twin (`human-body.glb`)** | `HumanViewport.jsx`, `HumanGlbModel.jsx`, `CameraRig.jsx` | `HumanViewport.js`, `HumanGlbModel.js`, `CameraRig.js`, `useHumanGlb.js` | **Full Parity** (GLB, 13 meshes, 21 textures, standalone comparison props, pulse animations, tap selection, orbit, pinch-to-zoom, focus, rotate, reset, lifecycle pause) |
| **Habit Parameters & Presets** | `LifestyleControlsPanel.jsx` (5 sliders + Sleep Quality + Stress + Smoking + Alcohol + Save Day + What-If toggle + Nutrition link) | `LifestyleControlsPanel.js` (matches all inputs + `expo-sensors` step counter) | **Full Parity** |
| **What-If Body Simulator** | `WhatIfPage.jsx` | `WhatIfScreen.js` | **Full Parity** (`Current Body`, `What-If Body`, `Compare Both` 3D views, `Current vs What-If` delta table, `Try Optimal Habits`, `is_what_if=True`) |
| **Nutrition Dashboard & Scanners** | `NutritionPage.jsx`, `NutritionScanPanel.jsx`, `MealAnalysisReview.jsx`, `PackagedLabelReview.jsx`, `ManualEntryPanel.jsx`, `FoodLogSection.jsx`, `NutritionSummaryGrid.jsx` | Matching components in `src/components/nutrition/` & `NutritionScreen.js` | **Full Parity** (camera + gallery image picker, AI meal review, multi-column label scaling, manual entry, CRUD food log, macro bar, energy profile, partial/N/A preservation) |
| **System Insights & Organ Monograph** | `OrganInsightsPanel.jsx` & `OrgansPage.jsx` | `OrganInsightsPanel.js` & `InsightsScreen.js` | **Full Parity** (+ Nutrition snapshot + `expo-speech` voice narration) |
| **Recommendations & Synthesis** | `RecommendationsPage.jsx` | `RecommendationsScreen.js` | **Full Parity** (input snapshot grid + nutrition simulation status + recommendations) |
| **Methodology & Integration Status** | `MethodologyPage.jsx` | `MethodologyScreen.js` | **Full Parity** |
| **Error, Loading & Offline States** | `LifestyleContext.jsx`, `NutritionContext.jsx`, `mockAnalysisService.js` | Matching contexts + `mockAnalysisService.js` | **Full Parity** (never fabricates AI/scanner results on failed backend requests) |

---

## 4. Android Build & Verification Status

- **App Name / Package / Profiles:** Configured in `app/app.json` (`BODYVERSE`, `com.bodyverse.app`, generated logo icons & `#F5F3ED` splash, `expo-image-picker` & `expo-sensors` permissions, EAS `projectId`) and `app/eas.json` (`preview` profile with `buildType: "apk"`).
- **Verified Checks:** `npx expo-doctor` (`20/20`), `npx expo export --platform android` (`3692` modules, `.hbc`), utility unit tests, and FastAPI contract verification.
- **APK Build Blocker:** No local Android SDK (`adb` / `gradle`) is installed on this workstation and `eas-cli` requires Expo account login (`npx eas-cli login`), so a binary `.apk` was not built locally.
