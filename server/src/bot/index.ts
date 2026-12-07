import { env } from "../env.js";
import { createAiBot } from "./ai/ai-bot.js";
import { createProvider } from "./ai/provider.js";
import { intentBot } from "./intents/index.js";
import type { Bot } from "./types.js";

// Picks the bot from the env: the AI bot when a provider and key are set,
// otherwise the intent bot (keyword matching, no AI)
export function botFromEnv(): Bot {
  const provider = createProvider({ provider: env.aiProvider, apiKey: env.aiApiKey });
  if (!provider) return intentBot;
  console.log(`AI bot on (${provider.name}), intent bot as fallback`);
  return createAiBot({ provider, timeoutMs: env.aiTimeoutMs });
}
