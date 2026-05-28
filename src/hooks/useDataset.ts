"use client";

import { useCallback, useState } from "react";
import Papa from "papaparse";
import { profileDataset } from "@/lib/csv/profiler";
import type { DatasetProfile } from "@/types/dataset";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".csv"];

export interface UseDatasetReturn {
  profile: DatasetProfile | null;
  csvText: string | null;
  isLoading: boolean;
  error: string | null;
  loadFile: (file: File) => Promise<void>;
  setError: (message: string | null) => void;
  reset: () => void;
}

function hasAllowedExtension(name: string) {
  const lower = name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function useDataset(): UseDatasetReturn {
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setProfile(null);
    setCsvText(null);
    setError(null);
    setIsLoading(false);
  }, []);

  const loadFile = useCallback(async (file: File) => {
    setError(null);

    if (!hasAllowedExtension(file.name)) {
      setError("Only .csv files are supported right now.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`File is larger than 50 MB. Please pick a smaller dataset.`);
      return;
    }
    if (file.size === 0) {
      setError("That file is empty.");
      return;
    }

    setIsLoading(true);

    try {
      const text = await file.text();

      const parsed = await new Promise<Papa.ParseResult<Record<string, unknown>>>(
        (resolve, reject) => {
          Papa.parse<Record<string, unknown>>(text, {
            header: true,
            skipEmptyLines: "greedy",
            dynamicTyping: false,
            worker: false,
            complete: (results) => resolve(results),
            error: (err: Error) => reject(err),
          });
        },
      );

      const fields = parsed.meta.fields ?? [];
      if (fields.length === 0) {
        throw new Error("We couldn't find any columns. Is this a valid CSV with a header row?");
      }

      const rows = parsed.data.filter(
        (row): row is Record<string, unknown> =>
          row !== null && typeof row === "object" && Object.keys(row).length > 0,
      );

      if (rows.length === 0) {
        throw new Error("That CSV has a header but no data rows.");
      }

      const built = profileDataset({
        fileName: file.name,
        fileSize: file.size,
        fields,
        rows,
      });

      setProfile(built);
      setCsvText(text);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "We couldn't parse that CSV. Please try another file.";
      setError(message);
      setProfile(null);
      setCsvText(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    profile,
    csvText,
    isLoading,
    error,
    loadFile,
    setError,
    reset,
  };
}
