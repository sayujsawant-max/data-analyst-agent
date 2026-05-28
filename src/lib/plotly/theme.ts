import type { Layout, Config } from "plotly.js";

// Canonical DataPilot chart palette. Picked to match the workspace's
// indigo/cyan accent and stay readable on a dark surface.
export const DATAPILOT_COLORWAY = [
  "#6366F1", // indigo (accent)
  "#06B6D4", // cyan
  "#F59E0B", // amber
  "#10B981", // emerald
  "#EF4444", // rose
  "#8B5CF6", // violet
  "#EC4899", // pink
  "#22D3EE", // sky
];

const FONT_FAMILY =
  "'Plus Jakarta Sans', 'DM Sans', ui-sans-serif, system-ui, -apple-system, sans-serif";

export const DATAPILOT_LAYOUT_DEFAULTS: Partial<Layout> = {
  autosize: true,
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "rgba(0,0,0,0)",
  colorway: DATAPILOT_COLORWAY,
  font: {
    family: FONT_FAMILY,
    size: 12,
    color: "#F1F0EE",
  },
  margin: { l: 56, r: 24, t: 36, b: 48 },
  hoverlabel: {
    bgcolor: "#15151D",
    bordercolor: "rgba(255,255,255,0.12)",
    font: { color: "#F1F0EE", family: FONT_FAMILY, size: 12 },
  },
  legend: {
    bgcolor: "rgba(0,0,0,0)",
    bordercolor: "rgba(255,255,255,0.08)",
    font: { color: "#F1F0EE", family: FONT_FAMILY, size: 11 },
    orientation: "h",
    y: -0.2,
  },
  xaxis: {
    gridcolor: "rgba(255,255,255,0.06)",
    zerolinecolor: "rgba(255,255,255,0.12)",
    linecolor: "rgba(255,255,255,0.18)",
    tickcolor: "rgba(255,255,255,0.18)",
    tickfont: { color: "#B8B8C2", family: FONT_FAMILY, size: 11 },
    title: { font: { color: "#B8B8C2", family: FONT_FAMILY, size: 12 } },
  },
  yaxis: {
    gridcolor: "rgba(255,255,255,0.06)",
    zerolinecolor: "rgba(255,255,255,0.12)",
    linecolor: "rgba(255,255,255,0.18)",
    tickcolor: "rgba(255,255,255,0.18)",
    tickfont: { color: "#B8B8C2", family: FONT_FAMILY, size: 11 },
    title: { font: { color: "#B8B8C2", family: FONT_FAMILY, size: 12 } },
  },
};

export const DATAPILOT_CONFIG_DEFAULTS: Partial<Config> = {
  responsive: true,
  displaylogo: false,
  // Keep the modebar minimal — most demo viewers will not use it.
  modeBarButtonsToRemove: [
    "lasso2d",
    "select2d",
    "autoScale2d",
    "hoverCompareCartesian",
    "hoverClosestCartesian",
    "toggleSpikelines",
  ],
  toImageButtonOptions: {
    format: "png",
    filename: "datapilot-chart",
    scale: 2,
  },
};

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// Recursively merge our defaults UNDER the generated layout: anything Claude
// or Plotly Express set on the figure wins, our values fill the gaps. This
// lets users keep custom titles/axis labels while inheriting the dark theme.
export function mergeLayout(
  generated: Partial<Layout> | undefined,
  defaults: Partial<Layout> = DATAPILOT_LAYOUT_DEFAULTS,
): Partial<Layout> {
  const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  if (!generated) return out as Partial<Layout>;
  const gen = generated as Record<string, unknown>;
  for (const key of Object.keys(gen)) {
    const a = out[key];
    const b = gen[key];
    if (isPlainObject(a) && isPlainObject(b)) {
      out[key] = mergeLayout(b as Partial<Layout>, a as Partial<Layout>);
    } else if (b !== undefined && b !== null) {
      out[key] = b;
    }
  }
  return out as Partial<Layout>;
}
