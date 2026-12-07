# BODYVERSE Mobile Application (`app/`)

Native React Native + Expo mobile client for **BODYVERSE**, replicating the web application (`frontend/`) and connecting directly to the FastAPI backend (`backend/`).

> **Educational Disclaimer:** BODYVERSE is an educational visualization tool and does not provide medical diagnoses or clinically validated health assessments.

---

## 1. Prerequisites

- **Node.js** 20+ and **npm**
- **Expo Go** (for quick mobile testing) or an **Android/iOS Development Build**
- Running **BODYVERSE FastAPI Backend** (`backend/` with `backend/requirements.txt` installed)

---

## 2. Installation

From the `app/` directory:

```bash
cd app
npm install
```

---

## 3. Environment Setup & Backend Connection

1. Copy the non-secret example environment file:

```powershell
Copy-Item .env.example .env
```

2. Configure `EXPO_PUBLIC_API_URL` in `app/.env` as needed:
   - **Deployed Backend (HTTPS):** `EXPO_PUBLIC_API_URL=https://your-bodyverse-api.example.com`
   - **Physical Phone on Same Wi-Fi:** `EXPO_PUBLIC_API_URL=http://<YOUR_COMPUTER_LAN_IP>:8000`
     *(When unset, `src/utils/env.js` automatically derives the LAN host IP from Expo's `hostUri`.)*
   - **Android Emulator:** `http://10.0.2.2:8000` (auto-selected when unset on Android)
   - **iOS Simulator / Web:** `http://localhost:8000` (auto-selected when unset)

> Never place `GEMINI_API_KEY` or other backend secrets in `app/.env`. All AI & vision calls stay server-side in `backend/`.

3. Install Python dependencies and start the FastAPI backend from `backend/`:

```powershell
cd ..\backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

*(Using `--host 0.0.0.0` allows physical devices on your local Wi-Fi to reach the backend.)*

---

## 4. Running & Testing with Expo

From `app/`:

```bash
npx expo start -c
```

- Press **`a`** for Android emulator, **`i`** for iOS simulator, or scan the QR code with **Expo Go** on a physical device.
- Run project diagnostics:
  ```bash
  npx expo-doctor
  ```
- Verify Android Hermes Metro bundling:
  ```bash
  npx expo export --platform android --output-dir .expo-verify-dist
  ```

---

## 5. Folder Structure

```text
app/
├── App.js                        # Font loading, SafeAreaProvider, NutritionProvider, LifestyleProvider, AppNavigator
├── app.json                      # BODYVERSE metadata, com.bodyverse.app, EAS projectId, permissions, icons/splash
├── eas.json                      # EAS Build profiles (development, preview APK, production AAB)
├── metro.config.js               # Metro assetExts configured for .glb / .gltf / .bin
├── .env.example                  # Non-secret EXPO_PUBLIC_API_URL template
├── MIGRATION_PLAN.md             # Feature parity & API integration matrix
├── assets/
│   ├── models/human-body.glb     # Original 3D anatomical twin (13 meshes, 21 PNG textures)
│   └── *.png                     # App icon, adaptive icons, splash screen, favicon
└── src/
    ├── components/
    │   ├── common/               # BrandMark, ImageUploader, ImpactDistributionStrip, MethodologyFooter, SpinningIcon
    │   ├── controls/             # LifestyleControlsPanel, HabitSlider, SegmentedField, SelectField
    │   ├── insights/             # OrganInsightsPanel (Overview, Nutrition Snapshot, Monograph, Voice Narration)
    │   ├── layout/               # HeaderBar, ScreenLayout
    │   ├── nutrition/            # NutritionScanPanel, MealAnalysisReview, PackagedLabelReview, ManualEntryPanel, FoodLogSection, NutritionSummaryGrid
    │   ├── recommendations/      # RecommendationsSection
    │   └── viewport/             # HumanViewport, HumanGlbModel, CameraRig, ModelErrorBoundary
    ├── context/                  # NutritionContext, LifestyleContext
    ├── hooks/                    # useNutrition, useLifestyle, useHumanGlb, useVoiceNarration, useStepCounter
    ├── navigation/               # AppNavigator (Tabs: Studio, What-If, Nutrition, Habits, Insights + Recommendations, Methodology)
    ├── screens/                  # DashboardScreen, WhatIfScreen, NutritionScreen, HabitsScreen, InsightsScreen, RecommendationsScreen, MethodologyScreen
    ├── services/                 # apiClient, analysisService, nutritionService, mockAnalysisService
    ├── theme/                    # Editorial design tokens (colors, Manrope/Newsreader fonts, spacing)
    └── utils/                    # env, habitPresets, lifestyleValidation, imageValidation, nutritionModel, organModel, organMeshMapping, formatters, runtimePolyfills, threeNativePolyfills
```

---

## 6. Building an Installable Android APK

`app/eas.json` is configured with a **`preview`** profile (`"android": { "buildType": "apk" }`) and `app/app.json` sets `"package": "com.bodyverse.app"`.

### Option A: EAS Cloud Build (Recommended — no local Android SDK required)

1. Authenticate with Expo:
   ```bash
   npx eas-cli login
   ```
2. Build the installable Android APK:
   ```bash
   cd app
   npx eas-cli build --platform android --profile preview
   ```
   EAS will prompt to generate an Android keystore on first build and output a download link for the `.apk`.

### Option B: Local Android Build (Requires Android Studio / SDK & Java JDK 17+)

1. Ensure `ANDROID_HOME` and Android SDK Platform Tools are installed.
2. Generate native Android project and build release APK:
   ```bash
   cd app
   npx expo prebuild --platform android
   cd android
   ./gradlew assembleRelease
   ```
   The APK will be output to `app/android/app/build/outputs/apk/release/app-release.apk`.
