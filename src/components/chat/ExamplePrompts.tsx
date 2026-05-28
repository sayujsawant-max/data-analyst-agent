"use client";

import * as React from "react";
import { Lightbulb } from "lucide-react";
import { buildSmartExamples } from "@/lib/mockAnalysis";
import type { DatasetProfile } from "@/types/dataset";
import { cn } from "@/lib/utils";

interface ExamplePromptsProps {
  profile: DatasetProfile | null;
  disabled?: boolean;
  onPick: (question: string, options?: { submit?: boolean }) => void;
}

export function ExamplePrompts({ profile, disabled = false, onPick }: ExamplePromptsProps) {
  const examples = React.useMemo(() => buildSmartExamples(profile), [profile]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-subtle">
        <Lightbulb className="h-3 w-3 text-accent" />
        <span>Suggested prompts</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {examples.map((q) => (
          <button
            key={q}
            type="button"
            disabled={disabled}
            onClick={() => onPick(q, { submit: true })}
            onAuxClick={() => onPick(q, { submit: false })}
            className={cn(
              "rounded-full border border-border bg-surface/60 px-3 py-1.5 text-xs text-muted transition-all",
              "hover:border-accent/60 hover:bg-accent/[0.08] hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
              "disabled:cursor-not-allowed disabled:opacity-60",
            )}
            title="Click to ask · middle-click to copy into input"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
