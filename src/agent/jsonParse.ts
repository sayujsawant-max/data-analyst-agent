/**
 * Tolerant JSON extractor for LLM outputs.
 *
 * Models occasionally wrap JSON in ```json fences or prose. This helper
 * isolates the first balanced object and JSON.parses it. Returns null on
 * failure so the caller can surface a retryable error.
 */
export function extractJson<T = unknown>(raw: string): T | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fence ? fence[1] : trimmed).trim();

  // Fast path: candidate already valid
  try {
    return JSON.parse(candidate) as T;
  } catch {
    /* fall through to balanced extraction */
  }

  const start = candidate.indexOf("{");
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        const slice = candidate.slice(start, i + 1);
        try {
          return JSON.parse(slice) as T;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

/**
 * Strips markdown code fences from a code response. Models sometimes wrap
 * generated Python in ```python ... ``` despite the system prompt.
 */
export function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fence = trimmed.match(/^```(?:python|py)?\s*\n([\s\S]*?)```\s*$/i);
  return (fence ? fence[1] : trimmed).trim();
}
