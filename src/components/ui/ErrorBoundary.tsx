"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";

// React still requires a class for error boundaries — there is no hook
// equivalent. We keep this small and dependency-free so the failure mode
// of the boundary itself is trivial.

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode | ((reset: () => void) => React.ReactNode);
  onError?: (error: Error, info: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Local-only diagnostic. Never surfaced to other users.
    if (process.env.NODE_ENV !== "production") {
      console.error("[ErrorBoundary]", error, info.componentStack);
    }
    this.props.onError?.(error, info);
  }

  private reset = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      if (typeof this.props.fallback === "function") {
        return this.props.fallback(this.reset);
      }
      if (this.props.fallback) return this.props.fallback;
      return <DefaultFallback message={this.state.error.message} onReset={this.reset} />;
    }
    return this.props.children;
  }
}

function DefaultFallback({
  message,
  onReset,
}: {
  message: string;
  onReset: () => void;
}) {
  return (
    <div className="flex items-start gap-2 rounded-2xl border border-rose/30 bg-rose/[0.06] px-4 py-3 text-rose">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">
        <div className="font-display text-sm font-semibold">
          This card failed to render.
        </div>
        <p className="mt-1 text-xs leading-relaxed text-rose/85">
          The rest of the workspace is still working.{" "}
          {message ? <span className="opacity-80">({message})</span> : null}
        </p>
        <button
          type="button"
          onClick={onReset}
          className="mt-2 inline-flex h-7 items-center rounded-md border border-rose/30 bg-rose/10 px-2 text-[11px] font-medium text-rose hover:bg-rose/15"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
