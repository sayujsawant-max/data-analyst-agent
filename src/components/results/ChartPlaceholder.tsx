"use client";

import * as React from "react";
import { BarChart3, LineChart, PieChart, ScatterChart, Sparkles, Table2 } from "lucide-react";
import type { ChartType } from "@/types/analysis";
import { cn } from "@/lib/utils";

interface ChartPlaceholderProps {
  chartType?: ChartType;
  label?: string;
  className?: string;
}

function ChartIcon({ chartType, className }: { chartType?: ChartType; className?: string }) {
  switch (chartType) {
    case "line":
      return <LineChart className={className} />;
    case "scatter":
      return <ScatterChart className={className} />;
    case "pie":
      return <PieChart className={className} />;
    case "table":
      return <Table2 className={className} />;
    case "histogram":
    case "bar":
    case "box":
    case "heatmap":
    default:
      return <BarChart3 className={className} />;
  }
}

export function ChartPlaceholder({
  chartType,
  label,
  className,
}: ChartPlaceholderProps) {
  const title =
    label ??
    (chartType === "table"
      ? "Table preview"
      : chartType
        ? `${chartType[0].toUpperCase()}${chartType.slice(1)} chart preview`
        : "Chart preview");

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-background-elevated/40",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ChartIcon chartType={chartType} className="h-4 w-4 text-cyan" />
          <span className="font-display text-sm font-semibold text-foreground">
            {title}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-violet/30 bg-violet/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-violet">
          <Sparkles className="h-3 w-3" /> Phase 6 preview
        </span>
      </div>

      <div className="relative h-[260px] w-full">
        <div className="absolute inset-0 grid-pattern" aria-hidden />

        {/* Faux axes */}
        <div
          className="absolute inset-x-6 bottom-6 top-6 border-b border-l border-border/80"
          aria-hidden
        />
        {/* Faux bars / line shimmer */}
        <FauxChartArt chartType={chartType} />

        <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-background via-background/60 to-transparent px-6 pb-6 text-center">
          <div className="max-w-sm">
            <p className="font-display text-sm font-semibold text-foreground">
              Chart rendering connects after sandbox execution.
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Phase 5 wires up a Pyodide sandbox; Phase 6 wires up Plotly rendering. This card
              becomes the live chart with zero layout shift.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FauxChartArt({ chartType }: { chartType?: ChartType }) {
  if (chartType === "line" || chartType === "scatter") {
    return (
      <svg
        className="absolute inset-x-6 bottom-6 top-10 h-[calc(100%-4rem)] w-[calc(100%-3rem)] opacity-70"
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        aria-hidden
      >
        <defs>
          <linearGradient id="line-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <polyline
          fill="none"
          stroke="url(#line-grad)"
          strokeWidth="0.8"
          points="0,30 12,24 25,28 38,18 50,22 62,14 74,18 86,8 100,12"
        />
        {chartType === "scatter"
          ? [
              [10, 28],
              [22, 24],
              [34, 18],
              [46, 22],
              [58, 16],
              [70, 14],
              [82, 10],
              [94, 12],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="1.2" fill="#a5b4fc" />
            ))
          : null}
      </svg>
    );
  }

  if (chartType === "pie") {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="h-32 w-32 rounded-full opacity-70"
          style={{
            background:
              "conic-gradient(#6366f1 0% 36%, #06b6d4 36% 60%, #8b5cf6 60% 80%, #10b981 80% 92%, #f59e0b 92% 100%)",
          }}
        />
      </div>
    );
  }

  // Bar-like default
  const heights = [40, 65, 30, 80, 55, 70, 45];
  return (
    <div className="absolute inset-x-10 bottom-10 top-12 flex items-end justify-between gap-2 opacity-70">
      {heights.map((h, i) => (
        <div
          key={i}
          className="w-full flex-1 rounded-t-sm bg-gradient-to-t from-accent/30 to-cyan/40"
          style={{ height: `${h}%` }}
        />
      ))}
    </div>
  );
}
