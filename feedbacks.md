# Adversarial Code Review: Plans vs Implementation

**Original review:** 2026-07-28  
**Re-verification:** 2026-07-29  
**Scope:** All Adhikar plan files vs codebase under `/home/astinaam/adhikar`  
**This file:** Updated in place after a code re-check (not rewritten from scratch).

### Plan sources reviewed
| Plan | Path |
|---|---|
| Full app plan | `~/.gemini/.../adhikar_full_plan.md` |
| Stretch overview | `~/.gemini/.../adhikar_stretch_features_plan.md` |
| Feature 1 — Media evidence | `~/.gemini/.../plan_feature1_media_evidence.md` |
| Feature 2 — Settings / SOS | `~/.gemini/.../plan_feature2_settings_sos_customizer.md` |
| Feature 3 — Law detail | `~/.gemini/.../plan_feature3_law_detail_reader.md` |

### Current verdict (2026-07-29)
Most P0/P1 fixes landed correctly (GPS mode, SOS tags, onboarding persistence, permissions, SQLite migration, BLAST 15 points, takeaways, camera+gallery, AudioPlayer progress, last-known location, contact dial/validation logic).

**One critical regression remains:** media durability (#1) looks fixed in app code but uses **deprecated `expo-file-system` APIs that throw at runtime**, so copies silently fall back to temp URIs. Treat #1 as **NOT DONE** until the import path is corrected.

---

## Severity legend
- **P0** — Breaks trust in an emergency / loses evidence / plan-critical demo lie
- **P1** — Clear plan miss or correctness bug users will hit
- **P2** — Incomplete polish / dead code / inconsistent architecture
- **P3** — Stretch / nice-to-have still open

### Status markers
- ✅ **VERIFIED DONE** — re-checked in code on 2026-07-29
- ❌ **STILL OPEN** — not fixed, or claimed fixed but still broken
- ⚠️ **PARTIAL** — some work done; follow the instructions below

---

## Critical findings (P0)

### 1. Media durable storage ❌ STILL OPEN (was incorrectly marked resolved)
**Plans:** Feature 1 — copy photo/voice into `documentDirectory`, persist stable URIs.

**What exists now:**
- `src/utils/file.ts` calls `FileSystem.copyAsync` / `getInfoAsync` / `makeDirectoryAsync` / `deleteAsync` and uses `FileSystem.documentDirectory`.
- `IncidentLoggerScreen` and `deleteLog()` call these helpers correctly at the app layer.

**Why it still fails:**
- Package is `expo-file-system@19`. Importing those methods from `"expo-file-system"` loads **legacy warning stubs that throw at runtime**.
- Docs say: migrate to new `File`/`Directory` API **or** `import … from "expo-file-system/legacy"`.
- Current `catch` returns `tempUri`, so evidence still evaporates.

#### Clear instructions
1. Open `src/utils/file.ts`.
2. Change the import to the legacy entry (fastest fix):

```ts
import * as FileSystem from 'expo-file-system/legacy';
```

3. Keep the rest of the helper logic the same (`documentDirectory`, `copyAsync`, etc.).
4. **Do not** swallow copy failures with a silent temp-URI fallback for production. Prefer:

```ts
} catch (error) {
  console.error('Error saving media to durable storage:', error);
  throw error; // or Alert in the screen and abort save
}
```

5. Verify manually:
   - Attach photo + voice → save log → force-quit app → reopen → thumbnail/audio still play.
   - Delete log → confirm files under `…/evidence/` are removed.
6. Optional (better long-term): rewrite helpers with `Paths.document` + `File`/`Directory` from the new API instead of legacy.

---

### 2. GPS accuracy setting applied at runtime ✅ VERIFIED DONE
- `useLocation` maps `high|balanced|low` → `Location.Accuracy.*`.
- `EmergencySOSScreen` uses `useLocation()`.

#### Remaining follow-up (P1, not P0)
- `IncidentLoggerScreen.fetchCurrentLocation` still uses bare `getCurrentPositionAsync({})` and ignores GPS mode / last-known cache.
- **Instruction:** replace that local fetch with `useLocation()` (or call `getGPSMode()` the same way).

---

### 3. SOS template tags ✅ VERIFIED DONE
- `buildSOSMessage` substitutes `{LOCATION_URL}` / `{TIMESTAMP}` and avoids double-append when tags exist.
- Settings has insert chips.

#### Remaining follow-up (P2)
- Live preview in `SettingsScreen` **always** appends sample location/time under the template, even when tags are already in the text → looks doubled for the new default template.
- **Instruction:** preview should run the same substitution rules as `buildSOSMessage` (or hide the extra footer when tags are present).

---

### 4. Onboarding persistence ✅ VERIFIED DONE
- `getOnboardingCompleted` / `setOnboardingCompleted` wired in `App.tsx`.

---

### 5. Android permissions + plugins ✅ VERIFIED DONE
- `app.json` includes camera/mic/storage + `expo-image-picker` / `expo-av` plugins.

---

### 6. SQLite schema migration ✅ VERIFIED DONE
- `PRAGMA table_info(logs)` + `ALTER TABLE … ADD COLUMN` for `image_uri` / `audio_uri`.

---

## High findings (P1)

### 7. Law detail navigation architecture ❌ STILL OPEN
Still Modal + prop drilling; no `RootStackParamList`; tabs-only navigator.

#### Clear instructions
1. In `src/types/index.ts` add:

```ts
export type RootStackParamList = {
  Tabs: undefined;
  LawDetail: { law: Law };
};
```

2. In `AppNavigator.tsx`, wrap the tab navigator in `createNativeStackNavigator`.
3. Remove the `Modal` from `LegalCorpusScreen`; navigate with `navigation.navigate('LawDetail', { law })`.
4. Convert `LawDetailScreen` to a stack screen that reads `route.params.law` and uses `navigation.goBack()`.

---

### 8. Citizen rights takeaways ✅ VERIFIED DONE
- Uses `law.rights_takeaways` or category-specific fallbacks (not one generic arrest list for all laws).

---

### 9. Missing law-detail plan pieces ⚠️ PARTIAL
| Planned | Status | Instruction |
|---|---|---|
| Copy (`expo-clipboard`) | Done | — |
| Share via `Share.share` **or** SMS | SMS only | In `LawDetailScreen.handleShare`, try `Share.share({ message: formattedText })` from `react-native`; keep SMS as optional secondary action |
| Line-numbered legal body | Missing | Split `content_bn` on newlines and render `১.` / index prefixes in a mapped `Text` list |
| Related laws / FAQ chips navigate | Keyword pills inert | Store related section ids; on press `navigate('LawDetail', { law })` after lookup |
| Copy feedback | Alert OK | Optional: shorter toast later |

---

### 10. BLAST 15-point directive ✅ VERIFIED DONE
- Seed content includes points ১–১৫.

---

### 11. Multi-contact SMS “blast” honesty ⚠️ PARTIAL
Still `SMS.sendSMSAsync` (opens composer). Copy still implies automatic send (“পাঠানো হবে”, “প্রসেস করা হয়েছে”).

#### Clear instructions
1. Update SOS UI strings to say the system SMS composer will open with all numbers pre-filled; user must tap Send.
2. Change success alert to only show after `result === 'sent'`, and if `cancelled`, show a neutral message (do not claim success).
3. Do not claim silent/background blast anywhere in UI or demo script.

---

### 12. Last-known location cache ✅ VERIFIED DONE (hook)
- Cache write/read in `useLocation` works.

#### Remaining follow-up
- SOS UI does not surface `isCached` (hook returns it unused).
- **Instruction:** when `isCached`, show status like `শেষ জানা স্থান (ক্যাশ): …` on `SOSButton` / location line.

---

### 13. SOS confirm UX ❌ STILL OPEN
Still 1.5s hold; no 3-2-1 countdown; no confirm modal/swipe; `progressWidth` still dead.

#### Clear instructions
1. Set `SOS_LONG_PRESS_MS = 3000`.
2. Show countdown text `3` → `2` → `1` from `Math.ceil((1 - holdProgress) * 3)` while holding.
3. Remove unused `progressWidth` / `primaryContact` or actually render the animated width on the button.
4. Optional plan-faithful path: after hold completes, open `ConfirmationModal` before `triggerSOS()`.

---

### 14. Settings reset + export label ⚠️ PARTIAL
- Clear logic **does** delete logs and contacts ✅
- Claimed label fix is **false**: export button still reads `"লগ ডাটা ব্যাকআপ ব্যাকআপ"`.
- Clear button still says `"সব লগ মুছুন"` while contacts are also wiped.

#### Clear instructions
1. In `SettingsScreen.tsx` change export label to exactly: `লগ ডাটা ব্যাকআপ`.
2. Change clear button to: `সব লগ ও পরিচিতি মুছুন`.
3. Align modal title/message with “logs + contacts”.
4. (Optional) Export JSON of `{ logs, contacts, settings }` instead of clipboard text only.

---

### 15. AudioPlayer duration & progress ✅ VERIFIED DONE

---

### 16. Camera & Gallery paths ✅ VERIFIED DONE
- Both `launchCameraAsync` and `launchImageLibraryAsync` exist and copy via `saveMediaToDurableStorage` (blocked until #1 import fix).

---

### 17. Tab IA overflow ❌ STILL OPEN (P2/P1 UX)
Six tabs remain.

#### Clear instructions (pick one)
- **A (plan-like):** 4 primary tabs; move FAQ + Settings behind a header gear / stack screens.  
- **B (keep 6):** increase tab bar height / icon-only on small widths so SOS stays tappable.

---

## Medium findings (P2)

### 18. Storage key naming ⚠️ PARTIAL
Keys exist and work; names still differ from plan docs. Onboarding key **is used now** (old note “unused” is obsolete).

#### Instruction
No runtime change required for demo. If aligning docs: update plan keys to match code, or add one-time read fallbacks for old key names.

---

### 19. FAQ type duplication ❌ STILL OPEN
#### Instruction
1. Delete the duplicate `FAQ` interface from `seedFAQ.ts`.
2. Import `FAQ` from `src/types`.
3. Keep DB storage as comma-joined `string`; convert arrays only at seed time.

---

### 20. Seed corpus stretch gaps ⚠️ PARTIAL
Laws/FAQ/BLAST OK. Still missing RightsChecklist, nearest stations lookup, full DB backup/restore.

#### Instruction (priority order if time)
1. Add `RightsChecklist.tsx` + optional fields on incident logs.  
2. Add a small SQLite `places` seed for Dhaka police/legal aid.  
3. Export/import JSON backup of DB tables.

---

### 21. Contacts Phase 6 ⚠️ PARTIAL
| Item | Status | Instruction |
|---|---|---|
| 6.1 Phonebook import | Missing | `npx expo install expo-contacts`; add import button |
| 6.2 Edit contact | Missing | Add `updateContact` in db + edit UI |
| 6.3 Reorder | Partial | Keep primary star or add up/down |
| 6.4 Groups | Missing | Optional stretch |
| 6.5 Quick-call | ✅ Done (`Linking.openURL('tel:…')`) | — |
| 6.6 Validation | ⚠️ Partial | Remove overly broad `\d{3,6}` alt from regex so only `999`/`01XXXXXXXXX`/`+8801…` (and chosen helplines) pass |

Current risky pattern in `ContactsScreen.tsx`:

```ts
/^(999|9991|109|106|1090|16122|\d{3,6})$/
```

`\d{3,6}` accepts almost any short number. Replace with an explicit allowlist.

---

### 22. Incident logger Phase 5 ⚠️ PARTIAL
| Item | Status | Instruction |
|---|---|---|
| 5.1/5.2 Photo+audio | Present; durability blocked by #1 | Fix #1 first |
| 5.3 Auto-location toggle | Missing | Add Switch; when off pass null lat/lng |
| 5.4 Export on Logger | Missing | Wire `generateLogReport` + Share/Clipboard on Logger header |
| 5.5 Categories | Missing | Add tag chips + DB column if needed |
| 5.6 Search/filter | Missing | Local filter on note/badge/date |
| 5.7 Edit log | Missing | Add `updateLog` |
| 5.8 Undo delete | Missing | Soft-delete + 5s Snackbar undo |

---

### 23. UX / polish Phase 7 ❌ STILL OPEN
No `assets/`, no Noto Sans Bengali, no theme toggle, no pull-to-refresh, weak empty states on contacts/logs.

#### Instruction
Only if demo time remains: add pull-to-refresh + `EmptyState` on Contacts/Logger first (highest UX ROI).

---

### 24. Dead code smells ⚠️ PARTIAL
| Old note | Now |
|---|---|
| Settings unused contact imports | Fixed (used by clear-all) |
| `useLocation` unused | Fixed on SOS; still unused on Logger |
| `progressWidth` / `primaryContact` | Still dead — delete or use |
| Missing `AudioRecorderModal` etc. | Still absent (stretch) |

---

### 25. Legal content disclaimer ⚠️ PARTIAL
Takeaways/BLAST improved. Still no “consult a lawyer / not legal advice” near law body.

#### Instruction
Add one disclaimer line under law text in `LawDetailScreen` (reuse Settings disclaimer wording).

---

## Re-verification scorecard (2026-07-29)

| ID | Item | Result |
|---|---|---|
| #1 | Durable media | ❌ **Broken import** — must use `expo-file-system/legacy` or new File API |
| #2 | GPS mode | ✅ Done (wire Logger too) |
| #3 | SOS tags | ✅ Done (fix preview) |
| #4 | Onboarding persist | ✅ Done |
| #5 | Permissions | ✅ Done |
| #6 | DB migration | ✅ Done |
| #7 | Stack nav for law detail | ❌ Open |
| #8 | Per-law takeaways | ✅ Done |
| #9 | Share / lines / related chips | ⚠️ Partial |
| #10 | BLAST 15 points | ✅ Done |
| #11 | Honest SMS copy | ⚠️ Partial |
| #12 | Last-known location | ✅ Done (show `isCached` in UI) |
| #13 | 3s / countdown SOS | ❌ Open |
| #14 | Clear-all + labels | ⚠️ Logic done; labels still wrong |
| #15 | AudioPlayer progress | ✅ Done |
| #16 | Camera + gallery | ✅ Done |
| #21.5/#21.6 | Call + validation | ⚠️ Call done; tighten regex |

### Stretch plans
| Feature | Result |
|---|---|
| F1 Media evidence | ⚠️ UI+wiring done; **persistence still fails at runtime** until #1 |
| F2 Settings & SOS | ✅ Mostly done; label/preview nits remain |
| F3 Law detail reader | ⚠️ Content better; nav/share/related still short of plan |

---

## Fix order (do in this sequence)

1. **#1** — Change `src/utils/file.ts` import to `expo-file-system/legacy` (or new File API). Remove silent temp fallback. Test kill/reopen.
2. **#14** — Fix duplicate “ব্যাকআপ” label + clear-button copy.
3. **#11** — Honest SOS SMS composer messaging.
4. **#21 validation** — Remove `\d{3,6}` hole.
5. **Logger GPS** — Use `useLocation()` so GPS mode applies everywhere.
6. **#13** — 3s hold + countdown text; delete dead animated vars.
7. **#3 preview** — Match substitution rules in Settings preview.
8. **#7 / #9** — Stack navigator + Share + related chips (if time).

---

## Closing note

Earlier “RESOLVED” notes in this file were partly aspirational. The 2026-07-29 re-check keeps credit for real fixes and marks **#1 as the only remaining P0 blocker**: without the correct FileSystem import, photo/voice evidence is still not durable despite the new helper layer.
