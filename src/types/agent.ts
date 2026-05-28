import type { ChartType } from "@/types/analysis";

export type { ChartType };

export type AgentIntent = "analysis" | "clarification" | "unsupported";

export type AgentAggregation =
  | "sum"
  | "mean"
  | "count"
  | "median"
  | "min"
  | "max"
  | "none";

export interface AgentSchemaColumn {
  name: string;
  type: "number" | "string" | "date" | "boolean" | "unknown";
  nullPercent: number;
  uniqueCount?: number;
  sample?: Array<string | number | boolean | null>;
}

export interface AgentSchema {
  columns: AgentSchemaColumn[];
  rowCount: number;
  columnCount: number;
  fileName?: string;
  fileSize?: number;
  sampleRows?: Record<string, unknown>[];
}

export interface AgentHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AgentRequest {
  question: string;
  sessionId: string;
  schema: AgentSchema;
  history?: AgentHistoryMessage[];
}

export interface AgentAnalysisPlan {
  steps: string[];
  chartType: ChartType;
  xColumn?: string | null;
  yColumn?: string | null;
  colorBy?: string | null;
  aggregation?: AgentAggregation;
  reasoning: string;
}

export interface AgentResponse {
  success: true;
  intent: AgentIntent;
  analysisPlan: AgentAnalysisPlan;
  pythonCode: string;
  chartType: ChartType;
  explanation: string;
  keyInsight: string;
}

export interface AgentErrorResponse {
  success: false;
  error: string;
  code?: string;
  retryable: boolean;
}

export type AgentApiResponse = AgentResponse | AgentErrorResponse;

export interface IntentClassifierResult {
  intent: AgentIntent;
  cleanedQuestion: string;
  rationale?: string;
}
