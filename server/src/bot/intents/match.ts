import type { BotLink, BotReply } from "../types.js";

// Ready-made answers picked by keywords. The demo tenants' lists are with
// the demo data in seed/intents. The shared ones (hello, thanks, bye) are in common.ts.

export type Intent = {
  id: string;
  // Lowercase words or short phrases, English and Swedish. Whole words only.
  keywords: string[];
  reply: string;
  link?: BotLink;
  // true sends the chat to a person
  handoff?: boolean;
  // Named in the fallback reply ("You can ask me about ...")
  topic?: string;
  // A case inside the intent that needs another answer, like a big group booking
  special?: { test: (text: string) => boolean; reply: string; handoff: boolean };
  // Catches what keywords can't, like a message that is only an order number.
  // Gets the normalized text and counts as one hit.
  matches?: (text: string) => boolean;
  // Builds the answer from the question instead of the fixed reply, like looking up an order
  answer?: (question: string) => BotReply;
};

// Lowercase, no accents, single spaces, a space at both ends.
// The spaces let us match whole words with a plain includes().
export function normalize(text: string): string {
  return ` ${text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;
}

function hits(text: string, intent: Intent): number {
  const keywordHits = intent.keywords.filter((k) => text.includes(normalize(k))).length;
  return keywordHits + (intent.matches?.(text) ? 1 : 0);
}

// The intent with the most keyword hits. On a tie the one higher in the list wins.
export function matchIntent(question: string, intents: Intent[]): Intent | null {
  const text = normalize(question);
  let best: Intent | null = null;
  let bestHits = 0;
  for (const intent of intents) {
    const n = hits(text, intent);
    if (n > bestHits) {
      best = intent;
      bestHits = n;
    }
  }
  return best;
}

// "a, b and c"
function list(items: string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

// Nothing matched: say what the bot knows about and point to a person
export function fallbackReply(intents: Intent[]): BotReply {
  const topics = intents.flatMap((i) => (i.topic ? [i.topic] : []));
  return {
    answer:
      `Sorry, I didn't get that. You can ask me about ${list(topics)}. ` +
      `If it's something else, press "Talk to a person" and someone will reply here.`,
    handoff: false,
  };
}

// The answer to a question, and the id of the intent that gave it
export function replyFromIntents(question: string, intents: Intent[]): { intent: string; reply: BotReply } {
  const intent = matchIntent(question, intents);
  if (!intent) return { intent: "fallback", reply: fallbackReply(intents) };

  if (intent.special?.test(question)) {
    return { intent: intent.id, reply: { answer: intent.special.reply, handoff: intent.special.handoff } };
  }
  if (intent.answer) return { intent: intent.id, reply: intent.answer(question) };
  return {
    intent: intent.id,
    reply: { answer: intent.reply, handoff: intent.handoff ?? false, ...(intent.link && { link: intent.link }) },
  };
}
