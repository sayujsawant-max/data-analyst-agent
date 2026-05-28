import { FileText, Hash, Table as TableIcon, Database } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatBytes, formatNumber } from "@/lib/utils";
import type { DatasetProfile } from "@/types/dataset";

interface StatsSummaryProps {
  profile: DatasetProfile;
}

export function StatsSummary({ profile }: StatsSummaryProps) {
  const items: { label: string; value: string; icon: LucideIcon }[] = [
    { label: "File", value: profile.fileName, icon: FileText },
    { label: "Rows", value: formatNumber(profile.rowCount), icon: TableIcon },
    { label: "Columns", value: formatNumber(profile.columnCount), icon: Hash },
    { label: "Size", value: formatBytes(profile.fileSize), icon: Database },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-3 rounded-xl border border-border bg-surface/60 px-4 py-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/12 text-accent">
            <item.icon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase tracking-wider text-subtle">{item.label}</div>
            <div
              className="truncate font-display text-sm font-semibold text-foreground"
              title={item.value}
            >
              {item.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
