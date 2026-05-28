"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PyodideWorkerClient } from "@/sandbox/PyodideWorkerClient";
import type { SandboxExecutionResult } from "@/sandbox/types";

export type PyodideStatus =
  | "idle"
  | "initializing"
  | "ready"
  | "loading_dataset"
  | "dataset_loaded"
  | "executing"
  | "success"
  | "error"
  | "timeout";

interface UsePyodideReturn {
  status: PyodideStatus;
  progressMessage: string | null;
  isReady: boolean;
  isLoading: boolean;
  hasDataset: boolean;
  error: string | null;
  initSandbox: () => Promise<void>;
  loadDataset: (csvText: string) => Promise<void>;
  executeCode: (code: string, timeoutMs?: number) => Promise<SandboxExecutionResult>;
  resetWorker: () => void;
}

export function usePyodide(): UsePyodideReturn {
  const clientRef = useRef<PyodideWorkerClient | null>(null);
  const [status, setStatus] = useState<PyodideStatus>("idle");
  const [progressMessage, setProgressMessage] = useState<string | null>(null);
  const [hasDataset, setHasDataset] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getClient = useCallback((): PyodideWorkerClient => {
    if (!clientRef.current) {
      clientRef.current = new PyodideWorkerClient();
      clientRef.current.onProgress((info) => {
        if (info.type === "LOADING" && info.message) {
          setProgressMessage(info.message);
        }
      });
    }
    return clientRef.current;
  }, []);

  const initSandbox = useCallback(async () => {
    const client = getClient();
    if (client.ready) {
      setStatus((s) => (s === "idle" || s === "initializing" ? "ready" : s));
      return;
    }
    setStatus("initializing");
    setProgressMessage("Initializing Python sandbox…");
    setError(null);
    try {
      await client.init();
      setStatus("ready");
      setProgressMessage(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      setStatus("error");
      setProgressMessage(null);
    }
  }, [getClient]);

  const loadDataset = useCallback(
    async (csvText: string) => {
      const client = getClient();
      setStatus("loading_dataset");
      setProgressMessage("Loading dataset into sandbox…");
      setError(null);
      try {
        await client.loadDataset(csvText);
        setHasDataset(true);
        setStatus("dataset_loaded");
        setProgressMessage(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        setStatus("error");
        setProgressMessage(null);
      }
    },
    [getClient],
  );

  const executeCode = useCallback(
    async (code: string, timeoutMs?: number): Promise<SandboxExecutionResult> => {
      const client = getClient();
      setStatus("executing");
      setProgressMessage("Running generated analysis code…");
      setError(null);
      const result = await client.executeCode(code, timeoutMs);
      if (result.success) {
        setStatus("success");
        setProgressMessage(null);
      } else if (
        result.error &&
        result.error.toLowerCase().includes("too long")
      ) {
        setStatus("timeout");
        setError(result.error);
        setProgressMessage(null);
      } else {
        setStatus("error");
        setError(result.error ?? "Execution failed.");
        setProgressMessage(null);
      }
      return result;
    },
    [getClient],
  );

  const resetWorker = useCallback(() => {
    clientRef.current?.terminate();
    clientRef.current = null;
    setStatus("idle");
    setProgressMessage(null);
    setHasDataset(false);
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      clientRef.current?.terminate();
      clientRef.current = null;
    };
  }, []);

  return {
    status,
    progressMessage,
    isReady: status === "ready" || status === "dataset_loaded" || status === "success",
    isLoading:
      status === "initializing" ||
      status === "loading_dataset" ||
      status === "executing",
    hasDataset,
    error,
    initSandbox,
    loadDataset,
    executeCode,
    resetWorker,
  };
}
