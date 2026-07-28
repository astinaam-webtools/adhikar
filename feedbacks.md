# Adversarial Code Review: Plans vs Implementation

**Original review:** 2026-07-28  
**Re-verification 5:** 2026-07-29 (after commit `88cdc2e` — stack nav + related chips)  
**Scope:** `/home/astinaam/adhikar`  
**This file:** Updated in place after independent code review.

### Current verdict
**Feedback items A–G are VERIFIED DONE.**  
Prior gaps (E type-only, F Alert-only) are fixed in `88cdc2e`. Remaining notes below are minor polish, not blockers for closing the feedback list.

---

## Scorecard

| ID | Item | Result | Evidence |
|---|---|---|---|
| **G** | Modern `expo-file-system` | ✅ | `src/utils/file.ts` → `Paths` / `Directory` / `File`; no `/legacy` |
| **A** | SOS 3s hint | ✅ | Idle text `৩ সেকেন্ড ধরে রাখুন`; `SOS_LONG_PRESS_MS = 3000` |
| **B** | Composer-honest SOS copy | ✅ | Blast + empty-contact strings mention কম্পোজার / Send |
| **C** | Clear modal logs+contacts | ✅ | Title + message in `SettingsScreen` |
| **D** | Dead imports / progressAnim | ✅ | Removed from SOS / Logger |
| **E** | Stack nav for LawDetail | ✅ | `createNativeStackNavigator`; `Tabs` + `LawDetail`; Modal removed from LegalCorpus; `navigate('LawDetail', { law })` |
| **F** | Related chips open a law | ✅ | `handleKeywordPress` → `searchLaws` → `navigation.push('LawDetail', { law: match })`; Alert only if no match |

### Earlier core items (still good)
| Area | Result |
|---|---|
| Durable media, GPS mode, SOS tags, onboarding | ✅ |
| Permissions, SQLite media migration | ✅ |
| BLAST 15 points, takeaways, Share, disclaimer | ✅ |
| Camera/gallery, AudioPlayer progress | ✅ |
| Phone allowlist + `tel:` dial | ✅ |

---

## Minor polish (optional — not feedback blockers)

1. **Nested navigate typing** — `LegalCorpusScreen` / `LawDetailScreen` use `navigation?: any`. Prefer `NativeStackNavigationProp<RootStackParamList>` + `RouteProp` (or `useNavigation` / `useRoute`).
2. **Seed fallback without `id`** — If chip match falls back to `SEED_LAWS`, entries are `Omit<Law,'id'>` cast to `Law`. Prefer matching DB rows only, or assign a stable id before `push`.
3. **Tab → stack navigate** — From inside tabs, `navigation.navigate('LawDetail')` relies on RN parent bubbling. Works in RN6; if a device ever no-ops, use `navigation.getParent()?.navigate('LawDetail', { law })`.
4. **Settings blurb** — Template card still says messages “পাঠানো হবে” (generic UX copy). Fine; SOS screen honesty was the real issue and is fixed.

---

## Closing note
The feedback list from the adversarial review is **closed**. Optional polish above can land later; no remaining P0/P1 gaps from A–G.
