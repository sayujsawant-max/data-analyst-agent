"use client";

import { useCallback, useState } from "react";
import { parseCsvFile } from "@/lib/csv/profiler";
import type { DatasetProfile } from "@/types/dataset";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".csv"];

export interface UseDatasetReturn {
  dataset: DatasetProfile | null;
  isParsing: boolean;
  error: string | null;
  uploadFile: (file: File) => Promise<void>;
  clearDataset: () => void;
  setError: (message: string | null) => void;
}

function hasAllowedExtension(name: string) {
  const lower = name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function useDataset(): UseDatasetReturn {
  const [dataset, setDataset] = useState<DatasetProfile | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearDataset = useCallback(() => {
    setDataset(null);
    setError(null);
    setIsParsing(false);
  }, []);

  const uploadFile = useCallback(async (file: File) => {
    setError(null);

    if (!hasAllowedExtension(file.name)) {
      setError("Only .csv files are supported right now.");
      return;
    }
    if (file.size === 0) {
      setError("That file is empty.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("File is larger than 50 MB. Please pick a smaller dataset.");
      return;
    }

    setIsParsing(true);
    try {
      const profile = await parseCsvFile(file);
      setDataset(profile);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "We couldn't parse that CSV. Please try another file.";
      setError(message);
      setDataset(null);
    } finally {
      setIsParsing(false);
    }
  }, []);

  return {
    dataset,
    isParsing,
    error,
    uploadFile,
    clearDataset,
    setError,
  };
}
