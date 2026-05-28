# DataPilot AI — Interview / Portfolio Explainer

A drop-in script for explaining this project in interviews and demo loops.

---

## 30-second pitch

> "DataPilot is an AI data analyst that lives in the browser. You drop in a CSV, ask a question in plain English, and Claude plans the analysis and writes pandas + Plotly code. The code runs in a Pyodide Web Worker — Python in the browser — against your real data, and the result is rendered as a Plotly chart, a short answer, and the actual code. The CSV never leaves your tab and the Anthropic API only ever sees the schema."

---

## 2-minute walkthrough

> "There are three pieces. First, the **profiler**: when you upload a CSV, PapaParse parses it in the browser, I infer column types, count nulls, and surface 5 sample values per column. That profile is the only thing the rest of the system sees.
>
> Second, the **agent**. The frontend posts a sanitised request to `/api/agent` — schema and at most 5 sample rows, never the full CSV. The route handler is server-only and holds the Anthropic API key. The agent itself is a four-node pipeline against Claude Sonnet 4.6: classify intent, build a plan, write Python in parallel with writing the explanation. The system prompt is ephemeral-cached so repeated calls don't re-bill the cache window. The generated code has a strict contract: it must assign `result = { answer, chart, table, summary_stats }`.
>
> Third, the **sandbox**. There's a classic Web Worker that uses `importScripts` to pull Pyodide from jsDelivr, loads pandas/numpy/plotly once, and then accepts code-execution requests. Before code reaches the worker, a TypeScript scanner blocks dangerous imports and reflection — `os`, `subprocess`, `eval`, `__import__`, the works. Inside the worker, every run builds a fresh DataFrame from the cached CSV text and execs the user code in an isolated globals dict where `open`, `eval`, and friends are replaced with raising stubs. If the run takes more than 15 seconds, the worker is hard-killed and recreated, with the CSV reloaded for the next run.
>
> The result comes back as JSON, the chart goes through a normalizer + a dark theme, and `react-plotly.js` renders it. The user sees the answer, the chart, the summary stats, a small result table, the generated Python — every artifact is visible, nothing is a black box."

---

## Architecture, in plain English

- **Browser** does parsing, profiling, sandbox execution, and rendering.
- **Server** does exactly one thing: it holds the Claude API key and proxies the agent calls.
- **Anthropic API** sees the schema (≤ 30 columns, ≤ 5 sanitized sample rows) and the user's question. It does not see the CSV.

Three trust boundaries:

1. **User → Server**: schema + question, Zod-validated, HTML-stripped, length-capped.
2. **Server → Claude**: same schema, plus a strict system prompt and an enforced output shape.
3. **Generated code → Sandbox**: blocked by a TypeScript scanner first, then run inside a Pyodide Worker with shadowed builtins and a 15-second timeout.

If you take any one of those layers off, the user is still safe.

---

## Why this project is technically interesting

- **Server-free Python.** Most "ask a question of your CSV" tools either execute Python on the server (which is a security and cost problem) or skip code entirely (which is a black box). DataPilot runs real Python in the browser via Pyodide, so the server stays a thin proxy and the user can audit the code.
- **A non-trivial Web Worker.** Loading Pyodide from a CDN inside a classic worker, shadowing Python builtins for defence-in-depth, hard-killing and recreating the worker on timeout while preserving the CSV — that's a real production sandbox, not just a `try/except`.
- **A multi-step Claude agent without LangGraph.** Four nodes with their own prompts, Zod-validated outputs, ephemeral prompt caching on the system prompt, code-shape contracts enforced by a regex post-validator. Clean enough to extend, simple enough to debug.
- **Honest UX around AI failure.** The user sees Executed / Blocked / Timed out / Failed at runtime, with the technical detail collapsible. No "AI says yes" hallucination — if the chart can't render, the UI tells you so and shows the raw JSON.
- **Real Plotly in Next.js + Turbopack.** Turbopack can't bundle the source `plotly.js` package because of `buffer/` and `glslify`. I switched to the prebuilt `plotly.js-dist-min` via `react-plotly.js/factory` + `next/dynamic({ ssr: false })`. Practical Turbopack/Next 16 reality you only learn by hitting the wall.

---

## What was hard

- **Worker bundling under Turbopack.** Classic worker vs module worker, `importScripts` vs ES imports, getting Pyodide's `indexURL` to match the CDN layout — these don't fail loudly, they fail with cryptic "module not found" or runtime errors. The fix was a classic worker that pulls the runtime from the CDN at boot.
- **Plotly + Turbopack.** Same story — the source `plotly.js` package's CJS bits don't bundle cleanly. Fixed via the factory pattern with the dist-min bundle.
- **Python ↔ JSON boundary.** `np.float64`, `np.int64`, NaN, Inf, pandas DataFrames, Plotly figures — none of those are JSON-serialisable. Wrote a `_safe_jsonable` function in Python that recursively converts everything to plain Python before `json.dumps`.
- **Defence-in-depth without breaking the user code.** The TS scanner had to block dangerous patterns without blocking legitimate pandas idioms. Shadowing builtins in Python had to allow `__import__` (for `import pandas as pd`) while blocking `open`/`eval`/`exec`.
- **Honest UI for execution failure.** Easy to render the happy path. The interesting design problem was: what does the card look like when the chart JSON is malformed? When the user's code threw? When the sandbox timed out? Each of those is a distinct, friendly state in `AgentMessage`.

---

## Security model, condensed

| Threat | Mitigation |
| --- | --- |
| API key leaks to browser | `src/lib/anthropic.ts` is `import "server-only"`; key is `process.env`-only. |
| Raw CSV leaks to LLM | Browser only sends schema + ≤ 5 sample rows; full CSV stays in memory. |
| Prompt injection in CSV | Sample values are length-capped (80 chars), HTML-stripped via Zod sanitizers. |
| LLM generates malicious Python | TS scanner blocks dangerous imports/calls; Python wrapper shadows builtins. |
| Runaway Python hangs the tab | 15s timeout; worker terminated + recreated; CSV reloaded. |
| Clickjacking / framing | `X-Frame-Options: DENY` + CSP `frame-ancestors 'none'`. |
| Foreign script injection | Strict CSP allowing only self + `cdn.jsdelivr.net` for Pyodide. |
| XSS via inline styles/scripts | `unsafe-inline` for styles (Tailwind 4); `unsafe-inline` + `unsafe-eval` + `wasm-unsafe-eval` for scripts (Pyodide WASM needs it). Tradeoff documented in `vercel.json`. |
| Unbounded API spend | Future: Upstash sliding-window rate limit on `/api/agent` (env vars reserved). |

---

## Future improvements (what I'd ship next)

1. **Rate limiting** on `/api/agent` — Upstash sliding window, per-IP + per-API-key, returning a friendly 429.
2. **Streaming responses** — show the plan as it's generated, then the code, then the explanation. Right now the user waits for the full 4-node pipeline.
3. **Prompt-injection guards** on the user's question — explicit "ignore previous instructions" detection, fence markers in the system prompt.
4. **Multi-turn refinement** — "now break that down by region" should reuse the previous DataFrame state, not re-run from scratch.
5. **Permalink + opt-in share** — analyses are local-only today; permalinks would require uploading the CSV, so the share button should be a deliberate opt-in with a privacy disclosure.
6. **A bigger demo gallery** — stock prices, NPS survey, customer churn. One sample CSV is enough to demo, three would be enough to sell.
