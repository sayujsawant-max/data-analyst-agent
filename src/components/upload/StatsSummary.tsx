import {
  AlertCircle,
  CalendarDays,
  Database,
  FileText,
  Hash,
  Sigma,
  Table as TableIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatFileSize } from "@/lib/csv/profiler";
import { formatNumber } from "@/lib/utils";
import type { DatasetProfile } from "@/types/dataset";

interface StatsSummaryProps {
  dataset: DatasetProfile;
}

interface StatItem {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: "default" | "warn";
}

export function StatsSummary({ dataset }: StatsSummaryProps) {
  const missingTotal = dataset.columns.reduce((acc, col) => acc + col.nullCount, 0);
  const numericColumns = dataset.columns.filter((col) => col.type === "number").length;
  const dateColumns = dataset.columns.filter((col) => col.type === "date").length;

  const items: StatItem[] = [
    { label: "Rows", value: formatNumber(dataset.rowCount), icon: TableIcon },
    { label: "Columns", value: formatNumber(dataset.columnCount), icon: Hash },
    { label: "File size", value: formatFileSize(dataset.fileSize), icon: Database },
    {
      label: "Missing values",
      value: formatNumber(missingTotal),
      icon: AlertCircle,
      tone: missingTotal > 0 ? "warn" : "default",
    },
    { label: "Numeric columns", value: formatNumber(numericColumns), icon: Sigma },
    { label: "Date columns", value: formatNumber(dateColumns), icon: CalendarDays },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <div className="col-span-2 sm:col-span-3 lg:col-span-6 flex items-center gap-3 rounded-xl border border-border bg-surface/60 px-4 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/12 text-accent">
          <FileText className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-wider text-subtle">File</div>
          <div
            className="truncate font-display text-sm font-semibold text-foreground"
            title={dataset.fileName}
          >
            {dataset.fileName}
          </div>
        </div>
      </div>

      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-3 rounded-xl border border-border bg-surface/60 px-4 py-3"
        >
          <div
            className={
              "flex h-9 w-9 items-center justify-center rounded-lg " +
              (item.tone === "warn"
                ? "bg-amber/12 text-amber"
                : "bg-accent/12 text-accent")
            }
          >
            <item.icon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase tracking-wider text-subtle">
              {item.label}
            </div>
            <div className="font-display text-sm font-semibold text-foreground">
              {item.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
