# Plan: On-device Gemma 4 via LiteRT-LM (keep Expo 57)

## Goal
Restore **on-device generation** on Android without downgrading Expo, by replacing crashed ExecuTorch/Qwen with **Google LiteRT-LM + Gemma 4 E2B**, while keeping offline ranking fallback and never blocking app launch.

**Out of scope for this pass:** EmbeddingGemma semantic RAG (retrieval upgrade); that is a follow-up.

## Why this stack
| Option | Verdict |
|--------|---------|
| ExecuTorch + Qwen | Disabled on Android (RN 0.86 crash) |
| EmbeddingGemma | Improves retrieval only — does not generate answers |
| **expo-litert-lm + Gemma 4 E2B** | Expo Modules, Android API 31+, RN 0.74+ peers, production-tested elsewhere — best fit for Expo 57 |

Package: `expo-litert-lm@^0.1.2`  
Runtime API: `isLiteRtAvailable`, `loadLiteRtModel`, `generateLiteRtResponse`, `unloadLiteRtModel`, `addLiteRtTokenListener`  
Model: Gemma 4 E2B Instruct `.litertlm` from `litert-community` (download at runtime, ~1–2.6 GB)

## Architecture

```
AssistantScreen
  ├─ boot: ranking-only chat always works
  ├─ ModelSetup: download .litertlm → loadLiteRtModel (optional)
  └─ askAssistant(query, generate?)
        ├─ retrieve (rank.ts) — unchanged
        ├─ if LiteRT loaded → generateLiteRtResponse(flattened prompt)
        └─ else composeFallback
```

Keep `react-native.config.js` excluding ExecuTorch on Android. Do not init any LLM at `App.tsx` boot.

## Workstreams

### A — Dependencies & config
1. `npx expo install expo-litert-lm` (Expo Modules autolinking — **do not** add as `app.json` config plugin; package has no `app.plugin.js`)
2. Keep `minSdkVersion` 33 (≥31 required by LiteRT Android)
3. Set `kotlinVersion` to **2.3.0** via `expo-build-properties` — `litertlm-android:0.11.0` ships Kotlin metadata 2.3.0; Expo 57’s default Kotlin 2.1.x cannot compile against it
4. Also pin root `classpath('org.jetbrains.kotlin:kotlin-gradle-plugin:2.3.0')` via `plugins/withAndroidKotlinToolchain.js` — `kotlinVersion` alone updates the catalog/stdlib, but Expo 57 still resolves the unversioned Kotlin Gradle plugin as 2.1.x (breaks `react-native-safe-area-context` with mixed 2.3 stdlib + 2.1 compiler)
5. Document model size / RAM in AGENTS.md

### B — Model catalog + download
1. `src/ai/litert/catalog.ts` — model id, filename, HTTPS URL, expected size, min RAM note
2. `src/ai/litert/download.ts` — download to `Paths.document/models/` via expo-file-system (new API), resume if possible, progress callback, verify file exists/size
3. Storage keys: model path / downloaded flag (reuse or extend `MODEL_DOWNLOADED`)

### C — Generation adapter
1. `src/ai/litert/runtime.ts` — available? load/unload; `generateFromMessages(ChatMessage[])` → single prompt string → `generateLiteRtResponse`
2. Prompt flatten: system + user turns; cap tokens; temperature ~0.4 for legal factual tone
3. Errors → null so `askAssistant` falls back
4. Never call LiteRT on web (`slm.web.ts` / Platform checks)

### D — Assistant / ModelSetup UI
1. Refactor `AssistantScreen` away from ExecuTorch-only `useAdhikarLLM` as the Android path
2. New hook or controller: `useLiteRtSession` with `{ available, downloading, progress, ready, error, startDownload, skip, generate }`
3. `ModelSetupScreen` reused with progress from download (not ExecuTorch downloadProgress)
4. Skip → templates forever until Settings reset
5. iOS: prefer LiteRT if available; else ExecuTorch if linked; else fallback

### E — Safety / launch
1. No native LLM load in `App.tsx`
2. Lazy import of `expo-litert-lm` inside runtime (try/catch)
3. If native module missing (old APK) → behave as ranking-only
4. Unload on Assistant blur optional (save RAM)

### F — Validate & ship
1. `npm ci`, `expo prebuild --platform android --clean` (plugin links)
2. Metro export Android `--no-bytecode`
3. Adversarial reviews (Composer + Grok) until APPROVE / APPROVE_WITH_NITS
4. EAS `preview` Android APK build

## Risks
- First EAS Gradle may fail if `litertlm-android` AAR / NDK clash on RN 0.86 — catch in review/build logs
- Large model download on cellular — UI must show size + skip
- OOM on low-RAM devices — document 4 GB+; catch load errors
- HF URL / license gating — use public litert-community asset; document attribution

## Success criteria
- App opens without crash (no ExecuTorch on Android)
- Without model: Assistant ranking fallback works
- With downloaded Gemma: `askAssistant` uses LiteRT generate when load succeeds
- Preview APK builds on EAS
