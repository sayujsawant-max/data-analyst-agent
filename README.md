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

**Phase 3 — Analyst Workspace UI: ✅ complete**
- Chat-style analyst panel in the workspace: scrollable message history, user/assistant bubbles, smooth Framer Motion enter animations, auto-scroll to the latest message.
- `QuestionInput` textarea — auto-resizes up to 4 lines, Enter to submit, Shift+Enter for newline, 500-char counter, disabled when no dataset is loaded.
- `ExamplePrompts` chip row — uses heuristics over the uploaded column names (revenue/sales, date, region/product/category…) to generate dataset-aware suggestions; clicking a chip submits the question.
- `ProgressSteps` pipeline view — Understanding question → Writing Python → Waiting for sandbox → Executing → Rendering, with checkmarks for completed steps and a pulsing active step.
- `AgentMessage` rich card — header with "Mock preview" badge, key insight block, written explanation, collapsible analysis plan (chart type / aggregation / x · y badges), collapsible generated-Python code panel (line numbers + copy button), and a Plotly chart placeholder card with a faux-chart visual.
- `RegenerateBar` — Regenerate (re-runs the mock pipeline), Edit question (re-populates the input), Copy answer.
- `useChat` hook — manages messages, drafts, currentQuestion, isSubmitting, activeStatus; persists history to `localStorage` per browser; SSR-safe (reads only after mount).
- `generateMockAnalysis(question, datasetProfile)` in `src/lib/mockAnalysis.ts` — classifies intent (trend / ranking / breakdown / correlation / missing / summary), picks plausible metric/category/date columns, and produces a plan, mock Python code using `df`, key insight, and explanation. (Phase 3 was mock-only; Phase 4 replaces this with a real Claude call.)
- Strong empty states: no dataset → "Upload a CSV to start asking questions"; dataset, no question → "Ask your first question about this dataset"; mid-submission → animated progress pipeline; complete → answer card.
- Mobile-friendly responsive layout; consistent dark theme; no raw HTML controls; clear hierarchy.

**Phase 4 — Claude Agent API: ✅ complete**
- `POST /api/agent` runs a four-node agent against Claude (default: `claude-sonnet-4-6`): `intentClassifier → planner → codeWriter → responseFormatter`. Source lives under `src/agent/`. Skipped LangGraph in favor of a clean node abstraction (per spec fallback) — the orchestrator (`runAgent.ts`) is ~50 lines and easy to extend.
- **Zod-validated request envelope** (`src/lib/validators.ts`): question trimmed + HTML-stripped + ≤ 500 chars, ≤ 30 columns, ≤ 5 sample rows, ≤ 5 history messages, sample values truncated to 80 chars. Validation runs before the request ever reaches Claude.
- **Server-only Claude client** (`src/lib/anthropic.ts`) — `import "server-only"` guard, `ANTHROPIC_API_KEY` read from `process.env` and never shipped to the browser. Throws `MissingApiKeyError` if absent; the API route maps that to a 503 with `code: "missing_api_key"` so the client can fall back to the Phase 3 mock pipeline in development.
- **Strict system prompt** — only `pandas`, `numpy`, `plotly.express`, `plotly.graph_objects`, `json`, `math`, `statistics`, `datetime`, `re` are allowed; `os`/`sys`/`subprocess`/`socket`/`requests`/`urllib`/`pathlib`/`shutil`/`pickle`/`importlib`/`eval`/`exec`/`open`/`compile`/`input`/`globals`/`locals` are explicitly forbidden. The codeWriter post-validates the generated code with a regex blocklist and rejects on match (`UnsafeCodeError` → 422 to the client).
- **Prompt caching** — system prompt is sent with `cache_control: ephemeral`, so repeated calls within 5 min reuse the cache.
- **Generated code shape is enforced**: must assign a `result = { answer, chart, table, summary_stats }` dict; chart is `fig.to_dict()` or `None`; tables capped at 10 rows. The codeWriter rejects responses that don't assign a `result` variable.
- **Output is plan + code only — nothing executes server-side.** The `responseFormatter` writes future/conditional explanations ("This will group by region…") rather than claiming numeric outcomes.
- `GET /api/health` returns `{ status, timestamp, version, agent: { configured } }` so deployment health checks can detect missing env vars.
- **Frontend integration** — `useChat` now POSTs to `/api/agent` with a sanitized `AgentRequest` built from the local `DatasetProfile` (`src/lib/agentClient.ts`). Progress is locally simulated (planning → coding → waiting_for_execution) while the request is in flight, then committed to `complete` or `error`. Aborts any in-flight request when a new one is submitted. The Phase 3 mock generator is preserved and only used when the server reports `missing_api_key`.
- **Friendly error states** — `auth_error`, `rate_limited`, `upstream_error`, `unsafe_code`, `code_writer_failed`, `planner_failed`, `invalid_json`, `invalid_request`, `bad_response`, `internal_error`, each mapped to a user-facing message and a `retryable` flag. Raw exception messages never reach the client.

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

