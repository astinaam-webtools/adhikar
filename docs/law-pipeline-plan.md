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

Wired fetch sources:

- Code of Criminal Procedure, 1898 — ss. 50, 54, 61, 76, 167
- Constitution — Arts. 31, 32, 33, 35

Curated-only (no bdlaws URL yet): cyber, labour, PRB, BLAST, Nari o Shishu, DV Act, RTI, etc. Edit those directly in `data/curated/laws.json`.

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
 LegalCorpusScreen             ← searchLaws / getAllLaws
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
  "raw_content": "...",
  "fetchMethod": "section-url | act-details | local-cache",
  "category": "arrest",
  "error": null
}
```

Fetch fallback order: section URL → live `act-details` → `data/raw/_cache/act-{id}.txt`.
Any failed source sets process exit code `1`.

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

`rights_takeaways` is stored in SQLite as a JSON string column and parsed back to `string[]` on read.

## Files

| Path | Role |
|------|------|
| `scripts/law-sources.json` | Allowlist of act/section URLs + slug + category hint |
| `scripts/fetch-laws.mjs` | Fetch HTML from bdlaws, strip text, write `data/raw/` |
| `scripts/generate-seed.mjs` | Read curated JSON → rewrite `SEED_LAWS` in `seedData.ts` |
| `data/raw/*.json` | Last successful per-section fetch output (committed) |
| `data/raw/_cache/` | Offline act dumps (committed) |
| `data/curated/laws.json` | Human-edited corpus |
| `data/curated/contacts.json` | Default emergency contacts |
| `src/db/seedData.ts` | Generated seed |
| `package.json` | `laws:fetch`, `laws:fetch:cache`, `laws:generate` |
| `src/db/index.ts` | Seeds + reads laws including `rights_takeaways` |

## npm scripts

```bash
npm run laws:fetch         # live bdlaws + act-details + local cache fallback
npm run laws:fetch:cache   # extract only from data/raw/_cache/act-*.txt
npm run laws:generate      # curated JSON → src/db/seedData.ts
```

## Dev workflow

1. Add or adjust entries in `scripts/law-sources.json`.
2. Run `npm run laws:fetch` (or `laws:fetch:cache` if the site is down) — inspect `data/raw/*.json`.
3. Curate: copy/adapt useful text into `data/curated/laws.json` (Bengali citizen-facing summary, keywords, category, takeaways).
4. Run `npm run laws:generate` — refreshes `src/db/seedData.ts`.
5. Restart the app. Note: full re-seed only when the `laws` table is empty; `rights_takeaways` are backfilled for matching rows on init.

## Status

Implemented. Todos below are complete.

1. ~~Add `scripts/law-sources.json`~~
2. ~~Add `scripts/fetch-laws.mjs`~~
3. ~~Migrate `SEED_LAWS` into `data/curated/laws.json`~~
4. ~~Add `scripts/generate-seed.mjs`~~
5. ~~Wire npm scripts~~

## Out of scope

- Runtime remote sync inside the mobile app
- Auto-translating English statute into Bengali summaries (manual curation)
- FAQ pipeline (same pattern can be copied later)
- Full wipe/re-seed of already-populated SQLite DBs

## Design rules

- **Ship curated content**, not raw statute dumps — Adhikar is citizen-facing rights guidance.
- **Curated JSON is the content source of truth**; seed TypeScript is a build artifact.
- **Fetch is best-effort** with local cache; curation still works offline from existing raw/curated files.
- Keep fetch script dependency-light (Node `fetch` + simple HTML text extraction).
