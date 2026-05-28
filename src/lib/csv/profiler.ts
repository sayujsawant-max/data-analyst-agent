import Papa from "papaparse";
import type {
  CellValue,
  ColumnMeta,
  ColumnStats,
  ColumnType,
  DatasetProfile,
  DatasetRow,
} from "@/types/dataset";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}([T\s]\d{2}:\d{2}(:\d{2})?)?/;
const SLASH_DATE_RE = /^\d{1,4}[/-]\d{1,2}[/-]\d{1,4}$/;
const PREVIEW_LIMIT = 100;
const SAMPLE_LIMIT = 5;
const TYPE_THRESHOLD = 0.9;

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

export function normalizeCsvValue(raw: unknown): CellValue {
  if (isBlank(raw)) return null;
  const s = typeof raw === "string" ? raw : String(raw);
  const trimmed = s.trim();
  if (looksLikeBoolean(trimmed)) {
    const lower = trimmed.toLowerCase();
    return lower === "true" || lower === "yes";
  }
  if (looksLikeNumber(trimmed)) {
    return Number(trimmed.replace(/,/g, ""));
  }
  return s;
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
    default:
      return s;
  }
}

export function inferColumnType(values: unknown[]): ColumnType {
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
  const threshold = nonNull * TYPE_THRESHOLD;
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

export function profileColumns(
  fields: string[],
  rows: Record<string, unknown>[],
): ColumnMeta[] {
  const rowCount = rows.length;
  return fields.map((name) => {
    const rawValues = rows.map((row) => row[name]);
    const type = inferColumnType(rawValues);
    const coerced = rawValues.map((v) => coerce(v, type));
    const nullCount = coerced.filter((v) => v === null).length;
    const uniqueValues = new Set<string>();
    for (const v of coerced) {
      if (v === null) continue;
      uniqueValues.add(String(v));
    }
    return {
      name,
      type,
      nullCount,
      nullPercent: rowCount === 0 ? 0 : (nullCount / rowCount) * 100,
      uniqueCount: uniqueValues.size,
      sampleValues: uniqueSample(coerced, SAMPLE_LIMIT),
      stats: type === "number" ? computeStats(coerced) : undefined,
    };
  });
}

export function formatFileSize(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(i === 0 ? 0 : decimals)} ${sizes[i]}`;
}

function buildPreview(
  columns: ColumnMeta[],
  rows: Record<string, unknown>[],
): DatasetRow[] {
  return rows.slice(0, PREVIEW_LIMIT).map((row) => {
    const out: DatasetRow = {};
    for (const col of columns) {
      out[col.name] = coerce(row[col.name], col.type);
    }
    return out;
  });
}

export interface ProfileFromTextInput {
  fileName: string;
  fileSize: number;
  csvText: string;
}

export function profileFromCsvText(input: ProfileFromTextInput): DatasetProfile {
  const { fileName, fileSize, csvText } = input;

  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    dynamicTyping: false,
  });

  const fields = parsed.meta.fields ?? [];
  if (fields.length === 0) {
    throw new Error("We couldn't find any columns. Is this a valid CSV with a header row?");
  }

  const rows = parsed.data.filter(
    (row): row is Record<string, unknown> =>
      row !== null && typeof row === "object" && Object.keys(row).length > 0,
  );
  if (rows.length === 0) {
    throw new Error("That CSV has a header but no data rows.");
  }

  const columns = profileColumns(fields, rows);
  const previewRows = buildPreview(columns, rows);

  return {
    fileName,
    fileSize,
    rowCount: rows.length,
    columnCount: columns.length,
    columns,
    previewRows,
    csvText,
    createdAt: Date.now(),
  };
}

export async function parseCsvFile(file: File): Promise<DatasetProfile> {
  const csvText = await file.text();
  return profileFromCsvText({
    fileName: file.name,
    fileSize: file.size,
    csvText,
  });
}
