"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Loader2,
  ShieldAlert,
  Sparkles,
  Timer,
} from "lucide-react";
import { AnalysisPlanPanel } from "@/components/results/AnalysisPlanPanel";
import { ChartCard } from "@/components/results/ChartCard";
import { CodePanel } from "@/components/results/CodePanel";
import { ExecutionDetails } from "@/components/results/ExecutionDetails";
import { ExplanationBlock } from "@/components/results/ExplanationBlock";
import { RegenerateBar } from "@/components/results/RegenerateBar";
import { ResultTable } from "@/components/results/ResultTable";
import { SummaryStats } from "@/components/results/SummaryStats";
import { ProgressSteps } from "@/components/chat/ProgressSteps";
import { normalizePlotlyChart } from "@/lib/plotly/normalizeChart";
import { cn } from "@/lib/utils";
import type { AnalysisDraft, ExecutionStatus } from "@/types/analysis";

interface AgentMessageProps {
  draft: AnalysisDraft;
  onRegenerate: () => void;
  onEdit: () => void;
  isSubmitting?: boolean;
}

export function AgentMessage({
  draft,
  onRegenerate,
  onEdit,
  isSubmitting,
}: AgentMessageProps) {
  const isRunning =
    draft.status !== "complete" && draft.status !== "error" && draft.status !== "idle";
  const isError = draft.status === "error";
  const isComplete = draft.status === "complete";
  const executionStatus = draft.executionStatus;
  const executionFailed =
    executionStatus === "error" ||
    executionStatus === "timeout" ||
    executionStatus === "blocked";
  const executionSucceeded = executionStatus === "success";

  const chart = draft.executionResult?.chart;
  const normalizedChart = React.useMemo(
    () => (chart !== undefined && chart !== null ? normalizePlotlyChart(chart) : null),
    [chart],
  );
  const hasValidChart = !!normalizedChart?.isValid;
  const hasMalformedChart =
    !!normalizedChart && !normalizedChart.isValid && chart !== undefined && chart !== null;
  const hasTable =
    Array.isArray(draft.executionResult?.table) &&
    (draft.executionResult?.table?.length ?? 0) > 0;
  const hasSummaryStats =
    !!draft.executionResult?.summaryStats &&
    typeof draft.executionResult.summaryStats === "object" &&
    Object.keys(draft.executionResult.summaryStats).length > 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="overflow-hidden rounded-2xl border border-border bg-surface/70 shadow-[0_24px_48px_-24px_rgba(8,8,16,0.7)]"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background-elevated/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-cyan/15 text-cyan">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <span className="font-display text-sm font-semibold text-foreground">
            DataPilot analyst
          </span>
          {draft.isMock ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber/30 bg-amber/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber">
              <FlaskConical className="h-3 w-3" /> Mock preview
            </span>
          ) : null}
          {executionStatus ? <ExecutionBadge status={executionStatus} /> : null}
        </div>
        <span className="text-[11px] text-subtle">
          {isComplete ? "Analyst report" : isError ? "Failed" : "Working…"}
        </span>
      </header>

      <div className="flex flex-col gap-4 px-4 py-4">
        {isRunning ? (
          <div className="rounded-xl border border-border bg-background-elevated/60 px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-display text-xs font-semibold uppercase tracking-wider text-subtle">
                Pipeline
              </span>
              <span className="text-[11px] text-muted">
                {draft.isMock
                  ? "Local mock pipeline."
                  : draft.status === "executing"
                    ? "Running generated code in the Pyodide sandbox."
                    : draft.status === "rendering"
                      ? "Rendering the Plotly chart."
                      : "Claude is planning and writing code."}
              </span>
            </div>
            <ProgressSteps status={draft.status} />
          </div>
        ) : null}

        {isError ? (
          <div className="flex items-start gap-2 rounded-xl border border-rose/30 bg-rose/[0.08] px-3 py-2.5 text-sm text-rose">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-semibold">Something went wrong.</div>
              <p className="text-xs leading-relaxed">
                {draft.error ?? "Unknown error. Try regenerating."}
              </p>
            </div>
          </div>
        ) : null}

        {executionFailed ? <ExecutionErrorPanel draft={draft} /> : null}

        {/* Final analyst output, top-down: Answer → Chart → Stats → Table → Plan → Code → Details */}

        {isComplete ? <ExplanationBlock draft={draft} /> : null}

        {isComplete && executionSucceeded && hasValidChart ? (
          <ChartCard chart={chart} chartType={draft.plan?.chartType} />
        ) : isComplete && executionSucceeded && !hasValidChart && hasMalformedChart ? (
          <MalformedChartNotice
            message={
              normalizedChart?.error ??
              "The chart JSON was generated but could not be rendered."
            }
            chart={chart}
          />
        ) : isComplete && executionSucceeded && !chart ? (
          <NoChartNotice />
        ) : null}

        {isComplete && executionSucceeded && hasSummaryStats ? (
          <SummaryStats stats={draft.executionResult?.summaryStats} />
        ) : null}

        {isComplete && executionSucceeded && hasTable ? (
          <ResultTable rows={draft.executionResult!.table!} />
        ) : null}

        {draft.plan ? <AnalysisPlanPanel plan={draft.plan} defaultOpen={false} /> : null}

        {draft.pythonCode ? (
          <CodePanel
            code={draft.pythonCode}
            executionStatus={executionStatus}
            executionTimeMs={draft.executionTimeMs}
            note={
              draft.isMock
                ? "Mock preview — set ANTHROPIC_API_KEY in .env.local for Claude-generated code."
                : "This code ran inside your browser sandbox — Python never executes on the server."
            }
          />
        ) : null}

        {isComplete ? <ExecutionDetails draft={draft} /> : null}
      </div>

      {isComplete ? (
        <RegenerateBar
          onRegenerate={onRegenerate}
          onEdit={onEdit}
          copyText={
            draft.executionResult?.answer ??
            draft.keyInsight ??
            draft.explanation
          }
          disabled={isSubmitting}
        />
      ) : null}
    </motion.article>
  );
}

