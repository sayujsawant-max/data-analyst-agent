export type AnalysisStatus =
  | "idle"
  | "planning"
  | "coding"
  | "waiting_for_execution"
  | "executing"
  | "rendering"
  | "complete"
  | "error";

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
  planning: "Understanding question",
  coding: "Writing Python code",
  waiting_for_execution: "Waiting for sandbox",
  executing: "Executing analysis",
  rendering: "Rendering answer",
  complete: "Complete",
  error: "Error",
};
