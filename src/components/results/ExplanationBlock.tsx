"use client";

import * as React from "react";
import { Check, Copy, Sparkles, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AnalysisDraft } from "@/types/analysis";

interface ExplanationBlockProps {
  draft: AnalysisDraft;
  className?: string;
}

// Picks the best answer text to show prominently.
// Priority: sandbox-computed answer > Claude key insight > fallback line.
function pickAnswer(draft: AnalysisDraft): {
  answer: string;
  source: "sandbox" | "agent" | "fallback";
} {
  const executed = draft.executionStatus === "success";
  const sandboxAnswer = draft.executionResult?.answer?.trim();
  if (executed && sandboxAnswer) return { answer: sandboxAnswer, source: "sandbox" };
  if (draft.keyInsight?.trim()) return { answer: draft.keyInsight.trim(), source: "agent" };
  if (executed) {
    return {
      answer: "The analysis ran but did not produce a written summary. See the table or chart below.",
      source: "fallback",
    };
  }
  return {
    answer: "No answer was produced for this question.",
    source: "fallback",
  };
}

export function ExplanationBlock({ draft, className }: ExplanationBlockProps) {
  const [copied, setCopied] = React.useState(false);
  const { answer, source } = pickAnswer(draft);
  const showSecondaryInsight =
    source === "sandbox" &&
    draft.keyInsight &&
    draft.keyInsight.trim().length > 0 &&
    draft.keyInsight.trim() !== answer;

  const handleCopy = async () => {
    try {
      const lines = [`Answer: ${answer}`];
      if (showSecondaryInsight) lines.push(`Key insight: ${draft.keyInsight}`);
      if (draft.explanation) lines.push(`How: ${draft.explanation}`);
      await navigator.clipboard.writeText(lines.join("\n\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard may be unavailable */
    }
  };

  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <div className="rounded-xl border border-accent/30 bg-accent/[0.08] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span className="font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
              Answer
            </span>
            {source === "sandbox" && draft.executionTimeMs !== undefined ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald/30 bg-emerald/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-emerald">
                <Timer className="h-3 w-3" /> {draft.executionTimeMs} ms
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy the answer"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface/70 px-2 text-[11px] font-medium text-muted hover:border-accent/40 hover:text-foreground"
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
        <p className="mt-2 text-sm leading-relaxed text-foreground">{answer}</p>
      </div>

      {showSecondaryInsight ? (
        <div className="rounded-xl border border-border bg-background-elevated/40 px-4 py-3">
          <div className="font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">
            Key insight
          </div>
          <p className="mt-1 text-sm leading-relaxed text-foreground/90">{draft.keyInsight}</p>
        </div>
      ) : null}

      {draft.explanation ? (
        <div className="rounded-xl border border-border bg-background-elevated/40 px-4 py-3">
          <div className="font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">
            How it was calculated
          </div>
          <p className="mt-1 text-sm leading-relaxed text-foreground/80">{draft.explanation}</p>
        </div>
      ) : null}
    </section>
  );
}
