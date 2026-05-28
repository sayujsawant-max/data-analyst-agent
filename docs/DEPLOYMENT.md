# Deploying DataPilot AI on Vercel

DataPilot is a Next.js 16 app with no database, no background workers, and no native binaries on the server. Vercel Hobby is enough for a portfolio launch; Pro is recommended only if you want `/api/agent` to exceed 10 seconds.

---

## One-time setup

### 1. Push the repo to GitHub

```bash
git init
git add .
git commit -m "DataPilot AI initial commit"
gh repo create datapilot-ai --public --source=. --remote=origin --push
```

(or push to GitHub via the web UI — the repo just needs to be reachable by Vercel.)

### 2. Import the project at <https://vercel.com/new>

- Framework preset: **Next.js** (auto-detected).
- Root directory: leave as the repo root.
- Build command: leave default (`next build`).
- Output directory: leave default.

### 3. Add environment variables

In **Project → Settings → Environment Variables**, add at minimum:

| Name | Value | Environments |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | `sk-ant-…` | Production, Preview, Development |

Optional but recommended:

| Name | Value | Why |
| --- | --- | --- |
| `ANTHROPIC_MODEL` | `claude-sonnet-4-6` | Pin the model so a future default change doesn't surprise you. |
| `NEXT_PUBLIC_APP_URL` | `https://your-domain.com` | Used in OG metadata + canonical URLs. |
| `NEXT_PUBLIC_GITHUB_URL` | `https://github.com/you/datapilot-ai` | Shows the GitHub icon in the top bar + footer. |

> **Important:** `ANTHROPIC_API_KEY` must NOT have a `NEXT_PUBLIC_` prefix. If it does, it ships to every browser.

### 4. Deploy

Click **Deploy**. The first build takes ~60 seconds (Next 16 / Turbopack + Plotly bundle + Pyodide runtime types).

### 5. Verify

After the deploy is live:

```bash
curl https://your-domain.com/api/health
```

Expected response:

```json
{ "status": "ok", "timestamp": "…", "version": "0.1.0", "agent": { "configured": true } }
```

If `agent.configured` is `false`, the `ANTHROPIC_API_KEY` env var didn't propagate — re-check Step 3 and redeploy.

Then visit `https://your-domain.com/app`:

1. Click **Load sample dataset**.
2. Watch the `SandboxStatus` card walk through Initializing → Loading dataset → Ready.
3. Ask "Which region has the highest revenue?".
4. You should see a Plotly bar chart, a written answer, the result table, and the generated Python.

---

## `vercel.json` overview

The repo ships a `vercel.json` that sets:

- **`/api/agent` `maxDuration: 60`** — the agent does up to 4 sequential Claude calls; 60s is the safe ceiling and matches Vercel Pro's default. On Hobby, your function will still cap at 10s, but anything under that limit is fine.
- **`Content-Security-Policy`** allowing `cdn.jsdelivr.net` (Pyodide runtime), `worker-src 'self' blob:` (Pyodide Web Worker), `wasm-unsafe-eval` + `unsafe-eval` (Pyodide WASM compile + JS shim), and locking down everything else.
- **`X-Frame-Options: DENY`** — DataPilot should never be iframed (and CSP `frame-ancestors 'none'` reinforces this).
- **`X-Content-Type-Options: nosniff`**, **`Referrer-Policy: strict-origin-when-cross-origin`**, restrictive **`Permissions-Policy`**.

If you fork the CSP, the moving parts you almost certainly need to keep:

- `script-src` must allow `cdn.jsdelivr.net` AND include `'unsafe-eval'` (or at minimum `'wasm-unsafe-eval'`) — Pyodide will not boot without WASM compile permission.
- `connect-src` must allow `cdn.jsdelivr.net` so the worker can fetch wasm + package zips.
- `worker-src` must allow `'self'` and `blob:`.

---

## Troubleshooting

### "Mock preview" banner in production

`ANTHROPIC_API_KEY` is missing or wrongly named. Re-check **Settings → Environment Variables** and trigger a redeploy (env changes don't apply to in-flight deployments).

### `/api/health` returns `agent.configured: false`

Same root cause — the API key didn't reach the server. Confirm the variable is set for the right environment (Production vs Preview vs Development).

### "Pyodide is taking forever to load"

First load downloads ~10 MB from jsDelivr (runtime + pandas + numpy + plotly). It's cached by the browser after that. If it really hangs:

- Open DevTools → Network. Check for blocked requests to `cdn.jsdelivr.net`.
- Look for CSP violations in the Console. If your CSP differs from the shipped `vercel.json`, you've probably stripped `cdn.jsdelivr.net` from `connect-src` or `script-src`.
- Some corporate networks block jsDelivr. Self-hosting Pyodide is possible (copy `node_modules/pyodide/` to `public/pyodide/` and change `PYODIDE_INDEX_URL` in `src/sandbox/pyodide.worker.ts`) but multiplies the static-asset surface area.

### CSP error in the console

Your CSP is too tight. Compare against the shipped `vercel.json`. Common omissions:

- `'wasm-unsafe-eval'` missing → "Refused to compile WebAssembly".
- `cdn.jsdelivr.net` missing from `connect-src` → Pyodide can't fetch its wasm.
- `worker-src` missing → "Refused to create a worker".

### Plotly SSR error: "document is not defined"

This shouldn't happen with the shipped code (Plotly is dynamic-imported with `ssr: false`). If you forked `ChartRenderer.tsx`, make sure you kept:

```ts
const Plot = dynamic<PlotParams>(
  async () => { /* import factory + plotly.js-dist-min */ },
  { ssr: false, loading: () => <ChartLoading /> },
);
```

### Build error: "Can't resolve 'buffer/'" or "glslify"

You're importing `plotly.js` instead of `plotly.js-dist-min`. The source `plotly.js` tree pulls in CJS modules that Turbopack can't resolve. Use `plotly.js-dist-min` via `react-plotly.js/factory`.

### `/api/agent` times out

Vercel Hobby caps Node functions at 10s. If your Claude calls regularly take longer:

- Switch to Vercel Pro (60s default, configurable up to 800s).
- Or shorten the agent: parallelise the codeWriter + responseFormatter calls (already done in `runAgent.ts`).
- Or stream the response instead of returning a single JSON blob (future work).

### Generated charts look light-themed

Claude was asked for `template="plotly_dark"`. If you fork the prompt and revert it, charts will momentarily look light before our client-side `mergeLayout` overrides kick in. Keep the `plotly_dark` line in `src/agent/prompts/codeWriter.ts`.

---

## Custom domain

Add the domain in **Project → Settings → Domains**. Set `NEXT_PUBLIC_APP_URL` to the new domain so OG and canonical URLs match. Redeploy after env changes.
