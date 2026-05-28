import type { AnalysisDraft, AnalysisPlan, ChartType } from "@/types/analysis";
import type { ColumnMeta, DatasetProfile } from "@/types/dataset";

interface ColumnGuess {
  date?: ColumnMeta;
  numeric: ColumnMeta[];
  categorical: ColumnMeta[];
  primaryMetric?: ColumnMeta;
  primaryCategory?: ColumnMeta;
}

const METRIC_KEYWORDS = [
  "revenue",
  "sales",
  "amount",
  "total",
  "profit",
  "price",
  "value",
  "units",
  "quantity",
  "count",
  "score",
];

const CATEGORY_KEYWORDS = [
  "region",
  "product",
  "category",
  "segment",
  "customer",
  "channel",
  "country",
  "city",
  "department",
  "type",
  "status",
];

function findByKeyword(columns: ColumnMeta[], keywords: string[]) {
  for (const kw of keywords) {
    const match = columns.find((c) => c.name.toLowerCase().includes(kw));
    if (match) return match;
  }
  return undefined;
}

function inspectColumns(profile: DatasetProfile): ColumnGuess {
  const date = profile.columns.find((c) => c.type === "date");
  const numeric = profile.columns.filter((c) => c.type === "number");
  const categorical = profile.columns.filter(
    (c) => c.type === "string" && c.uniqueCount > 1 && c.uniqueCount <= Math.max(50, profile.rowCount / 4),
  );

  const primaryMetric = findByKeyword(numeric, METRIC_KEYWORDS) ?? numeric[0];
  const primaryCategory =
    findByKeyword(categorical, CATEGORY_KEYWORDS) ?? categorical[0] ?? profile.columns.find((c) => c.type === "string");

  return { date, numeric, categorical, primaryMetric, primaryCategory };
}

function pickIntent(question: string): "trend" | "ranking" | "breakdown" | "correlation" | "missing" | "summary" {
  const q = question.toLowerCase();
  if (/(trend|over time|month|year|week|daily|weekly|monthly|yearly|growth)/.test(q)) return "trend";
  if (/(top|rank|highest|lowest|most|least|best|worst|bottom)/.test(q)) return "ranking";
  if (/(by |breakdown|distribute|distribution|share|composition|split)/.test(q)) return "breakdown";
  if (/(correlat|relationship|scatter|versus|vs\.|impact)/.test(q)) return "correlation";
  if (/(missing|null|empty|blank|incomplete)/.test(q)) return "missing";
  return "summary";
}

function buildPlan(
  intent: ReturnType<typeof pickIntent>,
  guess: ColumnGuess,
  profile: DatasetProfile,
): AnalysisPlan {
  const metric = guess.primaryMetric?.name ?? null;
  const category = guess.primaryCategory?.name ?? null;
  const dateCol = guess.date?.name ?? null;

  switch (intent) {
    case "trend":
      return {
        steps: [
          `Parse the date column (${dateCol ?? "first date-like column"}).`,
          `Aggregate ${metric ?? "the primary metric"} per month.`,
          "Sort chronologically and plot the trend as a line chart.",
        ],
        chartType: "line",
        xColumn: dateCol,
        yColumn: metric,
        aggregation: "sum",
        reasoning:
          "A time-series view best surfaces growth, seasonality, and inflection points across the period in your data.",
      };
    case "ranking":
      return {
        steps: [
          `Group rows by ${category ?? "the primary categorical column"}.`,
          `Sum ${metric ?? "the primary metric"} per group.`,
          "Sort descending and keep the top 5 records.",
          "Render as a horizontal bar chart.",
        ],
        chartType: "bar",
        xColumn: category,
        yColumn: metric,
        aggregation: "sum",
        reasoning:
          "Ranking the top contributors gives a fast read on where the bulk of the value is concentrated.",
      };
    case "breakdown":
      return {
        steps: [
          `Group rows by ${category ?? "the primary categorical column"}.`,
          `Sum ${metric ?? "the primary metric"} per group.`,
          "Compute each group's share of the total.",
          "Render as a bar chart sorted by share.",
        ],
        chartType: "bar",
        xColumn: category,
        yColumn: metric,
        aggregation: "sum",
        reasoning:
          "A grouped breakdown shows how the overall total decomposes across the dimension you care about.",
      };
    case "correlation":
      return {
        steps: [
          `Pick two numeric columns (e.g. ${guess.numeric[0]?.name ?? "n/a"} and ${guess.numeric[1]?.name ?? "n/a"}).`,
          "Compute the Pearson correlation between them.",
          "Render a scatter plot with a trend line.",
        ],
        chartType: "scatter",
        xColumn: guess.numeric[0]?.name ?? null,
        yColumn: guess.numeric[1]?.name ?? null,
        aggregation: null,
        reasoning:
          "A scatter plot exposes the shape of the relationship — linear, non-linear, or no relationship at all.",
      };
    case "missing":
      return {
        steps: [
          "Iterate every column and count nulls.",
          "Compute the null percentage relative to the row count.",
          "Render as a sorted bar chart of missingness by column.",
        ],
        chartType: "bar",
        xColumn: null,
        yColumn: null,
        aggregation: "count",
        reasoning:
          "Surface which columns need imputation or cleaning before they can be safely used in downstream analysis.",
      };
    case "summary":
    default:
      return {
        steps: [
          "Inspect dataset shape and dtypes.",
          "Compute descriptive statistics for numeric columns.",
          "Surface top categorical values and missingness.",
          "Render the result as a summary table.",
        ],
        chartType: "table",
        xColumn: null,
        yColumn: null,
        aggregation: "describe",
        reasoning: `A descriptive overview gives a fast read on the ${profile.rowCount.toLocaleString()} rows and ${profile.columnCount} columns you uploaded.`,
      };
  }
}

