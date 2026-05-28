# DataPilot AI

> An AI data analyst that turns a CSV into instant, explainable insights — no SQL, no Python, no BI tool. Upload a file, ask a question in plain English, get a real Plotly chart, a written explanation, and the Python code that produced it.

**Live demo:** _add your Vercel URL here once deployed_

> _Screenshots / GIF: add `docs/screenshots/` once captured (see `docs/QA_CHECKLIST.md` for what to record)._

---

## Core features

- **Drag-and-drop CSV upload**, profiled instantly in the browser — every column gets a type, null count, unique count, and 5 sample values.
- **AI analyst agent** powered by Claude — given just the schema (never the raw data), it plans the analysis, picks a chart type, writes safe Python, and writes a business-friendly explanation.
- **Real Python execution in your browser** via Pyodide running inside a Web Worker. pandas + numpy + plotly are loaded; the Claude-generated code runs against your real DataFrame.
- **Real Plotly charts**, themed for a premium dark UI, with Copy JSON and Download PNG.
- **Transparent**: the generated code, the analysis plan, the execution time, stdout/stderr, and the chart JSON are all shown to the user. No black box.
- **Honest error states**: blocked code, sandbox timeout, render failures, missing API key — each gets a clear user-facing message with the technical detail collapsed underneath.
- **Local-first by design**: the original CSV text stays in browser memory; the Anthropic API only ever sees the schema + at most 5 sanitized sample rows.
- **Defence-in-depth against prompt injection**: pre-Claude regex scanner rejects "ignore previous instructions"-style payloads, every node wraps the user question in `<user_question>` fence tags, and the system prompt explicitly marks tagged content as untrusted.
- **Optional rate limiting** on `/api/agent` via Upstash Redis (sliding window: 20 req/min + 200 req/day per IP), with `Retry-After` and `X-RateLimit-*` headers.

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
| AI | `@anthropic-ai/sdk` + Claude Sonnet 4.6 |
| Validation | Zod |
| Browser Python | Pyodide 0.29.4 (loaded from jsDelivr CDN inside a Web Worker) |
| Charts | `plotly.js-dist-min` + `react-plotly.js` (factory pattern, SSR-disabled dynamic import) |
| Icons | lucide-react |
| Utilities | clsx, tailwind-merge |

---

## Architecture overview

```
                ┌────────────────────────────────────────────────────┐
                │                     Browser                        │
   ┌──────┐     │   ┌─────────────┐   ┌──────────────────────────┐   │
   │ User │ ───►│──►│ /app (UI)   │   │ Pyodide Web Worker       │   │
   └──────┘     │   │             │──►│  pandas / numpy / plotly │   │
                │   │  - upload   │   │  exec(user_code, globals)│   │
                │   │  - profile  │◄──│  → { answer, chart,      │   │
                │   │  - render   │   │      table, stats, ...}  │   │
                │   └──────┬──────┘   └──────────────────────────┘   │
                │          │                                          │
                │   POST   │ schema + question (no raw CSV)          │
                │          ▼                                          │
                │   ┌─────────────────────────────────────────────┐   │
                │   │  /api/agent  (Next.js Route Handler)        │   │
                │   │   server-only, ANTHROPIC_API_KEY            │   │
                │   └──────┬──────────────────────────────────────┘   │
                └──────────│──────────────────────────────────────────┘
                           │
                           ▼
                  ┌────────────────────┐
                  │  Anthropic Claude  │
                  │   4-node agent:    │
                  │  intent → plan →   │
                  │  code + format     │
                  └────────────────────┘
```

### AI agent workflow

`POST /api/agent` runs a four-node agent against Claude (default `claude-sonnet-4-6`):

1. **`intentClassifier`** — is this an analysis question, a clarification, or out-of-scope?
2. **`planner`** — picks chart type, x/y/color columns, aggregation, and writes step-by-step reasoning.
3. **`codeWriter`** — converts the plan into safe Python (pandas + plotly), enforcing a strict `result = { answer, chart, table, summary_stats }` contract.
4. **`responseFormatter`** — writes a 2–3 sentence business-friendly explanation and a one-line key insight.

