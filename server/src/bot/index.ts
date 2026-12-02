import { env } from "../env.js";
import { createAiBot } from "./ai/ai-bot.js";
import { createProvider } from "./ai/provider.js";
import { keywordBot } from "./keyword-bot.js";
import type { Bot } from "./types.js";

// Picks the bot from the env: the AI bot when a provider and key are set,
// otherwise the keyword bot
export function botFromEnv(): Bot {
  const provider = createProvider({ provider: env.aiProvider, apiKey: env.aiApiKey });
  if (!provider) return keywordBot;
  console.log(`AI bot on (${provider.name}), keyword bot as fallback`);
  return createAiBot({ provider, timeoutMs: env.aiTimeoutMs });
}
