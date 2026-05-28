"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "./Button";

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retryLabel = "Try again",
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-rose/30 bg-rose/[0.06] p-5">
      <div className="flex items-center gap-2 text-rose">
        <AlertTriangle className="h-4 w-4" />
        <span className="font-display text-sm font-semibold">{title}</span>
      </div>
      <p className="text-sm text-foreground/90">{message}</p>
      {onRetry ? (
        <Button variant="danger" size="sm" onClick={onRetry}>
          <RotateCcw className="h-3.5 w-3.5" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