The system prompt is sent with `cache_control: ephemeral`, so repeated calls within 5 minutes reuse the cache.

### Security model

- **`ANTHROPIC_API_KEY` is server-only.** `src/lib/anthropic.ts` is `import "server-only"` and the key is read from `process.env` — it is never shipped to the browser, never logged, never returned in an API response.
- **No raw CSV ever leaves the browser.** Only the schema (≤ 30 columns, ≤ 5 sanitized sample rows, every value truncated to 80 chars) is sent to Claude.
- **Two layers of code safety** on top of the natural browser-sandbox boundary:
  - **Pre-execution TypeScript scanner** (`src/sandbox/safety.ts`) blocks `os`/`sys`/`subprocess`/`socket`/`requests`/`urllib`/`pathlib`/`shutil`/`pickle`/`importlib`/`builtins`/`ctypes`/`multiprocessing`/`threading`/`asyncio` imports, `eval`/`exec`/`compile`/`open`/`input`/`__import__` calls, dunder reflection (`__class__`/`__bases__`/`__subclasses__`/`__globals__`/`__builtins__`), and `getattr` reflection patterns. Code never reaches the worker if it fails these checks.
  - **In-Python shadow** runs each execution in a fresh `_user_globals` dict containing only `{ df, pd, np, px, go, json, io }`, with `open`/`eval`/`exec`/`compile`/`input`/`breakpoint`/`quit`/`exit` replaced by raising stubs.
- **15-second sandbox timeout** with hard-kill + auto-recreate. If user code hangs, the worker is terminated and a fresh one is spun up; the cached CSV is reloaded so the next question still works.
- **Server-side validation** (`src/lib/validators.ts`) — Zod schemas cap question length (500 chars), column count (30), sample rows (5), history messages (5). Inputs are HTML-stripped before reaching Claude.
- **Generated code is visible to the user** in the Code panel. Every execution shows `Executed successfully` / `Blocked by safety check` / `Timed out` / `Failed at runtime` so users always know what ran.
- **Production CSP** in `vercel.json` — `default-src 'self'`, `worker-src 'self' blob:`, `connect-src 'self' https://cdn.jsdelivr.net`, `frame-ancestors 'none'`, `X-Frame-Options DENY`, `X-Content-Type-Options nosniff`, strict `Referrer-Policy`, locked-down `Permissions-Policy`.

### Pyodide sandbox explanation

The worker (`src/sandbox/pyodide.worker.ts`) is a **classic Web Worker** that uses `importScripts()` to load `pyodide.js` from `cdn.jsdelivr.net/pyodide/v0.29.4/full/`. On boot it calls `loadPackage(["pandas", "numpy", "plotly"])` and waits. When the user uploads a CSV, the workspace posts the CSV text into the worker (`LOAD_DATASET`). When the user asks a question:

1. Claude returns Python code.
2. The TypeScript safety scanner blocks dangerous patterns.
3. The worker rebuilds a fresh `df = pd.read_csv(io.StringIO(csv_text))` for every run so user code cannot mutate state between calls.
4. `exec(user_code, _user_globals)` runs the code inside the isolated dict, with stdout/stderr captured via `contextlib.redirect_stdout/redirect_stderr`.
5. The Python wrapper serialises `result` to JSON (handling `np.float64`, `np.int64`, NaN/Inf, pandas DataFrames, Plotly figures) and the worker posts a `SandboxExecutionResult` back to the main thread.
6. The result is attached to the chat draft and rendered: `ExplanationBlock` → `ChartCard` (real Plotly) → `SummaryStats` → `ResultTable` → `AnalysisPlanPanel` → `CodePanel` → `ExecutionDetails`.

### Data privacy

