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
| Navigation | Single-page `#top` layout (`DashboardPage.jsx`) | `@react-navigation/bottom-tabs` (`Dashboard`, `Habits`, `Insights`, `Recommendations`) | **Complete** |
| Animations | `framer-motion` + CSS `animate-spin` | `react-native-reanimated` (`FadeIn`/`FadeOut`, `SpinningIcon`) + Three.js `useFrame` pulse | **Complete** |
| 3D Specimen Engine | `three` + `@react-three/fiber` + `@react-three/drei` (`human-body.glb`) | `@react-three/fiber/native` + `expo-gl` + `three` (`GLTFLoader`) + Expo SDK 58 `File`/`Paths` polyfills | **Complete** |
| Voice Narration | Not present in `frontend/` | `expo-speech` (`useVoiceNarration.js` + `OrganInsightsPanel.js`) | **Complete (Mobile Enhancement)** |
| Device Step Counter | Not present in `frontend/` | `expo-sensors` `Pedometer` (`useStepCounter.js` + `LifestyleControlsPanel.js`) | **Complete (Mobile Enhancement)** |

---

## 2. Backend API Integration Status (`backend/`)

All existing FastAPI endpoints are integrated in `app/src/services/apiClient.js` and `app/src/services/analysisService.js` via `EXPO_PUBLIC_API_URL` (`app/src/utils/env.js`) with zero changes to `backend/`:

| Endpoint | Method | Purpose | Schema / Contract | Integration Status | Verification |
|---|---|---|---|---|---|
| `/` | `GET` | Service status & API version | `{ message, version }` | **Integrated** (`fetchBackendRootInfo`) | Verified `200 OK` against live FastAPI |
| `/api/health` | `GET` | Startup & manual backend probe (`probeBackend`) | `{ status: "healthy", service: "bodyverse-backend" }` | **Integrated** (`checkBackendHealth`) | Verified `200 OK` against live FastAPI |
| `/api/lifestyle/analyze` | `POST` | Lifestyle rule evaluation, organ metadata & Gemini/fallback explanations | Strict 8-field `LifestyleInput` (`extra="forbid"`) → `LifestyleAnalysis` | **Integrated** (`fetchBackendLifestyleAnalysis`) | Verified `200 OK` across presets `PRE-01`–`PRE-04` and `422` validation |

---

## 3. Final Feature Parity Matrix

| Feature | Website (`frontend/`) | Mobile (`app/`) | Final Parity Status |
|---|---|---|---|
| **Header & Score Badge** | `Header.jsx` | `HeaderBar.js` | **Full Parity** (wordmark, score, backend probe, Reset Lifestyle) |
| **3D Anatomical Twin (`human-body.glb`)** | `HumanViewport.jsx`, `HumanGlbModel.jsx`, `CameraRig.jsx` | `HumanViewport.js`, `HumanGlbModel.js`, `CameraRig.js`, `useHumanGlb.js` | **Full Parity** (exact GLB, 13 meshes, 21 textures, `Outer_Body_Shell` transparency, impact/anatomical modes, pulse animations, tap selection, orbit, pinch-to-zoom, focus, rotate, reset, lifecycle pause) |
| **8 Habit Parameters & 4 Presets** | `LifestyleControlsPanel.jsx`, `HabitSlider.jsx`, `SegmentedField.jsx`, `SelectField.jsx` | Matching components in `src/components/controls/` | **Full Parity** (+ optional `expo-sensors` step counter mapped to `exercise_minutes`) |
| **System Insights & Organ Monograph** | `OrganInsightsPanel.jsx` | `OrganInsightsPanel.js` | **Full Parity** (+ `expo-speech` Play/Stop/Replay/Mute narration synced to camera) |
| **Recommendations & Synthesis** | `RecommendationsSection.jsx` | `RecommendationsSection.js` | **Full Parity** |
| **Methodology Footer** | `MethodologyFooter.jsx` | `MethodologyFooter.js` | **Full Parity** |
| **Error, Loading & Offline States** | `LifestyleContext.jsx`, `mockAnalysisService.js` | `LifestyleContext.js`, `mockAnalysisService.js` | **Full Parity** (never fabricates data on failed live backend requests) |

### Audited Unsupported Features (Not Implemented in `frontend/` or `backend/`)
- **Camera / Gallery Food Image Analysis:** No food analysis endpoints exist in `backend/`; omitted rather than fabricated.
- **Voice-Based Lifestyle Logging (`SpeechRecognition`):** Not implemented in `frontend/` or `backend/`.
- **Posture / Exercise Recognition:** Not implemented in `frontend/` or `backend/`.
- **`localStorage` Persistence:** Not used in `frontend/`; `AsyncStorage` is not required.

---

## 4. Android Build & Verification Status

- **App Name / Package / Profiles:** Configured in `app/app.json` (`BODYVERSE`, `com.bodyverse.app`, generated logo icons & `#F5F3ED` splash) and `app/eas.json` (`preview` profile with `buildType: "apk"`).
- **Verified Checks:** Static audit (0 unused imports, 0 broken relative imports, 0 debug logs), unit checks, live FastAPI integration (`GET /`, `GET /api/health`, `POST /api/lifestyle/analyze`, `422`, unreachable backend), `npx expo-doctor` (`20/20`), and `npx expo export --platform android`.
- **APK Build Blocker:** No local Android SDK (`adb` / `gradle`) is installed on this workstation and `eas-cli` is unauthenticated (`Not logged in`), so an `.apk` binary was not generated in this environment. See `app/README.md` for the exact `eas login` / `eas build` commands.
