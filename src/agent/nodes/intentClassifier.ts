import "server-only";
import { z } from "zod";
import { AGENT_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { AGENT_SYSTEM_PROMPT } from "@/agent/prompts/system";
import {
  INTENT_INSTRUCTIONS,
  buildIntentUserMessage,
} from "@/agent/prompts/intentClassifier";
import { extractJson } from "@/agent/jsonParse";
import type { AgentRequest, IntentClassifierResult } from "@/types/agent";

const intentResponseSchema = z.object({
  intent: z.enum(["analysis", "clarification", "unsupported"]),
  cleanedQuestion: z.string().min(1).max(500),
  rationale: z.string().max(300).optional(),
});

export async function classifyIntent(
  request: AgentRequest,
): Promise<IntentClassifierResult> {
  const client = getAnthropicClient();

  const response = await client.messages.create({
    model: AGENT_MODEL,
    max_tokens: 300,
    system: [
      {
        type: "text",
        text: AGENT_SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
      { type: "text", text: INTENT_INSTRUCTIONS },
    ],
    messages: [{ role: "user", content: buildIntentUserMessage(request) }],
  });

  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("\n");

  const parsed = extractJson(text);
  if (!parsed) {
    // Conservative fallback — let the planner handle it as analysis.
    return { intent: "analysis", cleanedQuestion: request.question };
  }
  const result = intentResponseSchema.safeParse(parsed);
  if (!result.success) {
    return { intent: "analysis", cleanedQuestion: request.question };
  }
  return result.data;
}