- Your CSV is parsed in your browser by PapaParse.
- The CSV text stays in browser memory and is posted into a Pyodide Web Worker. Python execution happens **on your machine**, not on the server.
- The Next.js server only ever receives the request to `/api/agent`, which carries the schema + at most 5 sample rows — never the full CSV.
- The Anthropic API receives only what `/api/agent` forwards. The Claude system prompt does not log raw data.
- No analytics, no telemetry, no third-party scripts beyond `cdn.jsdelivr.net` (Pyodide runtime).

---

## Local setup

**Prerequisites:** Node.js 20.9+ and npm.

```bash
git clone <your-repo-url>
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
| `ANTHROPIC_API_KEY` | yes (for real Claude calls) | Server-only — never prefix with `NEXT_PUBLIC_`. If missing, the workspace shows a "Mock preview" badge and falls back to a local mock pipeline so you can still demo the UI. |
| `ANTHROPIC_MODEL` | no | Override the agent model. Defaults to `claude-sonnet-4-6`. |
| `NEXT_PUBLIC_APP_URL` | no | Used for OG/canonical URLs. Defaults to `http://localhost:3000`. |
| `NEXT_PUBLIC_GITHUB_URL` | no | Public repo URL for the GitHub icons in the top bar and footer. Leave blank to hide them. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | no | Enables per-IP sliding-window rate limiting on `/api/agent` (20 req/min + 200 req/day). Set both or neither — leaving them blank disables the limiter. |

Get a Claude API key from <https://console.anthropic.com/>. After setting `.env.local`, restart `npm run dev`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local dev server |
| `npm run build` | Production build via Turbopack |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint (flat config, Next.js rules) |
| `npm run type-check` | `tsc --noEmit` — strict TypeScript pass without emitting |

---

## How to deploy on Vercel

Full walkthrough lives in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). In short:

1. Push the repo to GitHub.
2. Import the project at <https://vercel.com/new>.
3. Add `ANTHROPIC_API_KEY` in **Project → Settings → Environment Variables** (all environments).
4. Click **Deploy**.
5. Visit `/api/health` to confirm `agent.configured: true`, then `/app` to try the sample dataset.

`vercel.json` ships with sensible defaults: `/api/agent` `maxDuration: 60`, strict CSP that allows `cdn.jsdelivr.net` for Pyodide, `worker-src blob:` for the sandbox, `X-Frame-Options DENY`, locked-down `Permissions-Policy`.

---

## Demo CSV and questions

The workspace includes a built-in sample dataset — click **Load sample dataset** in the upload section. The CSV has columns: `date`, `region`, `product`, `revenue`, `units_sold`, `customer_segment`.

