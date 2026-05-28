# DataPilot AI — Pre-launch QA Checklist

Use this checklist before every public deploy or demo. Cross things off as you go.

## Build health

- [ ] `npm install` runs cleanly (no peer-dep warnings that break installs)
- [ ] `npm run lint` exits 0
- [ ] `npm run type-check` exits 0
- [ ] `npm run build` exits 0 and emits 5 routes (`/`, `/_not-found`, `/api/agent`, `/api/health`, `/app`)
- [ ] No `console.warn` / `console.error` during the dev server boot

## Landing page (`/`)

- [ ] Hero renders without layout shift
- [ ] "Open Analyst Workspace" routes to `/app`
- [ ] Feature grid wraps cleanly on mobile (320 px wide)
- [ ] Tech stack section reads correctly
- [ ] Footer year is current
- [ ] GitHub icons are hidden if `NEXT_PUBLIC_GITHUB_URL` is unset; otherwise they open the right URL

## Workspace (`/app`)

### Empty state

- [ ] Drag-drop CSV affordance is visible
- [ ] "Load sample dataset" button is visible and works
- [ ] "Local-first by design" card is visible
- [ ] Sidebar shows the "no dataset loaded" empty state
- [ ] Question input is disabled with a helpful placeholder

### After CSV upload

- [ ] Six summary cards render correct values (Rows, Columns, File size, Missing values total, Numeric columns, Date columns)
- [ ] Dataset preview shows first 100 rows
- [ ] Column profile cards render per column with the correct inferred type
- [ ] Sidebar updates with the dataset filename, counts, size, and column list
- [ ] `SandboxStatus` card progresses Initializing → Loading dataset → Sandbox ready
- [ ] Example prompts row appears and is clickable

### Asking a question (with `ANTHROPIC_API_KEY` set)

For each prompt below, confirm: progress steps animate; the final answer renders prominently; the chart (if any) renders inside `ChartCard`; the result table (if any) is scrollable; the generated Python is visible in `CodePanel`; execution details show "Executed successfully" with a millisecond timing.

- [ ] _Which region has the highest revenue?_ → bar chart, answer mentions a region, result table shows 5 regions
- [ ] _Show revenue by product_ → bar chart, table
- [ ] _Show monthly revenue trend_ → line chart with date axis (or honest "Chart could not be rendered" amber card if Claude misuses the date column — both acceptable)
- [ ] _Find top 5 rows by revenue_ → answer + 5-row table, chart optional
- [ ] _Are there missing values?_ → answer + table/chart enumerating null counts
- [ ] _Summarize this dataset_ → answer + summary stats grid

### Chart card actions

- [ ] "Copy JSON" copies the Plotly figure dict to clipboard
- [ ] "Download PNG" produces a 1280×720 PNG named `datapilot-chart.png`
- [ ] Plotly modebar appears on hover with minimal buttons
- [ ] Chart is responsive — resizing the browser keeps the chart filling the card

### Result table

- [ ] "Copy JSON" copies an array of row objects
- [ ] "Copy CSV" copies a header + rows CSV; values with commas/newlines are quoted
- [ ] Sticky header stays visible when the table scrolls
- [ ] Null cells render as `—` in italic muted text

### Code panel

- [ ] Code panel pill shows "Executed successfully" + ms after a successful run
- [ ] Pill shows "Failed at runtime" with details if the run errored
- [ ] Pill shows "Blocked by safety check" if the TS scanner blocked the code
- [ ] Pill shows "Timed out" after a 15-second runaway
- [ ] "Copy" copies the raw Python without line numbers

### Execution details

- [ ] Collapsed by default
- [ ] Expands to show stdout / stderr / error when present
- [ ] Sandbox + execution-time pills always visible in the header

### Regenerate / Edit

- [ ] "Regenerate" re-runs the question against the same dataset
- [ ] "Edit question" populates the textarea with the previous question
- [ ] "Copy answer" copies the latest answer to clipboard

## Sanity error paths

- [ ] Drop a `.xlsx` file → friendly "Only .csv files are supported right now" error
- [ ] Drop an empty CSV → friendly "That file is empty" error
- [ ] Drop a CSV with no header row → friendly parse error
- [ ] Try a 60 MB CSV → friendly "File is larger than 50 MB" error
- [ ] Submit a question with no dataset uploaded → input stays disabled with helpful placeholder
- [ ] Remove `ANTHROPIC_API_KEY` from `.env.local`, restart dev → workspace runs the local mock pipeline and shows a "Mock preview" badge
- [ ] Disconnect the internet, ask a question → `/api/agent` returns a retryable network error and the UI shows a friendly message, not a stack trace
- [ ] If Pyodide fails to load (block `cdn.jsdelivr.net` in DevTools), the SandboxStatus card flips to red with a friendly message

## Security spot-check

- [ ] `grep -r 'ANTHROPIC_API_KEY' src/` shows only `src/lib/anthropic.ts` (server-only)
- [ ] `grep -r 'NEXT_PUBLIC_ANTHROPIC' src/` returns no matches
- [ ] DevTools → Network → `/api/agent` request body contains schema + question, NOT the raw CSV
- [ ] `process.env.ANTHROPIC_API_KEY` does not appear in any client bundle (search `_next/static/chunks/*.js` for the key prefix)
- [ ] CSP header is present in production response (`curl -I https://your-domain.com`)
- [ ] `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff` are present

## Mobile / responsive (320 px → 1440 px)

- [ ] Landing hero text scales without overflow
- [ ] Workspace stacks columns on mobile
- [ ] Sidebar collapses or stays out of the main flow on narrow screens
- [ ] Plotly chart resizes without overflowing the card
- [ ] Buttons in the chart/table cards remain tappable at 320 px

## Cross-browser smoke

- [ ] Chromium (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest) — same engine as Chromium but worth a 1-minute click-through

## Deployment

- [ ] `vercel.json` `maxDuration` is set on `/api/agent`
- [ ] `ANTHROPIC_API_KEY` is set in all environments (Production, Preview, Development)
- [ ] Custom domain configured + `NEXT_PUBLIC_APP_URL` updated to match
- [ ] `GET /api/health` returns `agent.configured: true`
- [ ] Open the live URL, run "Which region has the highest revenue?", confirm the chart renders end-to-end

## Documentation

- [ ] README has the live demo URL filled in
- [ ] README has at least one screenshot or GIF
- [ ] `docs/INTERVIEW_EXPLANATION.md` reflects the latest architecture
- [ ] `docs/DEPLOYMENT.md` reflects the current env vars
