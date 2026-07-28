# Dev-time Law Fetch & Curate Pipeline

## Goal

Establish a development-only pattern for laws:

**fetch (dev) → curate (edit) → generate seed → app DB**

The Expo app stays offline-first. It does **not** fetch laws at runtime. Users always read from local SQLite (or in-memory on web), seeded from `src/db/seedData.ts`.

## Source

| Item | Value |
|------|--------|
| Official site | [http://bdlaws.minlaw.gov.bd](http://bdlaws.minlaw.gov.bd) |
| When | Development only (`npm run laws:fetch`) |
| What | Specific acts/sections listed in `scripts/law-sources.json` |

Example targets to wire first (matching current corpus):

- Code of Criminal Procedure, 1898 — ss. 50, 54, 61, 76, 167
- Constitution — Arts. 31, 32, 33, 35
- Related acts already summarized in seed (cyber, labour, etc.) — add URLs as needed

## Flow

```
bdlaws.minlaw.gov.bd
        │
        ▼
 scripts/fetch-laws.mjs
        │
        ▼
 data/raw/<slug>.json          ← untouched scraped text + metadata
        │
        ▼  (human curation)
 data/curated/laws.json        ← Adhikar Law shape (source of truth for content)
        │
        ▼
 scripts/generate-seed.mjs
        │
        ▼
 src/db/seedData.ts            ← SEED_LAWS (generated; do not hand-edit long-term)
        │
        ▼
 src/db/index.ts initDatabase  ← SQLite / memory on first empty seed
        │
        ▼
 LegalCorpusScreen             ← searchLaws / getAllLaws (unchanged)
```

## Data shapes

### Raw (`data/raw/<slug>.json`)

```json
{
  "sourceUrl": "http://bdlaws.minlaw.gov.bd/...",
  "fetchedAt": "2026-07-29T00:00:00.000Z",
  "act_name": "The Code of Criminal Procedure, 1898",
  "section": "54",
  "raw_title": "...",
  "raw_content": "..."
}
```

### Curated (`data/curated/laws.json`)

Matches existing `Law` fields (no runtime `id`):

```json
[
  {
    "act_name": "ফৌজদারি কার্যবিধি, ১৮৯৮",
    "section": "ধারা ৫৪",
    "title_bn": "...",
    "content_bn": "...",
    "keywords": "...",
    "category": "arrest",
    "rights_takeaways": ["..."]
  }
]
```

Categories: `arrest` | `remand` | `constitutional` | `cyber` | `general`

## Files to add / change

| Path | Role |
|------|------|
| `scripts/law-sources.json` | Allowlist of act/section URLs + slug + category hint |
| `scripts/fetch-laws.mjs` | Fetch HTML from bdlaws, strip text, write `data/raw/` |
| `scripts/generate-seed.mjs` | Read curated JSON → rewrite `SEED_LAWS` in `seedData.ts` |
| `data/raw/` | Raw fetch output |
| `data/curated/laws.json` | Human-edited corpus (bootstrap from current `SEED_LAWS`) |
| `src/db/seedData.ts` | Generated seed; keep `SEED_CONTACTS` (or sibling curated file later) |
| `package.json` | `laws:fetch`, `laws:generate` scripts |
| `src/db/index.ts` | **No change** to read path |

## npm scripts

```json
{
  "laws:fetch": "node scripts/fetch-laws.mjs",
  "laws:generate": "node scripts/generate-seed.mjs"
}
```

## Dev workflow

1. Add or adjust entries in `scripts/law-sources.json`.
2. Run `npm run laws:fetch` — inspect `data/raw/`.
3. Curate: copy/adapt useful text into `data/curated/laws.json` (Bengali citizen-facing summary, keywords, category, takeaways).
4. Run `npm run laws:generate` — refreshes `src/db/seedData.ts`.
5. Restart the app. Note: `initDatabase` only seeds when the `laws` table is empty; existing installs keep old rows until DB is cleared or a re-seed/version bump is added later.

## Implementation todos

1. Add `scripts/law-sources.json` with current corpus sections + bdlaws URLs.
2. Add `scripts/fetch-laws.mjs` writing `data/raw/*.json`.
3. Migrate current `SEED_LAWS` into `data/curated/laws.json`.
4. Add `scripts/generate-seed.mjs` to rewrite `src/db/seedData.ts`.
5. Wire `laws:fetch` and `laws:generate` in `package.json`.

## Out of scope

- Runtime remote sync inside the mobile app
- Auto-translating English statute into Bengali summaries (manual curation)
- FAQ pipeline (same pattern can be copied later)
- Automatic re-seed of already-populated SQLite DBs

## Design rules

- **Ship curated content**, not raw statute dumps — Adhikar is citizen-facing rights guidance.
- **Curated JSON is the content source of truth**; seed TypeScript is a build artifact.
- **Fetch is best-effort**; if bdlaws is down or HTML changes, curation still works from existing raw/curated files.
- Keep fetch script dependency-light (Node `fetch` + simple HTML text extraction).