function buildPythonCode(
  intent: ReturnType<typeof pickIntent>,
  guess: ColumnGuess,
): string {
  const metric = guess.primaryMetric?.name ?? "value";
  const category = guess.primaryCategory?.name ?? "category";
  const dateCol = guess.date?.name ?? "date";

  const header = `# Local mock — used only when ANTHROPIC_API_KEY is missing.\nimport pandas as pd\nimport plotly.express as px\n\nwork = df.copy()`;

  let body = "";
  switch (intent) {
    case "trend":
      body = `work["${dateCol}"] = pd.to_datetime(work["${dateCol}"], errors="coerce")\nmonthly = (\n    work.dropna(subset=["${dateCol}"])\n        .set_index("${dateCol}")\n        .resample("MS")["${metric}"]\n        .sum()\n        .reset_index()\n)\nfig = px.line(monthly, x="${dateCol}", y="${metric}", markers=True)`;
      break;
    case "ranking":
      body = `ranked = (\n    work.groupby("${category}", dropna=False)["${metric}"]\n        .sum()\n        .sort_values(ascending=False)\n        .head(5)\n        .reset_index()\n)\nfig = px.bar(ranked, x="${metric}", y="${category}", orientation="h")`;
      break;
    case "breakdown":
      body = `grouped = (\n    work.groupby("${category}", dropna=False)["${metric}"]\n        .sum()\n        .sort_values(ascending=False)\n        .reset_index()\n)\ngrouped["share"] = grouped["${metric}"] / grouped["${metric}"].sum()\nfig = px.bar(grouped, x="${category}", y="${metric}")`;
      break;
    case "correlation": {
      const x = guess.numeric[0]?.name ?? metric;
      const y = guess.numeric[1]?.name ?? metric;
      body = `fig = px.scatter(work, x="${x}", y="${y}", trendline="ols")\ncorrelation = work[["${x}", "${y}"]].corr().iloc[0, 1]`;
      break;
    }
    case "missing":
      body = `missing = (\n    work.isna()\n        .sum()\n        .rename("nulls")\n        .reset_index()\n        .rename(columns={"index": "column"})\n)\nmissing["null_pct"] = (missing["nulls"] / len(work)) * 100\nmissing = missing.sort_values("null_pct", ascending=False)\nfig = px.bar(missing, x="column", y="null_pct")`;
      break;
    case "summary":
    default:
      body = `summary = work.describe(include="all").transpose()\nfig = None`;
      break;
  }

  const footer = `\nresult = {\n    "answer": "Mock analysis preview generated from the workspace UI.",\n    "chart": fig.to_dict() if fig is not None else None,\n    "table": [],\n    "summary_stats": {},\n}`;

  return `${header}\n\n${body}\n${footer}\n`;
}

