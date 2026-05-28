"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PROGRESS_STEP_ORDER,
  STATUS_LABEL,
  type AnalysisStatus,
} from "@/types/analysis";

interface ProgressStepsProps {
  status: AnalysisStatus;
  className?: string;
}

const PIPELINE: AnalysisStatus[] = [
  "planning",
  "coding",
  "waiting_for_execution",
  "executing",
  "rendering",
];

export function ProgressSteps({ status, className }: ProgressStepsProps) {
  const completedIndex = (() => {
    if (status === "complete") return PIPELINE.length;
    if (status === "error" || status === "idle") return -1;
    const idx = PROGRESS_STEP_ORDER.indexOf(status);
    return idx === -1 ? -1 : idx;
  })();

  return (
    <ol className={cn("flex flex-col gap-1.5", className)}>
      {PIPELINE.map((step, i) => {
        const isComplete = completedIndex > i || status === "complete";
        const isActive = completedIndex === i && status !== "complete";
        const isPending = !isComplete && !isActive;

        return (
          <li key={step} className="flex items-center gap-2.5">
            <div
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                isComplete && "border-emerald/50 bg-emerald/15 text-emerald",
                isActive && "border-accent/60 bg-accent/15 text-accent",
                isPending && "border-border bg-surface/40 text-subtle",
              )}
            >
              {isComplete ? (
                <Check className="h-3 w-3" />
              ) : isActive ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <span className="text-[10px] font-semibold">{i + 1}</span>
              )}
            </div>
            <span
              className={cn(
                "text-xs",
                isComplete && "text-foreground",
                isActive && "text-foreground",
                isPending && "text-subtle",
              )}
            >
              {STATUS_LABEL[step]}
            </span>
            {isActive ? (
              <motion.span
                aria-hidden
                className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-accent"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