function ExecutionBadge({ status }: { status: ExecutionStatus }) {
  if (status === "running" || status === "queued") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-cyan/30 bg-cyan/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-cyan">
        <Loader2 className="h-3 w-3 animate-spin" />
        {status === "queued" ? "Queued" : "Executing"}
      </span>
    );
  }
  if (status === "success") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald/30 bg-emerald/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-emerald">
        <CheckCircle2 className="h-3 w-3" /> Executed
      </span>
    );
  }
  if (status === "timeout") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber/40 bg-amber/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber">
        <Timer className="h-3 w-3" /> Timed out
      </span>
    );
  }
  if (status === "blocked") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose/40 bg-rose/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-rose">
        <ShieldAlert className="h-3 w-3" /> Blocked
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose/40 bg-rose/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-rose">
        <AlertTriangle className="h-3 w-3" /> Execution failed
      </span>
    );
  }
  return null;
}

function friendlyExecError(draft: AnalysisDraft): {
  title: string;
  message: string;
} {
  if (draft.executionStatus === "timeout") {
    return {
      title: "The analysis took too long and was stopped.",
      message:
        "The sandbox was terminated after 15 seconds. Try a simpler question or a smaller dataset.",
    };
  }
  if (draft.executionStatus === "blocked") {
    return {
      title: "The generated code used a blocked Python feature for safety.",
      message:
        draft.executionError ??
        "The sandbox refused to run something potentially unsafe. Regenerate the analysis to try again.",
    };
  }
  return {
    title: "The generated code failed to execute.",
    message:
      draft.executionError ?? "An unexpected error occurred in the sandbox.",
  };
}

function ExecutionErrorPanel({ draft }: { draft: AnalysisDraft }) {
  const { title, message } = friendlyExecError(draft);
  const [showDetails, setShowDetails] = React.useState(false);
  return (
    <div className="rounded-xl border border-rose/30 bg-rose/[0.06] px-4 py-3 text-rose">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="flex-1">
          <div className="font-display text-sm font-semibold text-rose">{title}</div>
          <p className="mt-1 text-xs leading-relaxed text-rose/90">{message}</p>
          {draft.executionError ? (
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-rose/80 hover:text-rose"
            >
              <ChevronDown
                className={cn(
                  "h-3 w-3 transition-transform",
                  showDetails && "rotate-180",
                )}
              />
              {showDetails ? "Hide technical detail" : "Show technical detail"}
            </button>
          ) : null}
          {showDetails && draft.executionError ? (
            <pre className="mt-2 max-h-40 overflow-auto rounded-md border border-rose/30 bg-background/60 p-2 font-mono text-[11px] leading-relaxed text-rose/90">
              {draft.executionError}
            </pre>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function NoChartNotice() {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-background-elevated/40 px-4 py-3 text-xs text-muted">
      <Sparkles className="h-3.5 w-3.5 text-subtle" />
      The analysis completed, but no chart was needed for this answer.
    </div>
  );
}

function MalformedChartNotice({ message, chart }: { message: string; chart: unknown }) {
  const [open, setOpen] = React.useState(false);
  let preview = "";
  try {
    preview = JSON.stringify(chart, null, 2);
  } catch {
    preview = String(chart);
  }
  if (preview.length > 4000) preview = preview.slice(0, 4000) + "\n…";
  return (
    <section className="overflow-hidden rounded-xl border border-amber/30 bg-amber/[0.05]">
      <div className="flex items-start gap-2 px-4 py-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
        <div className="flex-1">
          <div className="font-display text-sm font-semibold text-amber">
            Chart could not be rendered.
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-amber/85">{message}</p>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-amber/80 hover:text-amber"
          >
            <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} />
            {open ? "Hide chart JSON" : "Inspect chart JSON"}
          </button>
        </div>
      </div>
      {open ? (
        <pre className="m-0 max-h-[260px] overflow-auto border-t border-amber/20 bg-background/60 px-4 py-3 font-mono text-[11px] leading-[1.55] text-foreground/85">
          {preview}
        </pre>
      ) : null}
    </section>
  );
}
