# AGENTS.md — Adhikar

## Stack
- App: **অধিকার (Adhikar)** — offline-first civic safety / legal SOS for Bangladesh (Expo + React Native + TypeScript)
- Always target the **latest stable Expo SDK** (check `npm view expo version` / https://expo.dev/sdk before upgrading)
- Current latest stable: **Expo SDK 57** (`expo@^57.0.0`, RN 0.86, React 19.2)
- Prefer `npx expo install <pkg>` so native module versions match the SDK
- Pin `expo` to a SDK range (e.g. `^57.0.0`); avoid `"expo": "*"` in commits

## Product constraints
- Offline-first: SQLite + AsyncStorage; no required network for core features
- UI / seed content primarily **Bengali**
- Emergency SOS uses `expo-sms` (opens system composer — do not claim silent auto-send)
- Evidence media must be durable under app document storage

## Code layout
- Entry: `App.tsx`
- Screens: `src/screens/`
- Components: `src/components/`
- DB: `src/db/` (`index.ts`, `seedData.ts`, `seedFAQ.ts`)
- Utils: `src/utils/` (`sms.ts`, `storage.ts`, `file.ts`, `export.ts`)
- Navigation: `src/navigation/AppNavigator.tsx`
- Review notes: `feedbacks.md`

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
