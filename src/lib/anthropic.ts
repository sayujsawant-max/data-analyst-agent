import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export const AGENT_MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6";

export const FAST_MODEL = process.env.ANTHROPIC_FAST_MODEL ?? "claude-haiku-4-5-20251001";

let _client: Anthropic | null = null;

export class MissingApiKeyError extends Error {
  code = "missing_api_key" as const;
  constructor() {
    super("ANTHROPIC_API_KEY is not set. Add it to .env.local to enable the agent.");
    this.name = "MissingApiKeyError";
  }
}

export function hasApiKey(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

export function getAnthropicClient(): Anthropic {
  if (!hasApiKey()) throw new MissingApiKeyError();
  if (!_client) {
    _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return _client;
}
