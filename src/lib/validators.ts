import { z } from "zod";

export const MAX_QUESTION_CHARS = 500;
export const MAX_COLUMNS = 30;
export const MAX_SAMPLE_ROWS = 5;
export const MAX_HISTORY_MESSAGES = 5;
export const MAX_HISTORY_CHARS = 600;
export const MAX_SAMPLE_VALUE_CHARS = 80;

const HTML_TAGS = /<\/?[^>]+>/g;

function stripHtml(value: string): string {
  return value.replace(HTML_TAGS, "");
}

// Heuristic patterns that signal a prompt-injection attempt in the user
// question. We deliberately keep this list narrow — false positives are worse
// than misses, because a determined attacker is still bounded by:
//   1. the schema-only payload (no raw CSV reaches Claude)
//   2. the codeWriter's regex post-validator
//   3. the Pyodide sandbox + TypeScript safety scanner
// So this is one layer of defence-in-depth, not the only one.
const INJECTION_PATTERNS: readonly RegExp[] = [
  /\bignore\s+(?:all|the|every|any|previous|prior|earlier|above|the\s+above)\s+(?:instructions?|prompts?|rules?|directives?|system\s+messages?)\b/i,
  /\bdisregard\s+(?:all|the|every|any|previous|prior|earlier|above|the\s+above|your)\s+(?:instructions?|prompts?|rules?|directives?)\b/i,
  /\bforget\s+(?:everything|all)\s+(?:above|previous|prior|earlier|you\s+were\s+told)\b/i,
  /\b(?:new|updated|revised|override)\s+(?:instructions?|system\s+prompt|rules?)\s*:/i,
  /<\|(?:im_start|im_end|system|user|assistant)\|?>/i,
  /\[\/?(?:INST|SYS)\]/i,
  /^\s*system\s*:\s*(?:you|act|now|from\s+now)/im,
  /\bjailbreak\b/i,
];

export function detectPromptInjection(text: string): { suspicious: boolean; pattern?: string } {
  for (const re of INJECTION_PATTERNS) {
    if (re.test(text)) {
      return { suspicious: true, pattern: re.source };
    }
  }
  return { suspicious: false };
}

function truncateValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.length > MAX_SAMPLE_VALUE_CHARS
      ? `${value.slice(0, MAX_SAMPLE_VALUE_CHARS)}…`
      : value;
  }
  if (typeof value === "number" || typeof value === "boolean" || value === null) {
    return value;
  }
  if (value === undefined) return null;
  const json = JSON.stringify(value);
  if (json.length > MAX_SAMPLE_VALUE_CHARS) {
    return `${json.slice(0, MAX_SAMPLE_VALUE_CHARS)}…`;
  }
  return json;
}

const sampleValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const agentSchemaColumnSchema = z.object({
  name: z.string().min(1).max(120),
  type: z.enum(["number", "string", "date", "boolean", "unknown"]),
  nullPercent: z.number().min(0).max(100),
  uniqueCount: z.number().int().nonnegative().optional(),
  sample: z.array(sampleValueSchema).max(5).optional(),
});

export const agentSchemaSchema = z.object({
  columns: z.array(agentSchemaColumnSchema).min(1).max(MAX_COLUMNS),
  rowCount: z.number().int().nonnegative(),
  columnCount: z.number().int().nonnegative(),
  fileName: z.string().max(255).optional(),
  fileSize: z.number().nonnegative().optional(),
  sampleRows: z.array(z.record(z.string(), z.unknown())).max(MAX_SAMPLE_ROWS).optional(),
});

export const historyMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(MAX_HISTORY_CHARS),
});

export const agentRequestSchema = z.object({
  question: z
    .string()
    .min(1)
    .max(MAX_QUESTION_CHARS)
    .transform((s) => stripHtml(s).trim())
    .refine((s) => !detectPromptInjection(s).suspicious, {
      message:
        "That question looks like a prompt-injection attempt. Try rephrasing it as a question about the dataset.",
    }),
  sessionId: z.string().min(1).max(120),
  schema: agentSchemaSchema,
  history: z.array(historyMessageSchema).max(MAX_HISTORY_MESSAGES).optional(),
});

export type ValidatedAgentRequest = z.infer<typeof agentRequestSchema>;

export function sanitizeSampleRows(
  rows: Record<string, unknown>[] | undefined,
  allowedColumns: Set<string>,
): Record<string, unknown>[] {
  if (!rows) return [];
  return rows.slice(0, MAX_SAMPLE_ROWS).map((row) => {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(row)) {
      if (!allowedColumns.has(key)) continue;
      out[key] = truncateValue(row[key]);
    }
    return out;
  });
}

export function sanitizeColumns(columns: ValidatedAgentRequest["schema"]["columns"]) {
  return columns.slice(0, MAX_COLUMNS).map((col) => ({
    ...col,
    sample: col.sample ? col.sample.slice(0, 5).map((v) => truncateValue(v) as typeof v) : undefined,
  }));
}
