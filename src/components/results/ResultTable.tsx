"use client";

import * as React from "react";
import { Check, Copy, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ResultTableProps {
  rows: Array<Record<string, unknown>>;
  className?: string;
  title?: string;
  maxRows?: number;
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "—";
    if (Number.isInteger(value)) return value.toLocaleString();
    return value.toLocaleString(undefined, { maximumFractionDigits: 4 });
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

function isNullish(value: unknown) {
  return value === null || value === undefined;
}

function escapeCsvCell(value: unknown): string {
  const s = isNullish(value) ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(columns: string[], rows: Array<Record<string, unknown>>): string {
  const header = columns.map(escapeCsvCell).join(",");
  const body = rows
    .map((row) => columns.map((c) => escapeCsvCell(row[c])).join(","))
    .join("\n");
  return body ? `${header}\n${body}` : header;
}

export function ResultTable({
  rows,
  className,
  title = "Result table",
  maxRows = 10,
}: ResultTableProps) {
  const visible = React.useMemo(
    () => (rows ?? []).slice(0, maxRows),
    [rows, maxRows],
  );
  const columns = React.useMemo(() => {
    const set = new Set<string>();
    for (const row of visible) {
      for (const key of Object.keys(row)) set.add(key);
    }
    return Array.from(set);
  }, [visible]);

  const [copiedKind, setCopiedKind] = React.useState<"json" | "csv" | null>(null);

  const handleCopy = async (kind: "json" | "csv") => {
    try {
      const payload =
        kind === "json"
          ? JSON.stringify(visible, null, 2)
          : toCsv(columns, visible);
      await navigator.clipboard.writeText(payload);
      setCopiedKind(kind);
      setTimeout(() => setCopiedKind(null), 1600);
    } catch {
      /* clipboard may be unavailable */
    }
  };

  if (!rows || rows.length === 0) return null;

  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-background-elevated/55",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Table2 className="h-4 w-4 text-cyan" />
          <span className="font-display text-sm font-semibold text-foreground">
            {title}
          </span>
          <span className="text-[11px] text-subtle">
            {visible.length} {visible.length === 1 ? "row" : "rows"}
            {rows.length > visible.length ? ` of ${rows.length}` : ""}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleCopy("json")}
            title="Copy as JSON"
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface/70 px-2 text-[11px] font-medium text-muted hover:border-accent/50 hover:text-foreground"
          >
            {copiedKind === "json" ? (
              <>
                <Check className="h-3 w-3 text-emerald" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> JSON
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleCopy("csv")}
            title="Copy as CSV"
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface/70 px-2 text-[11px] font-medium text-muted hover:border-cyan/50 hover:text-foreground"
          >
            {copiedKind === "csv" ? (
              <>
                <Check className="h-3 w-3 text-emerald" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> CSV
              </>
            )}
          </button>
        </div>
      </header>

      <div className="max-h-[320px] overflow-auto">
        <table className="w-full min-w-max border-collapse text-left text-xs">
          <thead className="sticky top-0 bg-background-elevated/95 backdrop-blur">
            <tr>
              {columns.map((col) => (
                <th
                  key={col}
                  className="border-b border-border px-3 py-2 font-display text-[11px] font-semibold uppercase tracking-wider text-subtle"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, i) => (
              <tr
                key={i}
                className="border-b border-border/60 transition-colors last:border-b-0 hover:bg-surface/40"
              >
                {columns.map((col) => {
                  const value = row[col];
                  return (
                    <td
                      key={col}
                      className={cn(
                        "px-3 py-2 font-mono text-[11.5px] tabular-nums",
                        isNullish(value) ? "text-subtle italic" : "text-foreground/90",
                      )}
                    >
                      {formatCell(value)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
