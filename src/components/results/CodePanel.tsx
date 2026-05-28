"use client";

import * as React from "react";
import { Check, ChevronDown, Code2, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodePanelProps {
  code?: string;
  language?: string;
  title?: string;
  defaultOpen?: boolean;
  note?: string;
}

export function CodePanel({
  code,
  language = "python",
  title = "Generated Python",
  defaultOpen = false,
  note,
}: CodePanelProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);
  const [copied, setCopied] = React.useState(false);

  const lines = React.useMemo(() => (code ?? "").split("\n"), [code]);

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore — clipboard may be unavailable */
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-background-elevated/60">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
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
          {note ? (
            <p className="border-b border-border bg-surface/40 px-4 py-2 text-[11px] italic text-muted">
              {note}
            </p>
          ) : null}
          {code ? (
            <pre className="m-0 max-h-[360px] overflow-auto px-0 py-2 font-mono text-[12px] leading-[1.55]">
              <code className="block">
                {lines.map((line, i) => (
                  <div key={i} className="flex">
                    <span className="select-none border-r border-border/60 pr-3 pl-4 text-right text-subtle/70 tabular-nums" style={{ minWidth: "3.25rem" }}>
                      {i + 1}
                    </span>
                    <span className="whitespace-pre px-4 text-foreground/90">
                      {line.length === 0 ? " " : line}
                    </span>
                  </div>
                ))}
              </code>
            </pre>
          ) : (
            <p className="px-4 py-3 text-xs text-subtle">
              No code generated yet. Phase 4 will produce real Python here.
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}
