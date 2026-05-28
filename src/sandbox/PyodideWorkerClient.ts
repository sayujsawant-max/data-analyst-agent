import type {
  SandboxExecutionResult,
  WorkerRequest,
  WorkerResponse,
} from "./types";
import { validatePythonCode } from "./safety";

const DEFAULT_TIMEOUT_MS = 15_000;

type ProgressListener = (info: { type: string; message?: string }) => void;

interface PendingRequest {
  resolve: (value: WorkerResponse) => void;
  reject: (err: Error) => void;
  type: WorkerRequest["type"];
  timeout?: ReturnType<typeof setTimeout>;
}

function newRequestId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export class PyodideWorkerClient {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingRequest>();
  private initPromise: Promise<void> | null = null;
  private isReady = false;
  private csvText: string | null = null;
  private progressListeners = new Set<ProgressListener>();

  onProgress(listener: ProgressListener): () => void {
    this.progressListeners.add(listener);
    return () => this.progressListeners.delete(listener);
  }

  private emitProgress(info: { type: string; message?: string }) {
    for (const l of this.progressListeners) l(info);
  }

  private createWorker(): Worker {
    if (typeof window === "undefined") {
      throw new Error("PyodideWorkerClient can only run in the browser.");
    }
    // Classic worker (no { type: "module" }) so the worker can use
    // importScripts() to fetch pyodide.js from the CDN.
    const worker = new Worker(new URL("./pyodide.worker.ts", import.meta.url));

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data;
      const id = data.id;

      if (data.type === "LOADING") {
        this.emitProgress({ type: "LOADING", message: data.progress });
        return;
      }
      if (data.type === "EXECUTION_STARTED") {
        this.emitProgress({ type: "EXECUTION_STARTED" });
        return;
      }

      if (!id) return;
      const pending = this.pending.get(id);
      if (!pending) return;
      if (pending.timeout) clearTimeout(pending.timeout);
      this.pending.delete(id);
      pending.resolve(data);
    };

    worker.onerror = (event) => {
      const err = new Error(event.message || "Worker crashed");
      for (const pending of this.pending.values()) {
        if (pending.timeout) clearTimeout(pending.timeout);
        pending.reject(err);
      }
      this.pending.clear();
      this.isReady = false;
      this.initPromise = null;
    };

    return worker;
  }

  private sendRequest(
    type: WorkerRequest["type"],
    payload?: WorkerRequest["payload"],
    timeoutMs?: number,
  ): Promise<WorkerResponse> {
    if (!this.worker) {
      return Promise.reject(new Error("Worker is not available."));
    }
    const id = newRequestId();
    const worker = this.worker;
    return new Promise<WorkerResponse>((resolve, reject) => {
      const pending: PendingRequest = { resolve, reject, type };
      if (timeoutMs && timeoutMs > 0) {
        pending.timeout = setTimeout(() => {
          this.pending.delete(id);
          reject(new Error("__TIMEOUT__"));
        }, timeoutMs);
      }
      this.pending.set(id, pending);
      worker.postMessage({ id, type, payload } as WorkerRequest);
    });
  }

  async init(): Promise<void> {
    if (this.isReady) return;
    if (this.initPromise) return this.initPromise;

    this.worker ??= this.createWorker();

    this.initPromise = (async () => {
      const res = await this.sendRequest("INIT");
      if (res.type === "READY") {
        this.isReady = true;
        return;
      }
      const message = res.message ?? "Pyodide failed to initialise.";
      this.initPromise = null;
      throw new Error(message);
    })();
    return this.initPromise;
  }

  async loadDataset(csvText: string): Promise<void> {
    if (!this.isReady) await this.init();
    this.csvText = csvText;
    const res = await this.sendRequest("LOAD_DATASET", { csvText });
    if (res.type !== "DATASET_LOADED") {
      throw new Error(res.message ?? "Failed to load dataset into sandbox.");
    }
  }

  async executeCode(
    code: string,
    timeoutMs: number = DEFAULT_TIMEOUT_MS,
  ): Promise<SandboxExecutionResult> {
    if (!this.isReady) {
      return {
        success: false,
        error: "Python sandbox is not ready yet.",
      };
    }
    if (this.csvText === null) {
      return {
        success: false,
        error: "No dataset has been loaded into the sandbox.",
      };
    }

    const safety = validatePythonCode(code);
    if (!safety.safe) {
      return {
        success: false,
        error:
          safety.reason ??
          "The generated code used a blocked Python feature for safety.",
      };
    }

    try {
      const res = await this.sendRequest(
        "EXECUTE_CODE",
        { code, timeoutMs },
        timeoutMs,
      );
      if (res.type === "EXECUTION_SUCCESS" && res.result) {
        return res.result;
      }
      if (res.type === "EXECUTION_ERROR") {
        return (
          res.result ?? {
            success: false,
            error: res.message ?? "Execution failed.",
          }
        );
      }
      return {
        success: false,
        error: "Unexpected response from sandbox.",
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message === "__TIMEOUT__") {
        // Hard-kill the runaway worker and spin up a fresh one so the
        // sandbox stays usable for the next question.
        await this.recreateAfterTimeout();
        return {
          success: false,
          error: "The analysis took too long and was stopped.",
        };
      }
      return { success: false, error: message };
    }
  }

  private async recreateAfterTimeout() {
    this.terminate();
    this.worker = this.createWorker();
    try {
      await this.init();
      if (this.csvText !== null) {
        await this.sendRequest("LOAD_DATASET", { csvText: this.csvText });
      }
    } catch {
      // Re-init failed; leave the client in an unready state. The next
      // call will surface the error to the UI.
    }
  }

  reset(): void {
    if (!this.worker) return;
    void this.sendRequest("RESET").catch(() => {
      /* ignore */
    });
    this.csvText = null;
  }

  terminate(): void {
    for (const pending of this.pending.values()) {
      if (pending.timeout) clearTimeout(pending.timeout);
      pending.reject(new Error("Worker terminated"));
    }
    this.pending.clear();
    this.worker?.terminate();
    this.worker = null;
    this.isReady = false;
    this.initPromise = null;
  }

  get ready(): boolean {
    return this.isReady;
  }

  get hasDataset(): boolean {
    return this.csvText !== null;
  }
}
