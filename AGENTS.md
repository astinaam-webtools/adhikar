# AGENTS.md — Adhikar

## Stack
- App: **অধিকার (Adhikar)** — offline-first civic safety / legal SOS for Bangladesh (Expo + React Native + TypeScript)
- **Required SDK: Expo 57** (`expo@^57.0.0`) with React Native **0.86** and React **19.2.x** (see https://docs.expo.dev/versions/latest/)
- Always prefer the **latest stable Expo SDK** when upgrading further (check `npm view expo version` / https://expo.dev/sdk)
- Prefer `npx expo install <pkg>` so native module versions match the SDK
- Pin `expo` to `^57.0.0` (or the current SDK range); **never** leave `"expo": "*"` in commits
- Align the tree with: `npx expo install expo@^57.0.0 --fix` then `npx expo-doctor`
- Splash packaging uses `expo-splash-screen` (config plugin + runtime `preventAutoHideAsync` / `hideAsync`)
- Store builds need `ios.bundleIdentifier` and `android.package` in `app.json` (e.g. `com.adhikar.app`)
- EAS: `eas.json` preview/development use `android.buildType: "apk"` for sideload; `minSdkVersion` 33 (ExecuTorch / Android 13+)
- `react-native-executorch@0.9.x` docs list RN through **0.85**; Expo 57 is RN **0.86** — Android native linking is **disabled** via `react-native.config.js` (avoids silent launch crashes).
- `expo-litert-lm` Android native linking is also **disabled** (`react-native.config.js` + `package.json` `expo.autolinking.exclude`) — registering the module loads `liblitertlm_jni` / MediaPipe at process start and caused instant launch crashes on device. JS adapter in `src/ai/litert/` remains; Assistant uses offline ranking until a safer load path is verified with logcat.
- See `docs/litert-gemma-plan.md` for the intended Gemma 4 E2B path.

## Product constraints
- Offline-first: SQLite + AsyncStorage; no required network for core features
- UI / seed content primarily **Bengali**
- Emergency SOS uses `expo-sms` (opens system composer — do not claim silent auto-send)
- Evidence media must be durable under app document storage

## Code layout
- Entry: `App.tsx`
- Screens: `src/screens/`
- Components: `src/components/` (in-app logo: `BrandMark.tsx`)
- Theme: `src/theme/colors.ts` (`#090D16` bg, `#10B981` primary)
- Brand / build assets: `assets/` (see below)
- DB: `src/db/` (`index.ts`, `seedData.ts`, `seedFAQ.ts`)
- Utils: `src/utils/` (`sms.ts`, `storage.ts`, `file.ts`, `export.ts`)
- Navigation: `src/navigation/AppNavigator.tsx`
- Review notes: `feedbacks.md`

## Brand assets
- Source of truth: `assets/brand/logo-mark.svg` (shield mark; color via `currentColor`)
- Build outputs (commit these): `assets/icon.png` (1024 opaque), `assets/adaptive-icon.png` (transparent FG, ~66% safe zone), `assets/splash-icon.png`, `assets/favicon.png`
- Regenerate rasters: `npm run assets:generate` → `scripts/generate-brand-assets.mjs` (uses `sharp`)
- Wire via `app.json`: `expo.icon`, `android.adaptiveIcon.foregroundImage`, `web.favicon`, and `expo-splash-screen` plugin (`backgroundColor: #090D16`)
- In-app chrome uses SVG `BrandMark` (emerald); store icon uses white mark on `#090D16`
- `android/` and `ios/` are gitignored — icon/splash apply on next prebuild / EAS / dev-client rebuild
- Splash appearance is not reliable in Expo Go / plain `expo start` with `expo-dev-client`; verify on preview/production native builds

## Filesystem (expo-file-system)
- Use the **new** API: `Paths`, `Directory`, `File` from `"expo-file-system"`
- Do **not** use `"expo-file-system/legacy"` long-term
- Do **not** call main-entry `copyAsync` / `getInfoAsync` / `documentDirectory` — those stubs throw on SDK 54+
- Persist evidence under `Paths.document` + `evidence/`; never keep picker temp URIs in SQLite

## Conventions
- Keep changes scoped; match existing dark theme tokens in `src/theme/colors.ts`
- Prefer shared hooks (`useLocation`, `useDebounce`) over duplicated screen logic
- After dependency upgrades: `npx expo install --fix`
- Do not commit `node_modules/`, `.expo/`, or `.env`
