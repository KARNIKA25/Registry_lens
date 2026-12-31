# Registry Lens

A forgiving, investigator's-desk company search web app built over a fictional index of 600 Indian companies (`companies.csv`). Zero backend and zero external APIs — CSV parsing, normalisation, typo-tolerant matching, ranking, faceting, and suggestions all run in the browser.

## Features

- **Forgiving search** (`src/lib/search.ts`): Searches current name, old name, and company number (CIN) together with ~120 ms debounce.
  - Ignores case, punctuation, brackets, extra spaces, `Pvt`/`Private`, `Ltd`/`Limited`, and `(India)` when matching while displaying names verbatim.
  - Handles missing, extra, wrong, and swapped letters (restricted Damerau-Levenshtein), partial words, reordered words, and merged/split words.
  - Short queries (1–2 characters) use prefix matching only.
  - Company numbers ignore spaces/case, allow partial matches, and suggest near matches for one mistyped/swapped character — explicitly labelled as suggestions, never exact.
  - Ranked strictly: exact number → exact current name → exact old name → prefix/all-words → close spelling (similarity desc, then `Active` first).
  - Match-reason badges and verbatim `<mark>` text highlights.
- **Disambiguation & comparison**: Duplicate-name indicator (`N companies with this name`) with side-by-side diff view, sticky Compare Tray (up to 3 companies), and slide-over detail drawer with one-click copy CIN, decoded CIN segments (state code, year, `PTC`/`PLC`), and related/old-name cross-referenced companies.
- **Filters & tile map**: Multi-select State and Status with live disjunctive counts, clickable 10-state geographic tile map shaded by match count, removable chips, `Clear all`, and empty-query browse mode.
- **No-results experience**: Shows what was searched, then `"Did you mean…?"` closest names/CINs, hidden-by-filters count with one-click `"Remove filters"`, and search tips.
- **Investigator's-desk UX & mobile PWA**: Deep ink dark theme with warm paper cards plus light theme, self-hosted fonts (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`), gliding hero-to-top search bar, ink-stamp status badges, URL-synced filters/queries, `localStorage` recently viewed & pinned tray, keyboard shortcuts (`/`, `↑↓`, `Enter`, `Esc`), reduced-motion support, safe-area insets, and offline-capable web app manifest + service worker.

## Local development

```bash
npm install
npm run dev      # Local dev server (add -- --host to open on phones on the same Wi-Fi)
npm test         # Run Vitest unit tests
npm run build    # Type-check and build production bundle to dist/
```

## Deploy

### Vercel
Includes `vercel.json` configured for Vite static builds and SPA routing. Import `KARNIKA25/Registry_lens` on Vercel or run:

```bash
npx vercel --prod
```

### Render
Includes `render.yaml` (Static Site Blueprint). In Render, choose **New → Blueprint**, connect `KARNIKA25/Registry_lens`, and deploy. Render builds `dist/` via `npm ci && npm run build` and serves it globally over HTTPS.

## Note on data

All 600 companies in `companies.csv` are **fictional sample data** created for this application.
