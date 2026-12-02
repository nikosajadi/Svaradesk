import { keywordBot } from "../keyword-bot.js";
import type { KnowledgeEntry } from "../types.js";
import type { LlmProvider } from "./provider.js";

// A fake AI for local runs and tests. It reads the FAQ back out of the
// system prompt and answers with the keyword bot, in the same JSON a real
// model must return. No network calls.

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
  async complete({ system, messages }) {
    const question = messages.at(-1)?.content ?? "";
    const reply = keywordBot.answer(question, faqFromPrompt(system));
    return JSON.stringify(reply);
  },
};
