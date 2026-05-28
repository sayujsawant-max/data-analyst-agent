"use client";

import * as React from "react";
import { ChevronDown, ListChecks } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import type { AnalysisPlan, ChartType } from "@/types/analysis";

interface AnalysisPlanPanelProps {
  plan?: AnalysisPlan;
  defaultOpen?: boolean;
}

const CHART_LABEL: Record<ChartType, string> = {
  bar: "Bar chart",
  line: "Line chart",
  scatter: "Scatter plot",
  histogram: "Histogram",
  pie: "Pie chart",
  heatmap: "Heatmap",
  box: "Box plot",
  table: "Table",
  none: "No chart",
};

export function AnalysisPlanPanel({ plan, defaultOpen = true }: AnalysisPlanPanelProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);
  if (!plan) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-background-elevated/50">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface/50"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-accent" />
          <span className="font-display text-sm font-semibold text-foreground">
            Analysis plan
          </span>
          <span className="text-xs text-subtle">{plan.steps.length} steps</span>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-subtle transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen ? (
        <div className="flex flex-col gap-3 border-t border-border px-4 py-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {plan.chartType ? (
              <Badge tone="accent">{CHART_LABEL[plan.chartType]}</Badge>
            ) : null}
            {plan.aggregation && plan.aggregation !== "none" ? (
              <Badge tone="cyan">agg: {plan.aggregation}</Badge>
            ) : null}
            {plan.xColumn ? <Badge tone="muted">x · {plan.xColumn}</Badge> : null}
            {plan.yColumn ? <Badge tone="muted">y · {plan.yColumn}</Badge> : null}
            {plan.colorBy ? <Badge tone="violet">color · {plan.colorBy}</Badge> : null}
          </div>

          <ol className="flex flex-col gap-2">
            {plan.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm text-foreground/90">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-surface/70 text-[10px] font-semibold text-subtle">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>

          {plan.reasoning ? (
            <div className="rounded-lg border border-border bg-surface/50 px-3 py-2 text-xs italic leading-relaxed text-muted">
              {plan.reasoning}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
