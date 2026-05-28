export type WorkerRequestType =
  | "INIT"
  | "LOAD_DATASET"
  | "EXECUTE_CODE"
  | "RESET"
  | "TERMINATE";

export type WorkerResponseType =
  | "READY"
  | "LOADING"
  | "DATASET_LOADED"
  | "EXECUTION_STARTED"
  | "EXECUTION_SUCCESS"
  | "EXECUTION_ERROR"
  | "SECURITY_ERROR"
  | "TIMEOUT_ERROR";

export interface SandboxExecutionResult {
  success: boolean;
  answer?: string;
  chart?: unknown;
  table?: Array<Record<string, unknown>>;
  summaryStats?: Record<string, unknown>;
  stdout?: string;
  stderr?: string;
  error?: string;
  executionTimeMs?: number;
}

export interface ExecuteCodePayload {
  code: string;
  timeoutMs?: number;
}

export interface LoadDatasetPayload {
  csvText: string;
}

export interface WorkerRequest {
  id: string;
  type: WorkerRequestType;
  payload?: ExecuteCodePayload | LoadDatasetPayload;
}

export interface WorkerResponse {
  id?: string;
  type: WorkerResponseType;
  result?: SandboxExecutionResult;
  message?: string;
  progress?: string;
}
