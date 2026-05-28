"use client";

import * as React from "react";
import { Sigma } from "lucide-react";
import { cn } from "@/lib/utils";

interface SummaryStatsProps {
  stats: Record<string, unknown> | undefined;
  className?: string;
  maxItems?: number;
}

const MAX_VALUE_CHARS = 64;

function formatValue(value: unknown): { display: string; tone: "default" | "muted" | "code" } {
  if (value === null || value === undefined) {
    return { display: "—", tone: "muted" };
  }
  if (typeof value === "boolean") {
    return { display: value ? "true" : "false", tone: "default" };
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return { display: "—", tone: "muted" };
    if (Number.isInteger(value)) {
      return { display: value.toLocaleString(), tone: "default" };
    }
    return {
      display: value.toLocaleString(undefined, { maximumFractionDigits: 4 }),
      tone: "default",
    };
  }
  if (typeof value === "string") {
    if (value.length > MAX_VALUE_CHARS) {
      return { display: value.slice(0, MAX_VALUE_CHARS - 1) + "…", tone: "default" };
    }
    return { display: value, tone: "default" };
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return { display: "[]", tone: "muted" };
    if (value.length <= 4 && value.every((v) => typeof v !== "object" || v === null)) {
      return { display: value.map((v) => String(v)).join(", "), tone: "default" };
    }
    return { display: `${value.length} items`, tone: "muted" };
  }
  if (typeof value === "object") {
    try {
      const str = JSON.stringify(value);
      if (str.length > MAX_VALUE_CHARS) {
        return { display: str.slice(0, MAX_VALUE_CHARS - 1) + "…", tone: "code" };
      }
      return { display: str, tone: "code" };
    } catch {
      return { display: String(value), tone: "code" };
    }
  }
  return { display: String(value), tone: "default" };
}

function humanize(key: string): string {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

export function SummaryStats({ stats, className, maxItems = 8 }: SummaryStatsProps) {
  const entries = React.useMemo(() => {
    if (!stats || typeof stats !== "object") return [] as Array<[string, unknown]>;
    return Object.entries(stats).slice(0, maxItems);
  }, [stats, maxItems]);

  if (entries.length === 0) return null;

  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-background-elevated/45",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sigma className="h-4 w-4 text-violet" />
          <span className="font-display text-sm font-semibold text-foreground">
            Summary stats
          </span>
        </div>
        <span className="text-[11px] text-subtle">
          {entries.length} {entries.length === 1 ? "metric" : "metrics"}
        </span>
      </header>
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-4">
        {entries.map(([key, value]) => {
          const { display, tone } = formatValue(value);
          return (
            <div
              key={key}
              className="flex flex-col gap-1 rounded-lg border border-border/70 bg-surface/40 px-3 py-2"
            >
              <span className="font-display text-[10px] font-semibold uppercase tracking-wider text-subtle">
                {humanize(key)}
              </span>
              <span
                className={cn(
                  "truncate font-display text-sm font-semibold tabular-nums",
                  tone === "muted" && "text-subtle italic",
                  tone === "code" && "font-mono text-[12px] text-foreground/85",
                  tone === "default" && "text-foreground",
                )}
                title={display}
              >
                {display}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
