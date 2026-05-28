import * as React from "react";
import { cn } from "@/lib/utils";
import type { ColumnType } from "@/types/dataset";

type Tone = "default" | "accent" | "cyan" | "amber" | "emerald" | "rose" | "violet" | "muted";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

const tones: Record<Tone, string> = {
  default: "bg-surface text-foreground border-border",
  accent: "bg-accent/12 text-[#a5b4fc] border-accent/30",
  cyan: "bg-cyan/12 text-[#67e8f9] border-cyan/30",
  amber: "bg-amber/12 text-[#fbbf24] border-amber/30",
  emerald: "bg-emerald/12 text-[#34d399] border-emerald/30",
  rose: "bg-rose/12 text-[#fca5a5] border-rose/30",
  violet: "bg-violet/12 text-[#c4b5fd] border-violet/30",
  muted: "bg-surface text-muted border-border",
};

export function Badge({ className, tone = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

const TYPE_TONE: Record<ColumnType, Tone> = {
  number: "accent",
  string: "cyan",
  date: "amber",
  boolean: "emerald",
  unknown: "muted",
};

const TYPE_LABEL: Record<ColumnType, string> = {
  number: "Number",
  string: "Text",
  date: "Date",
  boolean: "Bool",
  unknown: "?",
};

export function TypeBadge({ type, className }: { type: ColumnType; className?: string }) {
  return (
    <Badge tone={TYPE_TONE[type]} className={className}>
      {TYPE_LABEL[type]}
    </Badge>
  );
}
