import "server-only";
import { classifyIntent } from "@/agent/nodes/intentClassifier";
import { generatePlan } from "@/agent/nodes/planner";
import { generateCode } from "@/agent/nodes/codeWriter";
import { formatResponse } from "@/agent/nodes/responseFormatter";
import type {
  AgentRequest,
  AgentResponse,
  AgentAnalysisPlan,
} from "@/types/agent";

const UNSUPPORTED_FALLBACK: AgentAnalysisPlan = {
  steps: ["No analysis was run because the question is not about the uploaded dataset."],
  chartType: "none",
  xColumn: null,
  yColumn: null,
  colorBy: null,
  aggregation: "none",
  reasoning: "Question is out of scope for the uploaded dataset.",
};

export async function runAgent(request: AgentRequest): Promise<AgentResponse> {
  const intent = await classifyIntent(request);

  if (intent.intent === "unsupported") {
    return {
      success: true,
      intent: "unsupported",
      analysisPlan: UNSUPPORTED_FALLBACK,
      pythonCode: "# No code generated — question is outside the dataset's scope.\nresult = {\n    \"answer\": \"This question can't be answered from the uploaded CSV.\",\n    \"chart\": None,\n    \"table\": [],\n    \"summary_stats\": {},\n}\n",
      chartType: "none",
      explanation:
        "This question is outside the scope of the uploaded dataset, so no analysis was generated. Try asking about the data you uploaded — its columns, trends, totals, or comparisons.",
      keyInsight: "Your question is not answerable from the uploaded data.",
    };
  }

  if (intent.intent === "clarification") {
    return {
      success: true,
      intent: "clarification",
      analysisPlan: {
        steps: [
          "DataPilot uploads stay in your browser.",
          "Claude plans the analysis and writes pandas + Plotly code.",
          "Phase 5 will run that code in a Pyodide sandbox and render the chart.",
        ],
        chartType: "none",
        xColumn: null,
        yColumn: null,
        colorBy: null,
        aggregation: "none",
        reasoning: "Clarification request about how DataPilot works.",
      },
      pythonCode: "# No code is generated for clarification questions.\nresult = {\n    \"answer\": \"DataPilot generates code in Phase 4 and will execute it in Phase 5.\",\n    \"chart\": None,\n    \"table\": [],\n    \"summary_stats\": {},\n}\n",
      chartType: "none",
      explanation:
        "You're asking how DataPilot works. Upload a CSV, then ask a question about the data — Claude will plan the analysis and write Python code. The code runs in your browser sandbox in Phase 5.",
      keyInsight: "Ask a question about your data to get a real analysis plan.",
    };
  }

  const plan = await generatePlan(request, intent.cleanedQuestion);
  const [pythonCode, formatted] = await Promise.all([
    generateCode(request, plan, intent.cleanedQuestion),
    formatResponse(request, plan, intent.cleanedQuestion),
  ]);

  return {
    success: true,
    intent: "analysis",
    analysisPlan: plan,
    pythonCode,
    chartType: plan.chartType,
    explanation: formatted.explanation,
    keyInsight: formatted.keyInsight,
  };
}
