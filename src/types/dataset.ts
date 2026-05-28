export type ColumnType = "number" | "string" | "date" | "boolean" | "unknown";

export type CellValue = string | number | boolean | null;

export interface DatasetRow {
  [key: string]: CellValue;
}

export interface ColumnStats {
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
}

export interface ColumnMeta {
  name: string;
  type: ColumnType;
  nullCount: number;
  nullPercent: number;
  uniqueCount: number;
  sampleValues: CellValue[];
  stats?: ColumnStats;
}

export interface DatasetProfile {
  fileName: string;
  fileSize: number;
  rowCount: number;
  columnCount: number;
  columns: ColumnMeta[];
  previewRows: DatasetRow[];
  csvText: string;
  createdAt: number;
}
