import type { SandboxExecutionResult } from "@/sandbox/types";

export type AnalysisStatus =
  | "idle"
  | "planning"
  | "coding"
  | "waiting_for_execution"
  | "executing"
  | "rendering"
  | "complete"
  | "error";

export type ExecutionStatus =
  | "idle"
  | "queued"
  | "running"
  | "success"
  | "error"
  | "timeout"
  | "blocked";

export type ChartType =
  | "bar"
  | "line"
  | "scatter"
  | "histogram"
  | "pie"
  | "heatmap"
  | "box"
  | "table"
  | "none";

export interface AnalysisPlan {
  steps: string[];
  chartType?: ChartType;
  xColumn?: string | null;
  yColumn?: string | null;
  colorBy?: string | null;
  aggregation?: string | null;
  reasoning?: string;
}

export interface AnalysisDraft {
  id: string;
  question: string;
  status: AnalysisStatus;
  plan?: AnalysisPlan;
  pythonCode?: string;
  explanation?: string;
  keyInsight?: string;
  error?: string;
  createdAt: string;
  isMock?: boolean;
  executionStatus?: ExecutionStatus;
  executionResult?: SandboxExecutionResult;
  executionError?: string;
  executionTimeMs?: number;
  stdout?: string;
  stderr?: string;
}

export const PROGRESS_STEP_ORDER: AnalysisStatus[] = [
  "planning",
  "coding",
  "waiting_for_execution",
  "executing",
  "rendering",
  "complete",
];

export const STATUS_LABEL: Record<AnalysisStatus, string> = {
  idle: "Idle",
  planning: "Planning analysis",
  coding: "Writing Python code",
  waiting_for_execution: "Loading sandbox",
  executing: "Running in Python sandbox",
  rendering: "Rendering chart",
  complete: "Final answer ready",
  error: "Error",
};
