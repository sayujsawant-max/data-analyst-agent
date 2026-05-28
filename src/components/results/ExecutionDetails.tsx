"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Loader2,
  ShieldAlert,
  Terminal,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AnalysisDraft, ExecutionStatus } from "@/types/analysis";

interface ExecutionDetailsProps {
  draft: AnalysisDraft;
  className?: string;
  defaultOpen?: boolean;
}

interface Pill {
  label: string;
  className: string;
  Icon: React.ComponentType<{ className?: string }>;
  spin?: boolean;
}

function statusPill(status: ExecutionStatus | undefined): Pill {
  if (status === "running" || status === "queued") {
    return {
      label: status === "queued" ? "Queued" : "Executing",
      className: "border-cyan/30 bg-cyan/10 text-cyan",
      Icon: Loader2,
      spin: true,
    };
  }
  if (status === "success") {
    return {
      label: "Executed successfully",
      className: "border-emerald/30 bg-emerald/10 text-emerald",
      Icon: CheckCircle2,
    };
  }
  if (status === "timeout") {
    return {
      label: "Timed out",
      className: "border-amber/40 bg-amber/10 text-amber",
      Icon: Timer,
    };
  }
  if (status === "blocked") {
    return {
      label: "Blocked by safety check",
      className: "border-rose/40 bg-rose/10 text-rose",
      Icon: ShieldAlert,
    };
  }
  if (status === "error") {
    return {
      label: "Execution failed",
      className: "border-rose/40 bg-rose/10 text-rose",
      Icon: AlertTriangle,
    };
  }
  return {
    label: "Idle",
    className: "border-border bg-surface/40 text-muted",
    Icon: Terminal,
  };
}

export function ExecutionDetails({
  draft,
  className,
  defaultOpen = false,
}: ExecutionDetailsProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const pill = statusPill(draft.executionStatus);
  const hasStdout = !!draft.stdout?.trim();
  const hasStderr = !!draft.stderr?.trim();
  const hasError = !!draft.executionError?.trim();
  const hasAnyDetail = hasStdout || hasStderr || hasError;

  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-background-elevated/40",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface/40"
        aria-expanded={open}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Terminal className="h-4 w-4 text-subtle" />
          <span className="font-display text-sm font-semibold text-foreground">
            Execution details
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider",
              pill.className,
            )}
          >
            <pill.Icon className={cn("h-3 w-3", pill.spin && "animate-spin")} />
            {pill.label}
          </span>
          {draft.executionTimeMs !== undefined ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface/60 px-2 py-0.5 text-[10px] uppercase tracking-wider text-subtle">
              <Timer className="h-3 w-3" /> {draft.executionTimeMs} ms
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface/60 px-2 py-0.5 text-[10px] uppercase tracking-wider text-subtle">
            Browser sandbox
          </span>
        </div>
        <ChevronDown
          className={cn("h-4 w-4 text-subtle transition-transform", open && "rotate-180")}
        />
      </button>

      {open ? (
        <div className="flex flex-col gap-3 border-t border-border px-4 py-3">
          {!hasAnyDetail ? (
            <p className="text-xs leading-relaxed text-muted">
              No additional output. The generated code ran cleanly in the Pyodide sandbox.
            </p>
          ) : null}

          {hasError ? (
            <div>
              <div className="font-display text-[10px] font-semibold uppercase tracking-wider text-rose">
                Error
              </div>
              <pre className="m-0 mt-1 max-h-40 overflow-auto rounded-md border border-rose/30 bg-rose/[0.05] p-2 font-mono text-[11px] leading-relaxed text-rose/90">
                {draft.executionError}
              </pre>
            </div>
          ) : null}

          {hasStdout ? (
            <div>
              <div className="font-display text-[10px] font-semibold uppercase tracking-wider text-subtle">
                stdout
              </div>
              <pre className="m-0 mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-background/60 p-2 font-mono text-[11px] leading-relaxed text-foreground/85">
                {draft.stdout}
              </pre>
            </div>
          ) : null}

          {hasStderr ? (
            <div>
              <div className="font-display text-[10px] font-semibold uppercase tracking-wider text-subtle">
                stderr
              </div>
              <pre className="m-0 mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-background/60 p-2 font-mono text-[11px] leading-relaxed text-rose/85">
                {draft.stderr}
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
