# Adversarial Code Review: Plans vs Implementation

**Original review:** 2026-07-28  
**Re-verification 6:** 2026-07-29 (after `e7e8ca5` — seed id fallback + Assistant tab)  
**Scope:** `/home/astinaam/adhikar`  
**This file:** Updated in place after independent re-check.

### Current verdict
**Original feedback items A–G remain DONE** (filesystem, SOS copy, clear modal, dead code, stack nav from LegalCorpus, related-chip push).  

**New residual (post-feedback feature):** `AssistantScreen` opens `LawDetail` via a **Modal** again, bypassing the root stack that E introduced. That is a consistency regression for law-detail navigation, not a reopen of A–D/G.

---

## A–G scorecard

| ID | Item | Result | Evidence |
|---|---|---|---|
| **G** | Modern `expo-file-system` | ✅ | `Paths` / `Directory` / `File` in `src/utils/file.ts`; no `/legacy` |
| **A** | SOS 3s hint | ✅ | `৩ সেকেন্ড ধরে রাখুন`; `SOS_LONG_PRESS_MS = 3000` |
| **B** | Composer-honest SOS copy | ✅ | Composer / Send wording on SOS screen |
| **C** | Clear modal logs+contacts | ✅ | Settings modal title + message |
| **D** | Dead imports / progressAnim | ✅ | Cleaned on SOS / Logger |
| **E** | Stack nav for LawDetail | ✅ *(corpus path)* | `AppNavigator`: `Tabs` + `LawDetail` stack; LegalCorpus `navigate('LawDetail', { law })`; Modal removed from corpus |
| **F** | Related chips open a law | ✅ | `searchLaws` → `navigation.push('LawDetail', …)`; seed fallback now assigns `id` |

### Earlier core items
Durable media, GPS mode, SOS tags, onboarding, permissions, SQLite migration, BLAST/takeaways/Share/disclaimer, camera/gallery, AudioPlayer, phone validation + `tel:` — all still ✅.

---

## New / residual findings (not original A–G)

### 1. Assistant reintroduces LawDetail Modal ⚠️
**File:** `src/screens/AssistantScreen.tsx`

```tsx
<Modal visible={!!detailLaw} ...>
  <LawDetailScreen law={detailLaw} onBack={() => setDetailLaw(null)} />
</Modal>
```

**Why it matters:** E standardized law detail on the root stack so related chips can `push`. Inside the Assistant Modal, `navigation.push` is usually **unavailable**, so keyword chips fall back to Alert instead of opening another law.

#### Fix
- Prefer `navigation.navigate('LawDetail', { law: detailLaw })` (parent stack) and remove the Modal.
- Or pass a stack `navigation` into the modal screen and ensure chips still work.

---

### 2. Seed fallback ids are random ⚠️ (minor)
**File:** `LawDetailScreen.tsx` — `id: \`seed_${Math.random()…}\``

Works for display, but the same seed law gets a new id each open (bad for dedupe / back-stack equality).

#### Fix
Stable id, e.g. `seed_${section}` or hash of `act_name+section`.

---

### 3. Tab IA denser again (P2)
Now **7** tabs (Assistant added). Labels already at `fontSize: 9`. Optional: nest FAQ/Assistant/Settings under fewer primaries.

---

### 4. Typing polish (optional)
`navigation?: any` on LegalCorpus / LawDetail / Assistant — prefer `NativeStackNavigationProp<RootStackParamList>`.

---

## Closing note
Treat the **original adversarial feedback list as closed**.  
Only actionable follow-ups from this pass: **route Assistant → LawDetail through the stack** (so F keeps working there), and optionally stabilize seed ids.
