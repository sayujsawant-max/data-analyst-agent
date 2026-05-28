// Pre-execution safety scanner for Claude-generated Python.
//
// This is a regex/token-level blocklist. It is intentionally strict so the
// worker never even starts evaluating obviously dangerous code. Deeper
// hardening (AST inspection, Python builtin shadowing, syscall sandboxing)
// happens inside the Pyodide worker. The browser sandbox itself blocks the
// network and filesystem, so the worst this scanner has to catch is code
// that wastes the user's CPU.

export interface SafetyResult {
  safe: boolean;
  reason?: string;
}

const BLOCKED_IMPORTS: readonly string[] = [
  "os",
  "sys",
  "subprocess",
  "socket",
  "requests",
  "urllib",
  "urllib3",
  "http",
  "ftplib",
  "pathlib",
  "shutil",
  "pickle",
  "marshal",
  "ctypes",
  "importlib",
  "builtins",
  "__builtin__",
  "code",
  "codeop",
  "multiprocessing",
  "threading",
  "asyncio",
  "selectors",
];

const BLOCKED_CALLS: readonly string[] = [
  "open",
  "eval",
  "exec",
  "compile",
  "__import__",
  "globals",
  "locals",
  "vars",
  "dir",
  "help",
  "input",
  "breakpoint",
  "exit",
  "quit",
];

const BLOCKED_DUNDERS: readonly string[] = [
  "__class__",
  "__bases__",
  "__subclasses__",
  "__mro__",
  "__globals__",
  "__builtins__",
  "__import__",
  "__loader__",
  "__spec__",
  "__getattribute__",
];

const BLOCKED_PATTERNS: readonly { pattern: RegExp; reason: string }[] = [
  {
    pattern: /\bgetattr\s*\([^)]*['"](?:__|class|bases|globals|builtins)/,
    reason: "Reflective access via getattr is blocked.",
  },
  {
    pattern: /\bsetattr\s*\(/,
    reason: "setattr is blocked.",
  },
  {
    pattern: /\bdelattr\s*\(/,
    reason: "delattr is blocked.",
  },
  {
    pattern: /\bfile\s*\(/,
    reason: "Direct file() construction is blocked.",
  },
  {
    pattern: /\bos\.[A-Za-z_]/,
    reason: "Access to the os module is blocked.",
  },
  {
    pattern: /\bsys\.[A-Za-z_]/,
    reason: "Access to the sys module is blocked.",
  },
  {
    pattern: /\.write\s*\(\s*['"]/,
    reason: "Direct file writes are blocked.",
  },
  {
    pattern: /\bsocket\.[A-Za-z_]/,
    reason: "Network access is blocked.",
  },
];

const IMPORT_RE = /^\s*(?:from\s+([A-Za-z_][\w.]*)\s+import\b|import\s+([A-Za-z_][\w.]*))/gm;

function rootModule(name: string): string {
  return name.split(".")[0] ?? name;
}

export function validatePythonCode(code: string): SafetyResult {
  if (typeof code !== "string" || code.trim().length === 0) {
    return { safe: false, reason: "No code provided." };
  }
  if (code.length > 20_000) {
    return { safe: false, reason: "Generated code is too long to execute safely." };
  }

  // Imports
  IMPORT_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = IMPORT_RE.exec(code)) !== null) {
    const name = (m[1] ?? m[2] ?? "").trim();
    if (!name) continue;
    const root = rootModule(name);
    if (BLOCKED_IMPORTS.includes(root)) {
      return {
        safe: false,
        reason: `Import of "${root}" is blocked in the sandbox.`,
      };
    }
  }

  // Banned call names (best-effort: must be a word followed by `(`)
  for (const fn of BLOCKED_CALLS) {
    const re = new RegExp(`(?<![\\w.])${fn}\\s*\\(`);
    if (re.test(code)) {
      return {
        safe: false,
        reason: `Use of "${fn}()" is blocked in the sandbox.`,
      };
    }
  }

  // Dunders
  for (const d of BLOCKED_DUNDERS) {
    if (code.includes(d)) {
      return {
        safe: false,
        reason: `Reflective attribute "${d}" is blocked in the sandbox.`,
      };
    }
  }

  // Pattern-based
  for (const { pattern, reason } of BLOCKED_PATTERNS) {
    if (pattern.test(code)) {
      return { safe: false, reason };
    }
  }

  return { safe: true };
}

export const ALLOWED_IMPORTS: readonly string[] = [
  "pandas",
  "numpy",
  "plotly",
  "plotly.express",
  "plotly.graph_objects",
  "json",
  "re",
  "math",
  "statistics",
  "datetime",
  "collections",
  "itertools",
  "functools",
  "scipy",
  "scipy.stats",
  "io",
];
