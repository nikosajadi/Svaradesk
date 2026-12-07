import { intentBot } from "../intents/index.js";
import type { KnowledgeEntry } from "../types.js";
import type { LlmProvider } from "./provider.js";

// A fake AI for local runs and tests. It answers with the intent bot, in the
// same JSON a real model must return. Tenants without an intent list get the
// keyword bot, with the FAQ read back out of the system prompt. No network calls.

function faqFromPrompt(system: string): KnowledgeEntry[] {
  const block = system.match(/<faq>([\s\S]*?)<\/faq>/)?.[1] ?? "";
  const items: KnowledgeEntry[] = [];
  for (const match of block.matchAll(/Q: (.*)\nA: (.*)/g)) {
    items.push({ question: match[1], answer: match[2] });
  }
  return items;
}

export const mockProvider: LlmProvider = {
  name: "mock",
  async complete({ system, messages, tenant }) {
    const question = messages.at(-1)?.content ?? "";
    const reply = await intentBot.answer(question, faqFromPrompt(system), { tenant });
    return JSON.stringify(reply);
  },
};
