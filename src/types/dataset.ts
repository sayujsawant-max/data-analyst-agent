export type ColumnType = "number" | "string" | "date" | "boolean" | "unknown";

export type CellValue = string | number | boolean | null;

export type DatasetRow = Record<string, CellValue>;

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
  sample: CellValue[];
  stats?: ColumnStats;
}

export interface DatasetSchema {
  columns: ColumnMeta[];
  rowCount: number;
}

export interface DatasetProfile {
  id: string;
  fileName: string;
  fileSize: number;
  rowCount: number;
  columnCount: number;
  schema: DatasetSchema;
  preview: DatasetRow[];
  createdAt: number;
}