function buildExplanation(
  intent: ReturnType<typeof pickIntent>,
  guess: ColumnGuess,
  profile: DatasetProfile,
): { explanation: string; keyInsight: string } {
  const metric = guess.primaryMetric?.name;
  const category = guess.primaryCategory?.name;
  const dateCol = guess.date?.name;
  const totalRows = profile.rowCount.toLocaleString();

  switch (intent) {
    case "trend":
      return {
        keyInsight: metric && dateCol
          ? `Mock preview: a real run would resample ${metric} over ${dateCol} and surface month-over-month changes.`
          : "Mock preview: a real run would render a time-series trend chart with inflection points.",
        explanation:
          "This is a local mock shown because ANTHROPIC_API_KEY is missing. With a real key, Claude writes pandas + Plotly code that resamples the date column, charts the trend, and explains the inflection points.",
      };
    case "ranking":
      return {
        keyInsight: metric && category
          ? `Mock preview: a real run would rank the top 5 ${category}s by total ${metric}.`
          : "Mock preview: a real run would rank the top contributors.",
        explanation:
          "This is a local mock. With ANTHROPIC_API_KEY set, Claude identifies the grouping column, computes totals, and explains which entries dominate and by how much.",
      };
    case "breakdown":
      return {
        keyInsight: metric && category
          ? `Mock preview: a real run would break down ${metric} across ${category}.`
          : "Mock preview: a real run would summarise the composition breakdown.",
        explanation:
          "This is a local mock. With ANTHROPIC_API_KEY set, Claude computes group shares relative to the total and flags concentration risk — e.g. if a single category drives most of the value.",
      };
    case "correlation":
      return {
        keyInsight:
          "Mock preview: a real run would compute a Pearson correlation between two numeric columns.",
        explanation:
          "This is a local mock. With ANTHROPIC_API_KEY set, Claude picks the most informative numeric pair, renders a scatter plot, and flags whether the relationship looks linear, non-linear, or coincidental.",
      };
    case "missing":
      return {
        keyInsight: `Mock preview: a real run would rank columns by missingness across ${totalRows} rows.`,
        explanation:
          "This is a local mock. With ANTHROPIC_API_KEY set, Claude ranks columns by null percentage, suggests an imputation strategy, and flags any columns that are too sparse to use safely.",
      };
    case "summary":
    default:
      return {
        keyInsight: `Mock preview: a real run would summarise all ${profile.columnCount} columns across ${totalRows} rows.`,
        explanation:
          "This is a local mock. With ANTHROPIC_API_KEY set, Claude runs describe() across numeric columns, surfaces top categorical values, reports missingness, and writes a paragraph summarising the dataset's shape.",
      };
  }
}

export interface GeneratedMock {
  draft: AnalysisDraft;
  chartType: ChartType;
}

export function generateMockAnalysis(
  question: string,
  profile: DatasetProfile,
): AnalysisDraft {
  const intent = pickIntent(question);
  const guess = inspectColumns(profile);
  const plan = buildPlan(intent, guess, profile);
  const pythonCode = buildPythonCode(intent, guess);
  const { explanation, keyInsight } = buildExplanation(intent, guess, profile);

  return {
    id: cryptoRandomId(),
    question,
    status: "complete",
    plan,
    pythonCode,
    explanation,
    keyInsight,
    createdAt: new Date().toISOString(),
    isMock: true,
  };
}

function cryptoRandomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function buildSmartExamples(profile: DatasetProfile | null): string[] {
  const fallback = [
    "Summarize this dataset",
    "Which category has the highest value?",
    "Show monthly trend",
    "Find top 5 rows by revenue",
    "Are there missing values?",
    "Which columns are correlated?",
  ];
  if (!profile) return fallback;

  const guess = inspectColumns(profile);
  const examples: string[] = [];

  if (guess.primaryMetric && guess.primaryCategory) {
    examples.push(`Top 5 ${guess.primaryCategory.name} by ${guess.primaryMetric.name}`);
    examples.push(`Break down ${guess.primaryMetric.name} by ${guess.primaryCategory.name}`);
  }
  if (guess.date && guess.primaryMetric) {
    examples.push(`Monthly trend of ${guess.primaryMetric.name}`);
  }
  if (guess.numeric.length >= 2) {
    examples.push(
      `Is ${guess.numeric[0].name} correlated with ${guess.numeric[1].name}?`,
    );
  }
  examples.push("Are there missing values?");
  examples.push("Summarize this dataset");

  const deduped: string[] = [];
  for (const ex of examples) {
    if (!deduped.includes(ex)) deduped.push(ex);
    if (deduped.length === 6) break;
  }
  while (deduped.length < 6) {
    const next = fallback.find((q) => !deduped.includes(q));
    if (!next) break;
    deduped.push(next);
  }
  return deduped;
}
