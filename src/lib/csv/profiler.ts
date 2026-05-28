import type {
  CellValue,
  ColumnMeta,
  ColumnStats,
  ColumnType,
  DatasetProfile,
  DatasetRow,
  DatasetSchema,
} from "@/types/dataset";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}([T\s]\d{2}:\d{2}(:\d{2})?)?/;
const SLASH_DATE_RE = /^\d{1,4}[/-]\d{1,2}[/-]\d{1,4}$/;
const PREVIEW_LIMIT = 100;
const SAMPLE_LIMIT = 5;

function isBlank(v: unknown): boolean {
  return v === null || v === undefined || (typeof v === "string" && v.trim() === "");
}

function looksLikeBoolean(v: string): boolean {
  const s = v.trim().toLowerCase();
  return s === "true" || s === "false" || s === "yes" || s === "no";
}

function looksLikeNumber(v: string): boolean {
  const s = v.trim();
  if (s === "") return false;
  const cleaned = s.replace(/,/g, "");
  return !Number.isNaN(Number(cleaned)) && /^-?\d/.test(cleaned);
}

function looksLikeDate(v: string): boolean {
  const s = v.trim();
  if (ISO_DATE_RE.test(s) || SLASH_DATE_RE.test(s)) {
    const parsed = Date.parse(s);
    return !Number.isNaN(parsed);
  }
  return false;
}

function coerce(raw: unknown, type: ColumnType): CellValue {
  if (isBlank(raw)) return null;
  const s = typeof raw === "string" ? raw : String(raw);
  switch (type) {
    case "number": {
      const n = Number(s.replace(/,/g, ""));
      return Number.isNaN(n) ? s : n;
    }
    case "boolean": {
      const lower = s.trim().toLowerCase();
      if (lower === "true" || lower === "yes") return true;
      if (lower === "false" || lower === "no") return false;
      return s;
    }
    case "date":
    case "string":
    case "unknown":
    default:
      return s;
  }
}

function inferColumnType(values: unknown[]): ColumnType {
  let nonNull = 0;
  let numeric = 0;
  let dateLike = 0;
  let boolLike = 0;

  for (const raw of values) {
    if (isBlank(raw)) continue;
    nonNull += 1;
    const s = typeof raw === "string" ? raw : String(raw);
    if (looksLikeBoolean(s)) boolLike += 1;
    if (looksLikeNumber(s)) numeric += 1;
    else if (looksLikeDate(s)) dateLike += 1;
  }

  if (nonNull === 0) return "unknown";
  const threshold = nonNull * 0.9;
  if (boolLike >= threshold) return "boolean";
  if (numeric >= threshold) return "number";
  if (dateLike >= threshold) return "date";
  return "string";
}

function computeStats(values: CellValue[]): ColumnStats | undefined {
  const nums = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (nums.length === 0) return undefined;
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((acc, n) => acc + n, 0);
  const mean = sum / nums.length;
  const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  return {
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean,
    median,
    stdDev: Math.sqrt(variance),
  };
}

function uniqueSample(values: CellValue[], limit: number): CellValue[] {
  const seen = new Set<string>();
  const result: CellValue[] = [];
  for (const v of values) {
    if (v === null || v === undefined) continue;
    const key = String(v);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(v);
    if (result.length >= limit) break;
  }
  return result;
}

export interface ProfileInput {
  fileName: string;
  fileSize: number;
  fields: string[];
  rows: Record<string, unknown>[];
}

export function profileDataset(input: ProfileInput): DatasetProfile {
  const { fileName, fileSize, fields, rows } = input;
  const rowCount = rows.length;

  const columns: ColumnMeta[] = fields.map((name) => {
    const rawValues = rows.map((row) => row[name]);
    const type = inferColumnType(rawValues);
    const coerced = rawValues.map((v) => coerce(v, type));
    const nullCount = coerced.filter((v) => v === null).length;
    const uniqueValues = new Set<string>();
    for (const v of coerced) {
      if (v === null) continue;
      uniqueValues.add(String(v));
    }
    const sample = uniqueSample(coerced, SAMPLE_LIMIT);
    const stats = type === "number" ? computeStats(coerced) : undefined;
    const nullPercent = rowCount === 0 ? 0 : (nullCount / rowCount) * 100;
    return {
      name,
      type,
      nullCount,
      nullPercent,
      uniqueCount: uniqueValues.size,
      sample,
      stats,
    };
  });

  const preview: DatasetRow[] = rows.slice(0, PREVIEW_LIMIT).map((row) => {
    const obj: DatasetRow = {};
    for (const col of columns) {
      obj[col.name] = coerce(row[col.name], col.type);
    }
    return obj;
  });

  const schema: DatasetSchema = { columns, rowCount };

  return {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `ds_${Date.now()}`,
    fileName,
    fileSize,
    rowCount,
    columnCount: columns.length,
    schema,
    preview,
    createdAt: Date.now(),
  };
}
