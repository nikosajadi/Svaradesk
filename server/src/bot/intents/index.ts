import { demoIntents } from "../../seed/intents/index.js";
import { keywordBot } from "../keyword-bot.js";
import type { Bot } from "../types.js";
import { commonIntents } from "./common.js";
import { replyFromIntents, type Intent } from "./match.js";

// A tenant's own intents, then the shared ones (hello, thanks, bye).
// Each tenant only sees its own list, so a café never answers clothing questions.
export function intentsFor(tenant: string | undefined): Intent[] | null {
  const own = tenant ? demoIntents[tenant] : undefined;
  return own ? [...own, ...commonIntents] : null;
}

// Tenants with an intent list get answers from it. Every other tenant
// gets the keyword bot, which answers from the FAQ in the database.
export const intentBot: Bot = {
  answer(question, knowledge, context) {
    const intents = intentsFor(context?.tenant);
    if (!intents) return keywordBot.answer(question, knowledge);
    return replyFromIntents(question, intents).reply;
  },
};
