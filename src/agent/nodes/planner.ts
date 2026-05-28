import "server-only";
import { z } from "zod";
import { AGENT_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { AGENT_SYSTEM_PROMPT } from "@/agent/prompts/system";
import {
  PLANNER_INSTRUCTIONS,
  buildPlannerUserMessage,
} from "@/agent/prompts/planner";
import { extractJson } from "@/agent/jsonParse";
import type { AgentAnalysisPlan, AgentRequest } from "@/types/agent";

const CHART_TYPES = [
  "bar",
  "line",
  "scatter",
  "histogram",
  "pie",
  "heatmap",
  "box",
  "table",
  "none",
] as const;

const AGGREGATIONS = [
  "sum",
  "mean",
  "count",
  "median",
  "min",
  "max",
  "none",
] as const;

const plannerResponseSchema = z.object({
  steps: z.array(z.string().min(1).max(240)).min(1).max(8),
  chartType: z.enum(CHART_TYPES),
  xColumn: z.string().nullable().optional(),
  yColumn: z.string().nullable().optional(),
  colorBy: z.string().nullable().optional(),
  aggregation: z.enum(AGGREGATIONS).optional(),
  reasoning: z.string().min(1).max(400),
});

export class PlannerError extends Error {
  code = "planner_failed" as const;
}

export async function generatePlan(
  request: AgentRequest,
  cleanedQuestion: string,
): Promise<AgentAnalysisPlan> {
  const client = getAnthropicClient();

  const response = await client.messages.create({
    model: AGENT_MODEL,
    max_tokens: 800,
    system: [
      {
        type: "text",
        text: AGENT_SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
      { type: "text", text: PLANNER_INSTRUCTIONS },
    ],
    messages: [
      { role: "user", content: buildPlannerUserMessage(request, cleanedQuestion) },
    ],
  });

  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("\n");

  const parsed = extractJson(text);
  if (!parsed) throw new PlannerError("Planner returned a non-JSON response.");

  const result = plannerResponseSchema.safeParse(parsed);
  if (!result.success) {
    throw new PlannerError("Planner returned an unexpected schema.");
  }

  // Validate columns referenced exist in the schema
  const columnNames = new Set(request.schema.columns.map((c) => c.name));
  const safeCol = (val: string | null | undefined): string | null => {
    if (!val) return null;
    return columnNames.has(val) ? val : null;
  };

  return {
    steps: result.data.steps,
    chartType: result.data.chartType,
    xColumn: safeCol(result.data.xColumn),
    yColumn: safeCol(result.data.yColumn),
    colorBy: safeCol(result.data.colorBy),
    aggregation: result.data.aggregation ?? "none",
    reasoning: result.data.reasoning,
  };
}
