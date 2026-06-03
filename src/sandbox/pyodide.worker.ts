/// <reference lib="webworker" />

// Pyodide sandbox worker.
//
// This file is bundled as a CLASSIC web worker (not a module worker) so we
// can use importScripts() to pull pyodide.js from the official CDN. The
// pyodide WASM, stdlib, and packages are also fetched from the CDN's
// indexURL — bundling them locally adds a lot of complexity and breaks
// Turbopack worker handling.
//
// SECURITY MODEL:
//   - Pre-execution: src/sandbox/safety.ts blocks dangerous imports/calls
//     in the main thread before we ever post the code into the worker.
//   - In-worker: every execution runs in a FRESH globals dict that only
//     exposes safe names (df, pd, np, px, go, json, math, etc). Dangerous
//     builtins (open/eval/exec/compile/input/breakpoint) are shadowed
//     with raising stubs. The CSV text is re-read each run so the user
//     code cannot mutate it for the next call.
//   - Worker isolation: the browser's Worker boundary already prevents
//     access to the DOM, localStorage, and the API key.
//   - Timeout: the main-thread client terminates this worker on timeout
//     and spins up a fresh one.

import type {
  ExecuteCodePayload,
  LoadDatasetPayload,
  WorkerRequest,
  WorkerResponse,
} from "./types";

declare const self: DedicatedWorkerGlobalScope;

const PYODIDE_VERSION = "0.29.4";
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyPyodide = any;
/* eslint-enable @typescript-eslint/no-explicit-any */

let pyodide: AnyPyodide | null = null;
let isInitializing = false;
let csvText: string | null = null;
let runnerLoaded = false;

function postResponse(res: WorkerResponse) {
  self.postMessage(res);
}

async function initPyodide(requestId: string) {
  if (pyodide) {
    postResponse({ id: requestId, type: "READY" });
    return;
  }
  if (isInitializing) return;
  isInitializing = true;
  try {
    postResponse({ id: requestId, type: "LOADING", progress: "Loading Pyodide runtime…" });

    // importScripts is only available in classic workers.
    (self as unknown as { importScripts: (url: string) => void }).importScripts(
      `${PYODIDE_INDEX_URL}pyodide.js`,
    );

    const loadPyodide = (self as unknown as {
      loadPyodide: (opts: { indexURL: string }) => Promise<AnyPyodide>;
    }).loadPyodide;

    pyodide = await loadPyodide({ indexURL: PYODIDE_INDEX_URL });

    // pandas + numpy are pre-built Pyodide packages and load via loadPackage.
    // plotly is NOT bundled with Pyodide 0.29 — it's a pure-Python package on
    // PyPI, so we pull it through micropip (which IS bundled).
    postResponse({ id: requestId, type: "LOADING", progress: "Loading pandas + numpy…" });
    await pyodide.loadPackage(["pandas", "numpy", "micropip"]);

    postResponse({ id: requestId, type: "LOADING", progress: "Installing plotly from PyPI…" });
    await pyodide.runPythonAsync(
      "import micropip\nawait micropip.install('plotly')",
    );

    postResponse({ id: requestId, type: "READY" });
  } catch (err) {
    pyodide = null;
    const message = err instanceof Error ? err.message : String(err);
    postResponse({
      id: requestId,
      type: "EXECUTION_ERROR",
      message: `Failed to initialise Pyodide: ${message}`,
    });
  } finally {
    isInitializing = false;
  }
}

function loadDataset(requestId: string, payload: LoadDatasetPayload) {
  csvText = payload.csvText ?? "";
  postResponse({ id: requestId, type: "DATASET_LOADED" });
}

