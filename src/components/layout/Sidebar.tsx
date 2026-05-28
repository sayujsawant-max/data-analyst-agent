"use client";

import { motion } from "framer-motion";
import { Database, FileText, Lock, Table as TableIcon } from "lucide-react";
import { TypeBadge } from "@/components/ui/Badge";
import { formatFileSize } from "@/lib/csv/profiler";
import { formatNumber } from "@/lib/utils";
import type { DatasetProfile } from "@/types/dataset";

interface SidebarProps {
  dataset: DatasetProfile | null;
}

export function Sidebar({ dataset }: SidebarProps) {
  return (
    <aside className="hidden w-[280px] shrink-0 border-r border-border/70 bg-background-elevated/40 lg:flex lg:flex-col">
      <div className="flex flex-col gap-1 px-5 py-5">
        <span className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-subtle">
          Workspace
        </span>
        <span className="font-display text-base font-semibold text-foreground">
          Current dataset
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-6">
        {dataset ? <LoadedDataset dataset={dataset} /> : <EmptySidebar />}
      </div>
    </aside>
  );
}

function EmptySidebar() {
  return (
    <div className="mx-2 flex flex-col gap-3 rounded-xl border border-dashed border-border bg-surface/40 p-4">
      <div className="flex items-center gap-2 text-muted">
        <Database className="h-4 w-4" />
        <span className="text-sm font-medium">No dataset loaded</span>
      </div>
      <p className="text-xs leading-relaxed text-subtle">
        Your CSV will stay in the browser in later phases. Drop a file in the main panel to
        profile its columns instantly.
      </p>
      <div className="flex items-start gap-2 rounded-lg border border-border bg-background-elevated/60 p-3">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald" />
        <p className="text-[11px] leading-relaxed text-muted">
          Privacy first — your file is parsed locally. Nothing is uploaded to any server.
        </p>
      </div>
      <div className="mt-1 border-t border-border pt-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-subtle">
          Columns
        </span>
        <p className="mt-1.5 text-[11px] leading-relaxed text-subtle">
          The column list will appear here once a dataset is loaded.
        </p>
      </div>
    </div>
  );
}

function LoadedDataset({ dataset }: { dataset: DatasetProfile }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="flex flex-col gap-4"
    >
      <div className="mx-2 rounded-xl border border-border bg-surface/60 p-4">
        <div className="flex items-center gap-2 text-foreground">
          <FileText className="h-4 w-4 text-accent" />
          <span className="truncate text-sm font-semibold" title={dataset.fileName}>
            {dataset.fileName}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
          <Stat label="Rows" value={formatNumber(dataset.rowCount)} />
          <Stat label="Columns" value={formatNumber(dataset.columnCount)} />
          <Stat label="Size" value={formatFileSize(dataset.fileSize)} />
          <Stat
            label="Preview"
            value={`${Math.min(dataset.previewRows.length, dataset.rowCount)} rows`}
          />
        </div>
      </div>

      <div className="px-2">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-subtle">
            <TableIcon className="h-3.5 w-3.5" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">
              Columns
            </span>
          </div>
          <span className="text-[11px] text-subtle">{dataset.columnCount}</span>
        </div>
        <ul className="flex flex-col gap-1">
          {dataset.columns.map((col) => (
            <li
              key={col.name}
              className="flex items-center justify-between gap-2 rounded-lg border border-transparent px-2 py-1.5 transition-colors hover:border-border hover:bg-surface/60"
            >
              <span
                className="truncate text-xs font-medium text-foreground"
                title={col.name}
              >
                {col.name}
              </span>
              <TypeBadge type={col.type} />
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background-elevated/60 px-2.5 py-2">
      <div className="text-[10px] uppercase tracking-wider text-subtle">{label}</div>
      <div className="font-display text-sm font-semibold text-foreground">{value}</div>
    </div>
  );
}
