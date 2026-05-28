"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  Check,
  Copy,
  Download,
  LineChart,
  PieChart,
  ScatterChart,
  Sparkles,
  Table2,
} from "lucide-react";
import { ChartRenderer } from "@/components/results/ChartRenderer";
import { normalizePlotlyChart } from "@/lib/plotly/normalizeChart";
import { cn } from "@/lib/utils";
import type { ChartType } from "@/types/analysis";

interface ChartCardProps {
  chart: unknown;
  chartType?: ChartType;
  title?: string;
  className?: string;
  height?: number;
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
    default:
      return <BarChart3 className={className} />;
  }
}

const CHART_TYPE_LABEL: Record<string, string> = {
  bar: "Bar",
  line: "Line",
  scatter: "Scatter",
  histogram: "Histogram",
  pie: "Pie",
  heatmap: "Heatmap",
  box: "Box",
  table: "Table",
  none: "Chart",
};

export function ChartCard({
  chart,
  chartType,
  title,
  className,
  height = 340,
}: ChartCardProps) {
  const normalized = React.useMemo(() => normalizePlotlyChart(chart), [chart]);
  const [copied, setCopied] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  const gdRef = React.useRef<HTMLElement | null>(null);

  const layoutTitle = React.useMemo(() => {
    const layout = normalized.layout as Record<string, unknown> | undefined;
    if (!layout) return undefined;
    const t = layout.title;
    if (typeof t === "string") return t;
    if (t && typeof t === "object" && "text" in (t as Record<string, unknown>)) {
      const text = (t as Record<string, unknown>).text;
      return typeof text === "string" ? text : undefined;
    }
    return undefined;
  }, [normalized.layout]);

  const resolvedTitle = title ?? layoutTitle ?? "Generated chart";
  const typeLabel = chartType ? CHART_TYPE_LABEL[chartType] ?? null : null;

  const handleCopyJson = async () => {
    try {
      const payload = JSON.stringify(
        { data: normalized.data, layout: normalized.layout },
        null,
        2,
      );
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard may be unavailable */
    }
  };

  const handleDownloadPng = async () => {
    if (!gdRef.current) return;
    setDownloading(true);
    try {
      // Dynamic import keeps plotly out of the initial bundle. By the time
      // the user clicks, the chart itself has already pulled this in.
      const Plotly = (await import("plotly.js-dist-min")).default;
      await Plotly.downloadImage(gdRef.current, {
        format: "png",
        filename: "datapilot-chart",
        width: 1280,
        height: 720,
      });
    } catch {
      /* ignore — silently fall through */
    } finally {
      setDownloading(false);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-background-elevated/55 shadow-[0_18px_36px_-26px_rgba(8,8,16,0.65)]",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ChartIcon chartType={chartType} className="h-4 w-4 text-cyan" />
          <span className="font-display text-sm font-semibold text-foreground">
            {resolvedTitle}
          </span>
          {typeLabel ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-accent">
              <Sparkles className="h-3 w-3" /> {typeLabel}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyJson}
            disabled={!normalized.isValid}
            title="Copy the Plotly figure JSON"
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface/70 px-2 text-[11px] font-medium text-muted transition-colors",
              "hover:border-accent/50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            {copied ? (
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
            onClick={handleDownloadPng}
            disabled={!normalized.isValid || downloading}
            title="Download the chart as PNG"
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface/70 px-2 text-[11px] font-medium text-muted transition-colors",
              "hover:border-cyan/50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            <Download className="h-3 w-3" />
            {downloading ? "…" : "PNG"}
          </button>
        </div>
      </header>

      <div className="px-3 py-3">
        <ChartRenderer
          chart={chart}
          height={height}
          onInitialized={(gd) => {
            gdRef.current = gd;
          }}
        />
      </div>
    </motion.section>
  );
}
