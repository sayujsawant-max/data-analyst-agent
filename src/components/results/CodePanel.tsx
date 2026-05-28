"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  ShieldAlert,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExecutionStatus } from "@/types/analysis";

interface CodePanelProps {
  code?: string;
  language?: string;
  title?: string;
  defaultOpen?: boolean;
  note?: string;
  executionStatus?: ExecutionStatus;
  executionTimeMs?: number;
  className?: string;
}

interface StatusPill {
  label: string;
  className: string;
  Icon: React.ComponentType<{ className?: string }>;
}

function executionPill(status?: ExecutionStatus): StatusPill | null {
  switch (status) {
    case "success":
      return {
        label: "Executed successfully",
        className: "border-emerald/30 bg-emerald/10 text-emerald",
        Icon: CheckCircle2,
      };
    case "timeout":
      return {
        label: "Timed out",
        className: "border-amber/40 bg-amber/10 text-amber",
        Icon: Timer,
      };
    case "blocked":
      return {
        label: "Blocked by safety check",
        className: "border-rose/40 bg-rose/10 text-rose",
        Icon: ShieldAlert,
      };
    case "error":
      return {
        label: "Failed at runtime",
        className: "border-rose/40 bg-rose/10 text-rose",
        Icon: AlertTriangle,
      };
    case "running":
    case "queued":
      return {
        label: status === "queued" ? "Queued" : "Running",
        className: "border-cyan/30 bg-cyan/10 text-cyan",
        Icon: Code2,
      };
    default:
      return null;
  }
}

export function CodePanel({
  code,
  language = "python",
  title = "Generated Python",
  defaultOpen = false,
  note,
  executionStatus,
  executionTimeMs,
  className,
}: CodePanelProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);
  const [copied, setCopied] = React.useState(false);

  const lines = React.useMemo(() => (code ?? "").split("\n"), [code]);
  const pill = executionPill(executionStatus);

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard may be unavailable */
    }
  };

  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-background-elevated/55",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex items-center gap-2 text-left"
          aria-expanded={isOpen}
        >
          <Code2 className="h-4 w-4 text-violet" />
          <span className="font-display text-sm font-semibold text-foreground">{title}</span>
          <span className="rounded-md border border-border bg-surface/60 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-subtle">
            {language}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald/25 bg-emerald/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-emerald">
            <ShieldCheck className="h-3 w-3" /> Sandbox
          </span>
          {pill ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider",
                pill.className,
              )}
            >
              <pill.Icon className="h-3 w-3" />
              {pill.label}
            </span>
          ) : null}
          {executionTimeMs !== undefined ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface/60 px-2 py-0.5 text-[10px] uppercase tracking-wider text-subtle">
              <Timer className="h-3 w-3" /> {executionTimeMs} ms
            </span>
          ) : null}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-subtle transition-transform",
              isOpen && "rotate-180",
            )}
          />
        </button>
        <button
          type="button"
          onClick={handleCopy}
          disabled={!code}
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
              <Copy className="h-3 w-3" /> Copy
            </>
          )}
        </button>
      </div>

      {isOpen ? (
        <div className="border-t border-border bg-background/60">
          <p className="border-b border-border/70 bg-surface/40 px-4 py-2 text-[11px] italic leading-relaxed text-muted">
            {note ?? "This code ran inside your browser sandbox — Python never executes on the server."}
          </p>
          {code ? (
            <pre className="m-0 max-h-[360px] overflow-auto px-0 py-2 font-mono text-[12px] leading-[1.55]">
              <code className="block">
                {lines.map((line, i) => (
                  <div key={i} className="flex">
                    <span
                      className="select-none border-r border-border/60 pr-3 pl-4 text-right text-subtle/70 tabular-nums"
                      style={{ minWidth: "3.25rem" }}
                    >
                      {i + 1}
                    </span>
                    <span className="whitespace-pre px-4 text-foreground/90">
                      {line.length === 0 ? " " : line}
                    </span>
                  </div>
                ))}
              </code>
            </pre>
          ) : (
            <p className="px-4 py-3 text-xs text-subtle">
              No code was generated for this question.
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}
