import type { DatasetProfile } from "@/types/dataset";
import type {
  AgentApiResponse,
  AgentHistoryMessage,
  AgentRequest,
  AgentSchemaColumn,
} from "@/types/agent";
import {
  MAX_COLUMNS,
  MAX_HISTORY_CHARS,
  MAX_HISTORY_MESSAGES,
  MAX_SAMPLE_ROWS,
  MAX_SAMPLE_VALUE_CHARS,
} from "@/lib/validators";

function truncateSample(value: unknown): string | number | boolean | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "boolean") return value;
  const str = typeof value === "string" ? value : JSON.stringify(value);
  return str.length > MAX_SAMPLE_VALUE_CHARS
    ? `${str.slice(0, MAX_SAMPLE_VALUE_CHARS)}…`
    : str;
}

export function buildAgentRequest(
  question: string,
  sessionId: string,
  profile: DatasetProfile,
  history: AgentHistoryMessage[] = [],
): AgentRequest {
  const columns: AgentSchemaColumn[] = profile.columns
    .slice(0, MAX_COLUMNS)
    .map((c) => ({
      name: c.name,
      type: c.type,
      nullPercent: Number(c.nullPercent.toFixed(2)),
      uniqueCount: c.uniqueCount,
      sample: (c.sampleValues ?? []).slice(0, 3).map(truncateSample),
    }));

  const allowed = new Set(columns.map((c) => c.name));
  const sampleRows = (profile.previewRows ?? [])
    .slice(0, MAX_SAMPLE_ROWS)
    .map((row) => {
      const out: Record<string, unknown> = {};
      for (const key of Object.keys(row)) {
        if (!allowed.has(key)) continue;
        out[key] = truncateSample(row[key]);
      }
      return out;
    });

  const trimmedHistory: AgentHistoryMessage[] = history
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({
      role: m.role,
      content:
        m.content.length > MAX_HISTORY_CHARS
          ? `${m.content.slice(0, MAX_HISTORY_CHARS - 1)}…`
          : m.content,
    }));

  return {
    question,
    sessionId,
    schema: {
      columns,
      rowCount: profile.rowCount,
      columnCount: profile.columnCount,
      fileName: profile.fileName,
      fileSize: profile.fileSize,
      sampleRows,
    },
    history: trimmedHistory.length > 0 ? trimmedHistory : undefined,
  };
}

export async function callAgent(
  request: AgentRequest,
  signal?: AbortSignal,
): Promise<AgentApiResponse> {
  let response: Response;
  try {
    response = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    });
  } catch (err) {
    // AbortController-triggered cancellation surfaces as DOMException("AbortError")
    // on most engines; check both the name and the signal so we don't swallow
    // unrelated network errors.
    if (signal?.aborted || (err instanceof DOMException && err.name === "AbortError")) {
      return {
        success: false,
        error: "Request canceled.",
        code: "canceled",
        retryable: true,
      };
    }
    return {
      success: false,
      error: "Couldn't reach the analyst. Check your connection and try again.",
      code: "network_error",
      retryable: true,
    };
  }

  let parsed: unknown;
  try {
    parsed = await response.json();
  } catch {
    return {
      success: false,
      error: `The server returned a non-JSON response (HTTP ${response.status}).`,
      code: "bad_response",
      retryable: true,
    };
  }

  if (!isAgentApiResponse(parsed)) {
    return {
      success: false,
      error: "The server returned an unexpected response shape.",
      code: "bad_response",
      retryable: true,
    };
  }
  return parsed;
}

function isAgentApiResponse(value: unknown): value is AgentApiResponse {
  if (typeof value !== "object" || value === null) return false;
  const v = value as { success?: unknown };
  return typeof v.success === "boolean";
}
