"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, FlaskConical, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PyodideStatus } from "@/hooks/usePyodide";

interface SandboxStatusProps {
  status: PyodideStatus;
  progressMessage?: string | null;
  error?: string | null;
  hasDataset?: boolean;
  className?: string;
}

interface StatusMeta {
  tone: "idle" | "loading" | "ready" | "error";
  label: string;
  detail: string;
}

function describe(
  status: PyodideStatus,
  hasDataset: boolean,
  progressMessage?: string | null,
  error?: string | null,
): StatusMeta {
  if (status === "error" || status === "timeout") {
    return {
      tone: "error",
      label: status === "timeout" ? "Sandbox timed out" : "Sandbox error",
      detail: error ?? "Refresh the page and try again.",
    };
  }
  if (status === "initializing") {
    return {
      tone: "loading",
      label: "Initializing Python sandbox",
      detail: progressMessage ?? "Loading the Pyodide runtime in a web worker.",
    };
  }
  if (status === "loading_dataset") {
    return {
      tone: "loading",
      label: "Loading dataset into sandbox",
      detail: progressMessage ?? "Streaming the CSV into the Python worker.",
    };
  }
  if (status === "executing") {
    return {
      tone: "loading",
      label: "Running Python analysis",
      detail: progressMessage ?? "Executing the generated code on your dataset.",
    };
  }
  if (status === "success") {
    return {
      tone: "ready",
      label: "Execution complete",
      detail: "Sandbox is idle and ready for the next question.",
    };
  }
  if (status === "ready" && !hasDataset) {
    return {
      tone: "loading",
      label: "Python sandbox ready",
      detail: "Waiting to load your dataset into the worker.",
    };
  }
  if (status === "ready" || status === "dataset_loaded") {
    return {
      tone: "ready",
      label: "Sandbox ready",
      detail: "pandas + numpy + plotly are loaded. Ask a question to run code.",
    };
  }
  return {
    tone: "idle",
    label: "Sandbox idle",
    detail: "The Python sandbox will start when you upload a dataset.",
  };
}

export function SandboxStatus({
  status,
  progressMessage,
  error,
  hasDataset = false,
  className,
}: SandboxStatusProps) {
  const meta = describe(status, hasDataset, progressMessage, error);

  const toneClass: Record<StatusMeta["tone"], string> = {
    idle: "border-border bg-surface/40 text-muted",
    loading: "border-cyan/30 bg-cyan/[0.07] text-cyan",
    ready: "border-emerald/30 bg-emerald/[0.07] text-emerald",
    error: "border-rose/40 bg-rose/[0.08] text-rose",
  };
  const Icon =
    meta.tone === "loading"
      ? Loader2
      : meta.tone === "ready"
        ? CheckCircle2
        : meta.tone === "error"
          ? AlertTriangle
          : FlaskConical;

  return (
    <section
      className={cn(
        "flex flex-col gap-3 rounded-2xl border bg-background-elevated/40 px-4 py-3 sm:flex-row sm:items-center sm:gap-4",
        toneClass[meta.tone],
        className,
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
          meta.tone === "loading" && "bg-cyan/12",
          meta.tone === "ready" && "bg-emerald/12",
          meta.tone === "error" && "bg-rose/12",
          meta.tone === "idle" && "bg-surface/60",
        )}
      >
        <Icon
          className={cn(
            "h-4 w-4",
            meta.tone === "loading" && "animate-spin",
          )}
        />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-semibold text-foreground">
            {meta.label}
          </span>
          <span className="rounded-full border border-border bg-surface/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-subtle">
            Browser sandbox
          </span>
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{meta.detail}</p>
      </div>
    </section>
  );
}
