"use client";

import { useCallback } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { motion } from "framer-motion";
import { Loader2, Sparkles, UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatFileSize } from "@/lib/csv/profiler";

interface DropZoneProps {
  onFile: (file: File) => void;
  onReject?: (error: string) => void;
  maxSize?: number;
  isParsing?: boolean;
}

const DEFAULT_MAX_SIZE = 50 * 1024 * 1024;

export function DropZone({
  onFile,
  onReject,
  maxSize = DEFAULT_MAX_SIZE,
  isParsing = false,
}: DropZoneProps) {
  const onDrop = useCallback(
    (accepted: File[]) => {
      if (accepted.length > 0) onFile(accepted[0]);
    },
    [onFile],
  );

  const onDropRejected = useCallback(
    (rejections: FileRejection[]) => {
      if (!onReject || rejections.length === 0) return;
      const first = rejections[0];
      const code = first.errors[0]?.code;
      if (code === "file-too-large") {
        onReject(`File is larger than ${formatFileSize(maxSize)}.`);
      } else if (code === "file-invalid-type") {
        onReject("Only .csv files are supported right now.");
      } else {
        onReject(first.errors[0]?.message ?? "We couldn't read that file.");
      }
    },
    [onReject, maxSize],
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject, open } = useDropzone({
    onDrop,
    onDropRejected,
    multiple: false,
    maxSize,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.ms-excel": [".csv"],
    },
    noClick: true,
    noKeyboard: false,
    disabled: isParsing,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <div
        {...getRootProps()}
        onClick={open}
        className={cn(
          "group relative flex w-full cursor-pointer flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border-2 border-dashed bg-surface/40 px-6 py-12 text-center transition-all",
          "border-border hover:border-accent/60 hover:bg-surface/70",
          isDragActive && !isDragReject && "border-accent bg-accent/[0.06]",
          isDragReject && "border-rose bg-rose/[0.06]",
          isParsing && "pointer-events-none opacity-80",
        )}
      >
        <input {...getInputProps()} />
      <div
        className={cn(
          "flex h-14 w-14 items-center justify-center rounded-2xl border border-border-strong bg-surface-strong text-accent transition-transform",
          isDragActive && "scale-110",
        )}
      >
        {isParsing ? (
          <Loader2 className="h-6 w-6 animate-spin" />
        ) : (
          <UploadCloud className="h-6 w-6" />
        )}
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="font-display text-lg font-semibold text-foreground">
          {isParsing
            ? "Profiling your dataset…"
            : isDragActive
              ? "Drop it like it's hot"
              : "Drop your CSV here"}
        </h3>
        <p className="text-sm text-muted">
          or <span className="font-semibold text-accent">browse files</span> · CSV files up to{" "}
          {formatFileSize(maxSize)}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-subtle">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background-elevated/60 px-2.5 py-1">
          <Sparkles className="h-3 w-3 text-accent" /> Instant schema profile
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background-elevated/60 px-2.5 py-1">
          Stays on your device
        </span>
      </div>
      </div>
    </motion.div>
  );
}
