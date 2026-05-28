# DataPilot AI

> An AI data analyst that turns CSVs into instant, explainable insights — no SQL, no Python, no BI tool. Just drop a file, ask a question, and get a chart with a plain-English explanation.

This repository is being built **phase by phase** as a flagship portfolio project. Each phase delivers a complete, working slice of the product.

---

## Current status

**Phase 1 — Foundation: ✅ complete**
- Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- Premium dark theme, Plus Jakarta Sans / DM Sans / JetBrains Mono
- Reusable UI primitives (Button, Badge, Card, EmptyState, ErrorState)
- Layout shell (TopBar, Sidebar, AppShell) with Framer Motion polish
- Landing page (`/`) with hero, feature grid, tech stack, CTA, footer

**Phase 2 — CSV Upload & Dataset Preview: ✅ complete**
- Drag-and-drop CSV upload via `react-dropzone` (50 MB cap, `.csv` only), with file-picker fallback and animated drag/parse/error/uploaded states.
- In-browser parsing with PapaParse — your data never leaves the tab. The full CSV text is kept on the `DatasetProfile` so the Phase 5 Pyodide worker can load it without re-uploading.
- `parseCsvFile()`, `inferColumnType()`, `profileColumns()`, `normalizeCsvValue()`, `formatFileSize()` exposed from `src/lib/csv/profiler.ts` for reuse.
- Automatic column type inference: `number` / `string` / `date` / `boolean` / `unknown` (90% threshold per column).
- Per-column profile: null count, null %, unique count, 5 sample values, optional numeric stats (min/max/mean/median/stdDev).
- Sticky-header dataset preview table (first 100 rows, horizontal scroll, row index column, muted `null` cells).
- Six dataset-level summary cards: Rows, Columns, File size, Missing values total, Numeric columns, Date columns.
- Sidebar refreshes with the loaded dataset's file, counts, size, and a typed column list.
- "Load sample dataset" button drops a small demo sales CSV (date, region, product, revenue, units_sold, customer_segment) into the workspace for quick demos.
- Friendly errors for wrong file type, too-large, empty, no-header, no-data-row, and generic parse failures.

---

## Tech stack

| Area | Tool |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 (`@theme inline`) |
| Animation | Framer Motion |
| CSV parsing | PapaParse |
| File upload | react-dropzone |
| Icons | lucide-react |
| Utilities | clsx, tailwind-merge |

Planned in later phases: `@anthropic-ai/sdk`, `@langchain/langgraph`, `pyodide`, `react-plotly.js`, `@upstash/ratelimit`, `zod`.

---

## Local setup

Prerequisites: **Node.js 20.9+** and npm.

```bash
git clone <repo-url>
cd datapilot-ai
npm install
cp .env.example .env.local   # not strictly needed until Phase 4
npm run dev
```

Open <http://localhost:3000>. The workspace lives at <http://localhost:3000/app>.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local dev server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint (flat config, Next.js rules) |

---

## Project layout

```
src/
  app/
    layout.tsx          Root layout + fonts
    page.tsx            Landing page (/)
    app/page.tsx        Workspace (/app)
    globals.css         Theme tokens + base styles
  components/
    landing/            Hero, FeatureGrid, TechStackSection
    layout/             TopBar, Sidebar, AppShell
    ui/                 Button, Badge, Card, EmptyState, ErrorState
    upload/             DropZone, DataPreview, ColumnCard, StatsSummary
  hooks/
    useDataset.ts       File parsing + profile state
  lib/
    csv/                profiler.ts, sampleData.ts
    utils.ts            cn(), formatBytes(), formatNumber(), formatPercent()
  types/
    dataset.ts          DatasetSchema, ColumnMeta, DatasetProfile, DatasetRow
```

---

## Planned phases

| Phase | Scope |
| --- | --- |
| 3 | LangGraph agent skeleton (intent classifier, schema reader, planner, code writer) + Claude API |
| 4 | Streaming responses (SSE) + chat UI with progress steps + error retry |
| 5 | Pyodide WebWorker sandbox — real Python execution + Plotly chart rendering |
| 6 | Security hardening (rate limits, prompt injection guards, CSP), polish, landing page demo |
| 7 | Production launch on Vercel, screenshots/screen-recording, README + demo datasets |

---

## Deployment

Target: **Vercel** (Hobby/Pro). No databases or background workers are needed for the MVP. Pyodide runtime is loaded from the official CDN at first use.

Set `ANTHROPIC_API_KEY` in Vercel Project Settings starting from Phase 4.
