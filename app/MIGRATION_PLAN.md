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
| Voice Narration | Not present in `frontend/` | `expo-speech` (`useVoiceNarration.js` + `OrganInsightsPanel.js`) | **Done (Mobile Enhancement)** |
| Device Step Counter | Not present in `frontend/` | `expo-sensors` `Pedometer` (`useStepCounter.js` + `LifestyleControlsPanel.js`) | **Done (Mobile Enhancement)** |

---

## 2. Backend API Integration Status (`backend/`)

All existing FastAPI endpoints are integrated directly in `app/src/services/apiClient.js` and `app/src/services/analysisService.js` via `EXPO_PUBLIC_API_URL` (`app/src/utils/env.js`), with no new backend created and no backend schemas altered:

| Endpoint | Method | Purpose | Schema / Contract | Mobile Integration Status | Verification |
|---|---|---|---|---|---|
| `/` | `GET` | Service status & API version | `{ message, version }` | **Integrated** (`fetchBackendRootInfo`) | Verified `200 OK` against live FastAPI |
| `/api/health` | `GET` | Startup & manual backend availability probe (`probeBackend`) | `{ status: "healthy", service: "bodyverse-backend" }` | **Integrated** (`checkBackendHealth`) | Verified `200 OK` against live FastAPI |
| `/api/lifestyle/analyze` | `POST` | Deterministic lifestyle rule evaluation, organ visualization metadata & Gemini/fallback explanations | Strict 8-field `LifestyleInput` (`extra="forbid"`) → `LifestyleAnalysis` | **Integrated** (`fetchBackendLifestyleAnalysis`) | Verified `200 OK` across all 4 presets (`PRE-01`–`PRE-04`) and `422` validation |

---

## 3. Feature-by-Feature Migration & Audit Matrix

### Implemented Features
| Feature | Source / Mobile Equivalent | Status | Notes |
|---|---|---|---|
| **Global State, Presets & Validation** | `src/context/LifestyleContext.js`, `src/utils/*` | **Done** | Preserves all 8 habit parameters, 4 presets (`PRE-01`–`PRE-04`), schema validation, and explicit Demo Mode offline fallback. |
| **3D Anatomical Twin & Camera Rig** | `src/components/viewport/*`, `src/hooks/useHumanGlb.js`, `src/utils/threeNativePolyfills.js` | **Done** | `human-body.glb` (`8.44 MB`, `13` meshes, `21` textures), touch orbit/pinch, organ focus, `Outer_Body_Shell` transparency, pulse animations, and `frameloop` pause. |
| **Editorial UI & Mobile Navigation** | `src/navigation/AppNavigator.js`, `src/screens/*`, `src/components/*` | **Done** | Bottom-tab navigation (`Dashboard`, `Habits`, `Insights`, `Recommendations`) matching website theme. |
| **Native Voice Narration (`expo-speech`)** | `src/hooks/useVoiceNarration.js`, `src/components/insights/OrganInsightsPanel.js` | **Done** | Note: `frontend/` has no Web Speech API implementation; mobile narrates the real backend `selectedOrgan.explanation` or `analysis.summary` with `Play`/`Stop`/`Replay`/`Mute` controls, synchronizes camera focus, and stops automatically on screen blur or backgrounding. |
| **Native Step Counter (`expo-sensors`)** | `src/hooks/useStepCounter.js`, `src/components/controls/LifestyleControlsPanel.js` | **Done** | Optional enhancement compatible with the existing backend contract (`exercise_minutes`). Requests permission lazily only when tapped, handles denied/unavailable states gracefully, stops watching when inactive/backgrounded, and applies an educational estimate (`~100 steps ≈ 1 active min`). |

### Audited Features Not Implemented in Existing `frontend/` or `backend/`
Per project rules, unsupported features were **not** fabricated or mocked:

| Audited Feature | Audit Result in `frontend/` & `backend/` | Mobile Status |
|---|---|---|
| **Camera / Gallery Food Image Analysis (`expo-camera` / `expo-image-picker`)** | Not implemented in `frontend/` or `backend/` (no food upload/nutrition endpoints exist). | **Not Applicable** (omitted to avoid fake endpoints or fabricated nutrition estimates). |
| **Voice-Based Lifestyle Logging (`SpeechRecognition`)** | Not implemented in `frontend/` or `backend/`. | **Not Applicable** |
| **Posture Detection / Exercise Recognition** | Not implemented in `frontend/` or `backend/`. | **Not Applicable** |
| **Browser `localStorage` Lifestyle Records** | Not implemented in `frontend/`. | **Not Applicable** (`AsyncStorage` not needed). |

---

## 4. Expo Go vs. Development Build & Verification Notes

1. **Expo Go & Development Build Support:**
   - Both `expo-speech` and `expo-sensors` (`Pedometer`) work in **Expo Go**.
   - `app/app.json` configures the `expo-sensors` config plugin (`motionPermission` / `NSMotionUsageDescription`) so standalone iOS/Android development builds (`npx expo run:android` / `eas build`) include proper permission descriptions.
   - `expo-sensors` `Pedometer.getStepCountAsync(start, end)` is iOS-only; on Android, `Pedometer.watchStepCount` tracks live foreground session steps.
2. **Permissions & Privacy:**
   - Motion/step permission is requested only when the user taps `Sync Steps`. No camera, microphone, or location permissions are requested, and no unnecessary sensor data is stored or transmitted.
3. **Device Verification Limitation:**
   - No physical Android device or emulator (`adb`) is installed on this workstation; verification covers `npx expo-doctor`, Android Hermes Metro bundle export, and live FastAPI endpoint tests.
