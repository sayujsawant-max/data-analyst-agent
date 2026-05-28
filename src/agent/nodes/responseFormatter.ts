import "server-only";
import { z } from "zod";
import { AGENT_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { AGENT_SYSTEM_PROMPT } from "@/agent/prompts/system";
import {
  RESPONSE_FORMATTER_INSTRUCTIONS,
  buildFormatterUserMessage,
} from "@/agent/prompts/responseFormatter";
import { extractJson } from "@/agent/jsonParse";
import type { AgentAnalysisPlan, AgentRequest } from "@/types/agent";

const formatterResponseSchema = z.object({
  explanation: z.string().min(1).max(800),
  keyInsight: z.string().min(1).max(280),
});

export interface FormattedResponse {
  explanation: string;
  keyInsight: string;
}

export async function formatResponse(
  request: AgentRequest,
  plan: AgentAnalysisPlan,
  cleanedQuestion: string,
): Promise<FormattedResponse> {
  const client = getAnthropicClient();

  const response = await client.messages.create({
    model: AGENT_MODEL,
    max_tokens: 500,
    system: [
      {
        type: "text",
        text: AGENT_SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
      { type: "text", text: RESPONSE_FORMATTER_INSTRUCTIONS },
    ],
    messages: [
      {
        role: "user",
        content: buildFormatterUserMessage(request, plan, cleanedQuestion),
      },
    ],
  });

  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("\n");

  const parsed = extractJson(text);
  if (!parsed) {
    return {
      explanation: `This will ${plan.reasoning.toLowerCase()} The generated code is about to run in the in-browser sandbox.`,
      keyInsight: plan.reasoning,
    };
  }

  const result = formatterResponseSchema.safeParse(parsed);
  if (!result.success) {
    return {
      explanation: `This will ${plan.reasoning.toLowerCase()} The generated code is about to run in the in-browser sandbox.`,
      keyInsight: plan.reasoning,
    };
  }
  return result.data;
}
