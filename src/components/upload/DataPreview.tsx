import { TypeBadge } from "@/components/ui/Badge";
import { formatNumber } from "@/lib/utils";
import type { DatasetProfile } from "@/types/dataset";

interface DataPreviewProps {
  profile: DatasetProfile;
}

export function DataPreview({ profile }: DataPreviewProps) {
  const { schema, preview } = profile;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface/40">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-semibold text-foreground">
            Preview
          </span>
          <span className="text-xs text-muted">
            first {formatNumber(preview.length)} of {formatNumber(profile.rowCount)} rows
          </span>
        </div>
        <span className="text-[11px] uppercase tracking-wider text-subtle">
          {formatNumber(profile.columnCount)} columns
        </span>
      </div>

      <div className="max-h-[420px] overflow-auto">
        <table className="w-full min-w-max border-separate border-spacing-0 text-left text-sm">
          <thead className="sticky top-0 z-10 bg-background-elevated/95 backdrop-blur">
            <tr>
              <th className="border-b border-border px-3 py-2 text-[10px] font-medium uppercase tracking-wider text-subtle">
                #
              </th>
              {schema.columns.map((col) => (
                <th
                  key={col.name}
                  className="border-b border-border px-3 py-2 align-bottom"
                >
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-xs font-semibold text-foreground">
                      {col.name}
                    </span>
                    <TypeBadge type={col.type} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className="group transition-colors hover:bg-surface/60"
              >
                <td className="border-b border-border/60 px-3 py-2 font-mono text-[11px] text-subtle">
                  {rowIndex + 1}
                </td>
                {schema.columns.map((col) => {
                  const value = row[col.name];
                  return (
                    <td
                      key={col.name}
                      className="max-w-[260px] truncate border-b border-border/60 px-3 py-2 font-mono text-[12px] text-foreground/90"
                      title={value === null ? "" : String(value)}
                    >
                      {value === null ? (
                        <span className="text-subtle">—</span>
                      ) : (
                        String(value)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
