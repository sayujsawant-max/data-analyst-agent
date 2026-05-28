import "server-only";
import { AGENT_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { AGENT_SYSTEM_PROMPT } from "@/agent/prompts/system";
import {
  CODE_WRITER_INSTRUCTIONS,
  buildCodeWriterUserMessage,
} from "@/agent/prompts/codeWriter";
import { stripCodeFences } from "@/agent/jsonParse";
import type { AgentAnalysisPlan, AgentRequest } from "@/types/agent";

const FORBIDDEN_TOKENS = [
  /\bimport\s+os\b/,
  /\bimport\s+sys\b/,
  /\bimport\s+subprocess\b/,
  /\bimport\s+socket\b/,
  /\bimport\s+requests\b/,
  /\bimport\s+urllib\b/,
  /\bimport\s+pathlib\b/,
  /\bimport\s+shutil\b/,
  /\bimport\s+pickle\b/,
  /\bimport\s+importlib\b/,
  /\bfrom\s+os\b/,
  /\bfrom\s+sys\b/,
  /\bfrom\s+subprocess\b/,
  /\bfrom\s+socket\b/,
  /\bfrom\s+requests\b/,
  /\bfrom\s+urllib\b/,
  /\bfrom\s+pathlib\b/,
  /\bfrom\s+shutil\b/,
  /\bfrom\s+pickle\b/,
  /\bfrom\s+importlib\b/,
  /\b__import__\s*\(/,
  /\beval\s*\(/,
  /\bexec\s*\(/,
  /\bopen\s*\(/,
  /\bcompile\s*\(/,
  /\binput\s*\(/,
  /\bglobals\s*\(/,
  /\blocals\s*\(/,
];

export class CodeWriterError extends Error {
  code = "code_writer_failed" as const;
}

export class UnsafeCodeError extends Error {
  code = "unsafe_code" as const;
}

export async function generateCode(
  request: AgentRequest,
  plan: AgentAnalysisPlan,
  cleanedQuestion: string,
): Promise<string> {
  const client = getAnthropicClient();

  const response = await client.messages.create({
    model: AGENT_MODEL,
    max_tokens: 1500,
    system: [
      {
        type: "text",
        text: AGENT_SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
      { type: "text", text: CODE_WRITER_INSTRUCTIONS },
    ],
    messages: [
      {
        role: "user",
        content: buildCodeWriterUserMessage(request, plan, cleanedQuestion),
      },
    ],
  });

  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("\n");

  const code = stripCodeFences(text);
  if (!code) throw new CodeWriterError("Code writer returned empty content.");

  for (const pattern of FORBIDDEN_TOKENS) {
    if (pattern.test(code)) {
      throw new UnsafeCodeError(
        "Generated code contained a forbidden import or builtin.",
      );
    }
  }

  if (!/\bresult\s*=/.test(code)) {
    throw new CodeWriterError(
      "Generated code did not assign the required `result` variable.",
    );
  }

  return code;
}