// Python wrapper that builds df, executes user code in an isolated globals
// dict, captures stdout/stderr, and serializes `result` to JSON. All of
// this runs inside Pyodide; the only thing crossing the worker boundary
// is a JSON string.
const PY_RUNNER = `
import io as _io
import json as _json
import builtins as _builtins
import traceback as _traceback
from contextlib import redirect_stdout as _redirect_stdout, redirect_stderr as _redirect_stderr

import pandas as _pd
import numpy as _np

try:
    import plotly.express as _px
    import plotly.graph_objects as _go
except Exception:
    _px = None
    _go = None


def _blocked(_name):
    def _raise(*_a, **_k):
        raise RuntimeError("'" + _name + "' is not allowed in the sandbox")
    return _raise


def _safe_jsonable(value, _depth=0):
    if value is None or isinstance(value, bool):
        return value
    if isinstance(value, (int,)):
        return int(value)
    if isinstance(value, float):
        if value != value or value in (float('inf'), float('-inf')):
            return None
        return value
    if isinstance(value, str):
        return value
    if _depth > 6:
        return repr(value)[:200]
    if isinstance(value, dict):
        return {str(k): _safe_jsonable(v, _depth + 1) for k, v in value.items()}
    if isinstance(value, (list, tuple, set)):
        return [_safe_jsonable(v, _depth + 1) for v in value]
    if isinstance(value, _pd.DataFrame):
        return value.head(10).to_dict(orient='records')
    if isinstance(value, _pd.Series):
        return value.head(10).to_dict()
    if isinstance(value, _np.ndarray):
        return _safe_jsonable(value.tolist(), _depth + 1)
    if isinstance(value, _np.integer):
        return int(value)
    if isinstance(value, _np.floating):
        f = float(value)
        if f != f or f in (float('inf'), float('-inf')):
            return None
        return f
    if isinstance(value, _np.bool_):
        return bool(value)
    to_dict = getattr(value, 'to_dict', None)
    if callable(to_dict):
        try:
            return _safe_jsonable(to_dict(), _depth + 1)
        except Exception:
            pass
    return repr(value)[:200]


def _build_safe_builtins():
    safe = dict(_builtins.__dict__)
    for bad in ('open', 'eval', 'exec', 'compile', 'input', 'breakpoint', 'quit', 'exit'):
        safe[bad] = _blocked(bad)
    return safe


def _run_user_code(_csv_text, _user_code):
    _df = _pd.read_csv(_io.StringIO(_csv_text))

    _user_globals = {
        '__builtins__': _build_safe_builtins(),
        'df': _df,
        'pd': _pd,
        'np': _np,
        'px': _px,
        'go': _go,
        'json': _json,
        'io': _io,
    }

    _stdout_buf = _io.StringIO()
    _stderr_buf = _io.StringIO()
    _error = None
    _result_obj = None

    try:
        with _redirect_stdout(_stdout_buf), _redirect_stderr(_stderr_buf):
            exec(_user_code, _user_globals)
        _result_obj = _user_globals.get('result')
    except Exception as e:
        _error = ''.join(_traceback.format_exception_only(type(e), e)).strip()

    _stdout = _stdout_buf.getvalue()
    _stderr = _stderr_buf.getvalue()

    if _result_obj is None and _stdout.strip().startswith('{'):
        try:
            _result_obj = _json.loads(_stdout.strip())
        except Exception:
            pass

    _answer = None
    _chart = None
    _table = None
    _summary = None
    if isinstance(_result_obj, dict):
        _answer = _result_obj.get('answer')
        _chart = _result_obj.get('chart')
        _table = _result_obj.get('table')
        _summary = _result_obj.get('summary_stats') or _result_obj.get('summaryStats')

    payload = {
        'success': _error is None,
        'answer': _safe_jsonable(_answer) if _answer is not None else None,
        'chart': _safe_jsonable(_chart) if _chart is not None else None,
        'table': _safe_jsonable(_table) if _table is not None else None,
        'summary_stats': _safe_jsonable(_summary) if _summary is not None else None,
        'stdout': _stdout,
        'stderr': _stderr,
        'error': _error,
    }
    return _json.dumps(payload, default=str)
`;

async function ensureRunner() {
  if (!pyodide) throw new Error("Pyodide not initialised");
  if (runnerLoaded) return;
  await pyodide.runPythonAsync(PY_RUNNER);
  runnerLoaded = true;
}

async function executeCode(requestId: string, payload: ExecuteCodePayload) {
  if (!pyodide) {
    postResponse({
      id: requestId,
      type: "EXECUTION_ERROR",
      message: "Python sandbox is not initialised yet.",
    });
    return;
  }
  if (csvText === null) {
    postResponse({
      id: requestId,
      type: "EXECUTION_ERROR",
      message: "No dataset has been loaded into the sandbox.",
    });
    return;
  }

  const started = performance.now();
  postResponse({ id: requestId, type: "EXECUTION_STARTED" });

  try {
    await ensureRunner();

    // Pass inputs through Pyodide globals to avoid string-escaping issues.
    pyodide.globals.set("__dp_csv__", csvText);
    pyodide.globals.set("__dp_code__", payload.code);

    const raw = await pyodide.runPythonAsync(`_run_user_code(__dp_csv__, __dp_code__)`);
    const jsonStr = typeof raw === "string" ? raw : String(raw);

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      postResponse({
        id: requestId,
        type: "EXECUTION_ERROR",
        message: "The sandbox returned a malformed result object.",
      });
      return;
    }

    const elapsed = Math.round(performance.now() - started);

    if (parsed.error) {
      postResponse({
        id: requestId,
        type: "EXECUTION_ERROR",
        message: String(parsed.error),
        result: {
          success: false,
          error: String(parsed.error),
          stdout: (parsed.stdout as string) ?? "",
          stderr: (parsed.stderr as string) ?? "",
          executionTimeMs: elapsed,
        },
      });
      return;
    }

    postResponse({
      id: requestId,
      type: "EXECUTION_SUCCESS",
      result: {
        success: true,
        answer: typeof parsed.answer === "string" ? parsed.answer : undefined,
        chart: parsed.chart ?? undefined,
        table: Array.isArray(parsed.table)
          ? (parsed.table as Array<Record<string, unknown>>)
          : undefined,
        summaryStats:
          parsed.summary_stats && typeof parsed.summary_stats === "object"
            ? (parsed.summary_stats as Record<string, unknown>)
            : undefined,
        stdout: (parsed.stdout as string) ?? "",
        stderr: (parsed.stderr as string) ?? "",
        executionTimeMs: elapsed,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    postResponse({
      id: requestId,
      type: "EXECUTION_ERROR",
      message: `Sandbox execution failed: ${message}`,
      result: {
        success: false,
        error: message,
        executionTimeMs: Math.round(performance.now() - started),
      },
    });
  }
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, type, payload } = event.data;
  switch (type) {
    case "INIT":
      await initPyodide(id);
      return;
    case "LOAD_DATASET":
      loadDataset(id, payload as LoadDatasetPayload);
      return;
    case "EXECUTE_CODE":
      await executeCode(id, payload as ExecuteCodePayload);
      return;
    case "RESET":
      csvText = null;
      postResponse({ id, type: "DATASET_LOADED", message: "reset" });
      return;
    case "TERMINATE":
      self.close();
      return;
    default:
      return;
  }
};
