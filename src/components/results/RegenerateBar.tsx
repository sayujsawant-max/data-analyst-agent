"use client";

import * as React from "react";
import { Check, Copy, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface RegenerateBarProps {
  onRegenerate: () => void;
  onEdit: () => void;
  copyText?: string;
  disabled?: boolean;
}

export function RegenerateBar({
  onRegenerate,
  onEdit,
  copyText,
  disabled = false,
}: RegenerateBarProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border bg-surface/40 px-4 py-2.5">
      <Button
        size="sm"
        variant="ghost"
        onClick={onRegenerate}
        disabled={disabled}
        className="h-7 px-2 text-[11px]"
      >
        <RotateCcw className="h-3 w-3" />
        Regenerate
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={onEdit}
        disabled={disabled}
        className="h-7 px-2 text-[11px]"
      >
        <Pencil className="h-3 w-3" />
        Edit question
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={handleCopy}
        disabled={!copyText}
        className="h-7 px-2 text-[11px]"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-emerald" /> Copied
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" /> Copy answer
          </>
        )}
      </Button>
    </div>
  );
}
