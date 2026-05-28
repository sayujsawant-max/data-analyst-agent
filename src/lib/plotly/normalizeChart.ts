import type { Data, Layout, Frame } from "plotly.js";

export interface NormalizedChart {
  isValid: boolean;
  data: Data[];
  layout: Partial<Layout>;
  frames?: Frame[];
  error?: string;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asArray<T>(value: unknown): T[] | null {
  return Array.isArray(value) ? (value as T[]) : null;
}

const EMPTY: NormalizedChart = { isValid: false, data: [], layout: {} };

// Pyodide returns chart in many possible shapes:
//   - fig.to_dict():          { data: [...], layout: {...} }
//   - JSON.parse(fig.to_json): same shape, possibly with frames
//   - nested:                 { chart: { data: [...], layout: {...} } }
//   - stringified JSON:       "{ \"data\": [...], \"layout\": {...} }"
//   - null / "" / {}:         no chart
// Normalize all of them to a single shape the renderer can trust.
export function normalizePlotlyChart(input: unknown): NormalizedChart {
  if (input === null || input === undefined || input === "") {
    return EMPTY;
  }

  // Stringified JSON
  let value: unknown = input;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) return EMPTY;
    try {
      value = JSON.parse(trimmed);
    } catch {
      return {
        ...EMPTY,
        error: "Chart payload was a string but not valid JSON.",
      };
    }
  }

  if (!isObject(value)) {
    return {
      ...EMPTY,
      error: "Chart payload was not an object.",
    };
  }

  // Unwrap nested { chart: { data, layout } }
  if (
    !Array.isArray(value.data) &&
    isObject(value.chart) &&
    Array.isArray((value.chart as Record<string, unknown>).data)
  ) {
    value = value.chart;
  }

  const obj = value as Record<string, unknown>;
  const data = asArray<Data>(obj.data);
  if (!data) {
    return {
      ...EMPTY,
      error: "Chart payload was missing a `data` array.",
    };
  }
  if (data.length === 0) {
    return {
      ...EMPTY,
      error: "Chart payload had no traces.",
    };
  }

  const layout = isObject(obj.layout) ? (obj.layout as Partial<Layout>) : {};
  const frames = asArray<Frame>(obj.frames) ?? undefined;

  // Cheap sanity check: at least one trace must have x/y/values/labels/z etc.
  // We don't enumerate every Plotly trace type — just make sure SOMETHING
  // is set so we don't render an empty card.
  const hasAnyTraceContent = data.some((trace) => {
    if (!isObject(trace)) return false;
    const t = trace as Record<string, unknown>;
    return (
      Array.isArray(t.x) ||
      Array.isArray(t.y) ||
      Array.isArray(t.z) ||
      Array.isArray(t.values) ||
      Array.isArray(t.labels) ||
      Array.isArray(t.locations) ||
      typeof t.type === "string"
    );
  });
  if (!hasAnyTraceContent) {
    return {
      ...EMPTY,
      error: "Chart traces are empty.",
    };
  }

  return {
    isValid: true,
    data,
    layout,
    frames,
  };
}
