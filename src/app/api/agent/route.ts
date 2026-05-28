import { NextResponse } from "next/server";
import { z } from "zod";
import { runAgent } from "@/agent/runAgent";
import { hasApiKey, MissingApiKeyError } from "@/lib/anthropic";
import { checkAgentRateLimit, extractClientIp } from "@/lib/rateLimit";
import {
  agentRequestSchema,
  sanitizeColumns,
  sanitizeSampleRows,
} from "@/lib/validators";
import type { AgentApiResponse, AgentErrorResponse } from "@/types/agent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(
  status: number,
  body: AgentErrorResponse,
  headers?: Record<string, string>,
): NextResponse<AgentApiResponse> {
  return NextResponse.json<AgentApiResponse>(body, { status, headers });
}

export async function POST(request: Request): Promise<NextResponse<AgentApiResponse>> {
  if (!hasApiKey()) {
    return errorResponse(503, {
      success: false,
      error:
        "Claude API key isn't configured on the server. Add ANTHROPIC_API_KEY to .env.local to enable the agent.",
      code: "missing_api_key",
      retryable: false,
    });
  }

  // Rate limit BEFORE we read or validate the body. A flood of garbage JSON
  // should still get bounced by the limiter, not consume CPU on each request.
  // If Upstash env vars are not set, checkAgentRateLimit returns null and we
  // skip the gate — useful for local dev.
  const ip = extractClientIp(request);
  const verdict = await checkAgentRateLimit(ip);
  if (verdict && !verdict.allowed) {
    const isDaily = verdict.window === "daily";
    return errorResponse(
      429,
      {
        success: false,
        error: isDaily
          ? "Daily request limit reached for this IP. Try again tomorrow."
          : "You're sending requests too quickly. Wait a few seconds and try again.",
        code: "rate_limited",
        retryable: true,
      },
      {
        "Retry-After": String(verdict.resetSeconds),
        "X-RateLimit-Limit": String(verdict.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(verdict.resetSeconds),
      },
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return errorResponse(400, {
      success: false,
      error: "Request body must be valid JSON.",
      code: "invalid_json",
      retryable: false,
    });
  }

  const parsed = agentRequestSchema.safeParse(json);
  if (!parsed.success) {
    return errorResponse(400, {
      success: false,
      error: friendlyZodError(parsed.error),
      code: "invalid_request",
      retryable: false,
    });
  }

  // Re-sanitize after Zod transform: cap columns / sample rows / sample values
  const columns = sanitizeColumns(parsed.data.schema.columns);
  const allowed = new Set(columns.map((c) => c.name));
  const sampleRows = sanitizeSampleRows(parsed.data.schema.sampleRows, allowed);

  const safeRequest = {
    ...parsed.data,
    schema: {
      ...parsed.data.schema,
      columns,
      sampleRows,
    },
  };

  try {
    const response = await runAgent(safeRequest);
    const headers = verdict
      ? {
          "X-RateLimit-Limit": String(verdict.limit),
          "X-RateLimit-Remaining": String(verdict.remaining),
          "X-RateLimit-Reset": String(verdict.resetSeconds),
        }
      : undefined;
    return NextResponse.json<AgentApiResponse>(response, { headers });
  } catch (err) {
    return handleAgentError(err);
  }
}

function friendlyZodError(error: z.ZodError): string {
  const first = error.issues[0];
  if (!first) return "Request failed validation.";
  const path = first.path.join(".") || "request";
  return `${path}: ${first.message}`;
}

function handleAgentError(err: unknown): NextResponse<AgentApiResponse> {
  if (err instanceof MissingApiKeyError) {
    return errorResponse(503, {
      success: false,
      error: err.message,
      code: "missing_api_key",
      retryable: false,
    });
  }

  const code = typeof (err as { code?: string }).code === "string"
    ? (err as { code: string }).code
    : undefined;

  if (code === "unsafe_code") {
    return errorResponse(422, {
      success: false,
      error: "The model produced unsafe code. Please rephrase the question.",
      code,
      retryable: true,
    });
  }
  if (code === "code_writer_failed" || code === "planner_failed") {
    return errorResponse(502, {
      success: false,
      error: "The agent couldn't produce a valid result. Try regenerating.",
      code,
      retryable: true,
    });
  }

  // Anthropic SDK errors expose .status and .name; never leak the full message
  const status = typeof (err as { status?: number }).status === "number"
    ? (err as { status: number }).status
    : 500;

  if (status === 401 || status === 403) {
    return errorResponse(503, {
      success: false,
      error: "Claude API rejected the request. Check the API key.",
      code: "auth_error",
      retryable: false,
    });
  }
  if (status === 429) {
    return errorResponse(429, {
      success: false,
      error: "Claude rate-limit hit. Wait a few seconds and try again.",
      code: "rate_limited",
      retryable: true,
    });
  }
  if (status >= 500) {
    return errorResponse(502, {
      success: false,
      error: "Claude is unavailable right now. Try again in a moment.",
      code: "upstream_error",
      retryable: true,
    });
  }

  // Log server-side only; never return raw errors to the client.
  console.error("[/api/agent] unexpected error", err);
  return errorResponse(500, {
    success: false,
    error: "Something went wrong while running the analyst. Try again.",
    code: "internal_error",
    retryable: true,
  });
}