Added in Phase 4: `@anthropic-ai/sdk`, `zod`, `server-only`. Planned in later phases: `pyodide`, `react-plotly.js`, `@upstash/ratelimit`.

---

## Local setup

Prerequisites: **Node.js 20.9+** and npm.

```bash
git clone <repo-url>
cd datapilot-ai
npm install
cp .env.example .env.local
# edit .env.local and set ANTHROPIC_API_KEY=sk-ant-...
npm run dev
```

Open <http://localhost:3000>. The workspace lives at <http://localhost:3000/app>.

### Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | yes (for real Claude calls) | Server-only — never prefix with `NEXT_PUBLIC_`. If missing, the workspace runs in mock mode and shows a "Mock preview" badge. |
| `ANTHROPIC_MODEL` | no | Override the agent model. Defaults to `claude-sonnet-4-6`. |
| `NEXT_PUBLIC_APP_URL` | no | Used for client-side links and badges. |

Get a Claude API key from <https://console.anthropic.com/>. After setting `.env.local`, restart `npm run dev`.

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
  app/
    api/agent/route.ts  POST — Claude agent endpoint (Phase 4)
    api/health/route.ts GET  — health + agent configured flag
  components/
    landing/            Hero, FeatureGrid, TechStackSection
    layout/             TopBar, Sidebar, AppShell
    ui/                 Button, Badge, Card, EmptyState, ErrorState
    upload/             DropZone, DataPreview, ColumnCard, StatsSummary
    chat/               QuestionInput, ExamplePrompts, ChatContainer,
                        MessageBubble, ProgressSteps, AgentMessage
    results/            CodePanel, AnalysisPlanPanel, ChartPlaceholder,
                        RegenerateBar
  hooks/
    useDataset.ts       File parsing + profile state
    useChat.ts          Messages, drafts, API calls + localStorage persistence
  agent/                Server-only Claude agent (Phase 4)
    runAgent.ts         Orchestrator: intent → plan → code+formatter
    jsonParse.ts        Tolerant JSON / code-fence extractors
    prompts/            system, intentClassifier, planner, codeWriter, formatter
    nodes/              Per-node Claude calls + Zod-validated outputs
  lib/
    csv/                profiler.ts, sampleData.ts
    mockAnalysis.ts     Mock fallback (used only when ANTHROPIC_API_KEY missing)
    anthropic.ts        Server-only SDK client + AGENT_MODEL
    validators.ts       Zod schemas + sanitizers for /api/agent
    agentClient.ts      Browser-side AgentRequest builder + fetch wrapper
    utils.ts            cn(), formatBytes(), formatNumber(), formatPercent()
  types/
    dataset.ts          DatasetSchema, ColumnMeta, DatasetProfile, DatasetRow
    messages.ts         ChatMessage, MessageRole
    analysis.ts         AnalysisStatus, AnalysisPlan, AnalysisDraft, ChartType
    agent.ts            AgentRequest, AgentResponse, AgentErrorResponse, …
```

---

## Planned phases

| Phase | Scope |
| --- | --- |
| 5 | Pyodide WebWorker sandbox — Claude-generated code actually executes in the browser, behind the existing `CodePanel` / `ChartPlaceholder` |
| 6 | Plotly chart rendering, security hardening (rate limits, prompt injection guards, CSP), polish, landing page demo |
| 7 | Production launch on Vercel, screenshots/screen-recording, README + demo datasets |

---

## Deployment

Target: **Vercel** (Hobby/Pro). No databases or background workers are needed for the MVP. Pyodide runtime is loaded from the official CDN at first use.

Set `ANTHROPIC_API_KEY` in Vercel Project Settings starting from Phase 4.