Try any of these prompts (they're suggested as chips after the dataset loads):

- _Which region has the highest revenue?_ → bar chart by region + answer + table
- _Show revenue by product_ → bar chart + table
- _Show monthly revenue trend_ → line chart with date axis
- _Find the top 5 rows by revenue_ → answer + result table
- _Are there missing values?_ → answer + missing-by-column breakdown
- _Summarize this dataset_ → answer + summary stats grid

> **First-load note:** the first Pyodide load downloads ~10 MB (runtime + pandas + numpy + plotly) from jsDelivr. This takes a few seconds the first time per browser session and is then cached.

---

## Project layout

```
src/
  app/
    layout.tsx          Root layout + fonts + metadata
    page.tsx            Landing page (/)
    app/page.tsx        Workspace (/app)
    globals.css         Theme tokens + base styles
    api/agent/route.ts  POST — Claude agent endpoint
    api/health/route.ts GET  — health + agent configured flag
  agent/                Server-only Claude agent
    runAgent.ts         Orchestrator: intent → plan → code+formatter
    jsonParse.ts        Tolerant JSON / code-fence extractors
    prompts/            system, intentClassifier, planner, codeWriter, formatter
    nodes/              Per-node Claude calls + Zod-validated outputs
  sandbox/              Pyodide browser sandbox
    types.ts            Worker request/response + SandboxExecutionResult
    safety.ts           Pre-execution TS scanner (blocked imports/calls/dunders)
    pyodide.worker.ts   Classic Web Worker — loads Pyodide from jsDelivr
    PyodideWorkerClient.ts  Main-thread client (init / load / execute / timeout)
  components/
    landing/            Hero, FeatureGrid, TechStackSection, CTASection
    layout/             TopBar, Sidebar, AppShell
    ui/                 Button, Badge, Card, EmptyState, ErrorState, Icons
    upload/             DropZone, DataPreview, ColumnCard, StatsSummary
    chat/               QuestionInput, ExamplePrompts, ChatContainer,
                        MessageBubble, ProgressSteps, AgentMessage
    results/            ChartRenderer, ChartCard, ResultTable, SummaryStats,
                        ExplanationBlock, ExecutionDetails, CodePanel,
                        AnalysisPlanPanel, SandboxStatus, RegenerateBar
  hooks/
    useDataset.ts       File parsing + profile state
    useChat.ts          Messages, drafts, API calls + sandbox execution glue
    usePyodide.ts       Worker lifecycle + status
  lib/
    csv/                profiler.ts, sampleData.ts
    plotly/             theme.ts (dark theme), normalizeChart.ts (shape coercion)
    mockAnalysis.ts     Local fallback (used only when ANTHROPIC_API_KEY missing)
    anthropic.ts        Server-only SDK client + AGENT_MODEL
    validators.ts       Zod schemas + sanitizers for /api/agent
    agentClient.ts      Browser-side AgentRequest builder + fetch wrapper
    utils.ts            cn(), formatBytes(), formatNumber(), formatPercent()
  types/
    dataset.ts          DatasetSchema, ColumnMeta, DatasetProfile, DatasetRow
    messages.ts         ChatMessage, MessageRole
    analysis.ts         AnalysisStatus, AnalysisPlan, AnalysisDraft, ChartType
    agent.ts            AgentRequest, AgentResponse, AgentErrorResponse, …
docs/
  DEPLOYMENT.md         Vercel deploy walkthrough + troubleshooting
  INTERVIEW_EXPLANATION.md  30s / 2-min explainers for interviews
  QA_CHECKLIST.md       Pre-launch QA flow
```

---

## Known limitations

- **First Pyodide load is slow.** ~10 MB downloaded once per browser session; cached after that. There is no progress bar yet; the sandbox status card shows "Initializing…" / "Loading dataset…" instead.
- **No persistent sessions.** Chat history is kept in `localStorage` per browser; clearing site data wipes it. There is no account system on purpose.
- **Rate limiting is opt-in.** `/api/agent` enforces a per-IP sliding-window limit (20 req/min + 200 req/day) **only when** `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set. Without those env vars the gate is skipped — fine for local dev, configure for production.
- **Charts are limited to what `plotly.js-dist-min` ships.** That covers bar / line / scatter / pie / histogram / box / heatmap. Mapbox and 3D traces would require a bigger Plotly bundle.
- **50 MB CSV cap** in the uploader. Larger files start to lag the main thread during profiling.
- **No OG/Twitter share image yet.** TODO: add `public/og-image.png`.
- **No Pyodide-load progress bar.** TODO: surface fetch progress for the runtime + packages.

---

## Future improvements

- Per-IP rate limiting on `/api/agent` (Upstash Redis + sliding window).
- Prompt-injection guards on the question (zod-rejected control phrases, instruction-fence markers in the system prompt).
- Streaming Claude responses so the user sees the plan render before code arrives.
- Multi-turn refinement of an existing analysis ("now break that down by region").
- Save / share an analysis as a permalink (with the CSV opt-in only).
- Bigger demo gallery: stock prices, NPS survey, customer churn, web analytics.
- Light-mode theme switch.

---

## Interview / portfolio explanation

A 30-second elevator pitch, a 2-minute walkthrough, the architecture in plain English, what's hard about the project, and what's next — all live in [`docs/INTERVIEW_EXPLANATION.md`](docs/INTERVIEW_EXPLANATION.md).
