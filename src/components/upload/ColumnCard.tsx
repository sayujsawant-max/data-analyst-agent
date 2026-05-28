import { TypeBadge } from "@/components/ui/Badge";
import { formatNumber, formatPercent } from "@/lib/utils";
import type { ColumnMeta } from "@/types/dataset";

interface ColumnCardProps {
  column: ColumnMeta;
}

export function ColumnCard({ column }: ColumnCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface/60 p-4 transition-colors hover:border-accent/40">
      <div className="flex items-start justify-between gap-2">
        <span
          className="truncate font-display text-sm font-semibold text-foreground"
          title={column.name}
        >
          {column.name}
        </span>
        <TypeBadge type={column.type} />
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <Stat label="Unique" value={formatNumber(column.uniqueCount)} />
        <Stat
          label="Nulls"
          value={`${formatNumber(column.nullCount)} (${formatPercent(column.nullPercent, 0)})`}
        />
      </div>

      {column.sampleValues.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {column.sampleValues.slice(0, 3).map((value, i) => (
            <span
              key={i}
              className="max-w-[160px] truncate rounded-md border border-border bg-background-elevated/60 px-2 py-0.5 font-mono text-[10px] text-muted"
              title={String(value)}
            >
              {String(value)}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/70 bg-background-elevated/40 px-2 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-subtle">{label}</div>
      <div className="text-xs font-semibold text-foreground">{value}</div>
    </div>
  );
}
