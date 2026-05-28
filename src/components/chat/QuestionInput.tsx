"use client";

import * as React from "react";
import { Loader2, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const MAX_CHARS = 500;
const LINE_HEIGHT_PX = 22;
const MAX_LINES = 4;

interface QuestionInputProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  disabled?: boolean;
  isSubmitting?: boolean;
  datasetReady?: boolean;
  placeholder?: string;
}

export function QuestionInput({
  value,
  onChange,
  onSubmit,
  onCancel,
  disabled = false,
  isSubmitting = false,
  datasetReady = true,
  placeholder = "Ask anything about your dataset…",
}: QuestionInputProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxHeight = LINE_HEIGHT_PX * MAX_LINES + 16;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [value]);

  const trimmed = value.trim();
  const isEmpty = trimmed.length === 0;
  const overLimit = value.length > MAX_CHARS;
  const submitDisabled = disabled || isSubmitting || isEmpty || overLimit || !datasetReady;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!submitDisabled) onSubmit();
    }
  };

  const helperMessage = !datasetReady
    ? "Upload a CSV to unlock the analyst."
    : isSubmitting
      ? onCancel
        ? "Working on your question — click Cancel to stop."
        : "Working on your question — sit tight."
      : "Enter to send · Shift+Enter for newline";

  return (
    <div
      className={cn(
        "glass-strong rounded-2xl p-3 transition-all",
        !datasetReady && "opacity-70",
      )}
    >
      <div className="flex items-end gap-3 rounded-xl border border-border bg-background-elevated/80 px-3 py-2 focus-within:border-accent/60 focus-within:bg-background-elevated">
        <Sparkles className="mt-2 h-4 w-4 shrink-0 text-accent" aria-hidden />
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, MAX_CHARS + 50))}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={datasetReady ? placeholder : "Upload a CSV to ask questions…"}
          disabled={disabled || !datasetReady}
          aria-label="Ask a question about your dataset"
          className={cn(
            "flex-1 resize-none bg-transparent text-sm leading-[22px] text-foreground placeholder:text-subtle focus:outline-none disabled:cursor-not-allowed",
            "max-h-[104px]",
          )}
          style={{ height: LINE_HEIGHT_PX }}
        />
        {isSubmitting && onCancel ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={onCancel}
            aria-label="Cancel request"
            className="mb-0.5"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </Button>
        ) : (
          <Button
            size="sm"
            variant="primary"
            onClick={onSubmit}
            disabled={submitDisabled}
            aria-label="Send question"
            className="mb-0.5"
          >
            {isSubmitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            {isSubmitting ? "Analyzing" : "Analyze"}
          </Button>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 px-1">
        <p
          className={cn(
            "text-[11px]",
            !datasetReady ? "text-amber" : "text-subtle",
          )}
        >
          {helperMessage}
        </p>
        <span
          className={cn(
            "text-[11px] tabular-nums",
            overLimit ? "text-rose" : value.length > MAX_CHARS * 0.85 ? "text-amber" : "text-subtle",
          )}
        >
          {value.length}/{MAX_CHARS}
        </span>
      </div>
    </div>
  );
}
