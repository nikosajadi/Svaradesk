import { logWarning } from "../../lib/log.js";
import { mockProvider } from "./mock-provider.js";

// The only file that knows which AI service we use.
// To add a real one: write it in its own file with the LlmProvider shape,
// then add a case for it in createProvider below.

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type CompletionRequest = {
  system: string;
  // Starts with a user turn, roles alternate, ends with the visitor's question
  messages: ChatTurn[];
  // Aborted when the bot gives up waiting
  signal: AbortSignal;
  // The tenant's slug. Real services don't need it, the mock uses it.
  tenant?: string;
};

export interface LlmProvider {
  name: string;
  // Returns the model's text. The AI bot expects it to be JSON.
  complete(request: CompletionRequest): Promise<string>;
}

// null means "no AI": the keyword bot answers on its own
export function createProvider(config: { provider?: string; apiKey?: string }): LlmProvider | null {
  if (!config.apiKey) return null;

  switch (config.provider) {
    case "mock":
      return mockProvider;
    default:
      logWarning("ai", `Unknown AI_PROVIDER "${config.provider ?? ""}", using the keyword bot`);
      return null;
  }
}
