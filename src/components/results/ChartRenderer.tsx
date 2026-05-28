"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { PlotParams } from "react-plotly.js";
import { normalizePlotlyChart } from "@/lib/plotly/normalizeChart";
import {
  DATAPILOT_CONFIG_DEFAULTS,
  DATAPILOT_LAYOUT_DEFAULTS,
  mergeLayout,
} from "@/lib/plotly/theme";
import { cn } from "@/lib/utils";

// We use react-plotly.js's factory pattern with the prebuilt `plotly.js-dist-min`
// bundle. The default `plotly.js` package's source-tree exports pull in CJS
// modules (buffer/, glslify) that Turbopack can't resolve. The dist-min bundle
// is one self-contained file, so SSR-disabled dynamic import is enough.
const Plot = dynamic<PlotParams>(
  async () => {
    const [{ default: createPlotlyComponent }, { default: Plotly }] = await Promise.all([
      import("react-plotly.js/factory"),
      import("plotly.js-dist-min"),
    ]);
    return createPlotlyComponent(Plotly);
  },
  { ssr: false, loading: () => <ChartLoading /> },
);

interface ChartRendererProps {
  chart: unknown;
  className?: string;
  height?: number;
  onError?: (message: string) => void;
  onInitialized?: (graphDiv: HTMLElement) => void;
}

export function ChartRenderer({
  chart,
  className,
  height = 320,
  onError,
  onInitialized,
}: ChartRendererProps) {
  const normalized = React.useMemo(() => normalizePlotlyChart(chart), [chart]);
  const layout = React.useMemo(
    () => mergeLayout(normalized.layout, DATAPILOT_LAYOUT_DEFAULTS),
    [normalized.layout],
  );

  const [renderError, setRenderError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!normalized.isValid && normalized.error && onError) {
      onError(normalized.error);
    }
  }, [normalized.isValid, normalized.error, onError]);

  if (!normalized.isValid) {
    return (
      <ChartError
        className={className}
        height={height}
        message={normalized.error ?? "The chart payload could not be rendered."}
      />
    );
  }

  if (renderError) {
    return <ChartError className={className} height={height} message={renderError} />;
  }

  return (
    <div className={cn("relative w-full", className)} style={{ minHeight: height }}>
      <Plot
        data={normalized.data}
        layout={layout}
        frames={normalized.frames}
        config={DATAPILOT_CONFIG_DEFAULTS}
        useResizeHandler
        style={{ width: "100%", height: `${height}px` }}
        onInitialized={(_, gd) => onInitialized?.(gd)}
        onError={(err) =>
          setRenderError(
            err instanceof Error ? err.message : "Plotly failed to render the chart.",
          )
        }
      />
    </div>
  );
}

function ChartLoading() {
  return (
    <div
      className="flex h-[320px] w-full items-center justify-center rounded-lg bg-background-elevated/40 text-muted"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-xs">Rendering chart…</span>
      </div>
    </div>
  );
}

interface ChartErrorProps {
  message: string;
  className?: string;
  height?: number;
}

function ChartError({ message, className, height = 320 }: ChartErrorProps) {
  return (
    <div
      className={cn(
        "flex w-full items-center justify-center rounded-lg border border-rose/25 bg-rose/[0.05] p-6 text-rose",
        className,
      )}
      style={{ minHeight: height }}
    >
      <div className="flex max-w-sm flex-col items-center gap-2 text-center">
        <AlertTriangle className="h-5 w-5" />
        <p className="font-display text-sm font-semibold">Chart could not be rendered</p>
        <p className="text-xs leading-relaxed text-rose/85">{message}</p>
      </div>
    </div>
  );
}
