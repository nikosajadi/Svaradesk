import type { Bot, BotReply, KnowledgeEntry } from "./types.js";

// A simple bot that matches words in the question against the tenant's FAQ.
// No AI, no network calls. Good enough for common questions.

export const HANDOFF_ANSWER = "Let me get a person to help you. Someone will reply here soon.";
export const NO_MATCH_ANSWER = "I'm not sure about that one. Let me get a person to help you.";
export const GREETING_ANSWER = "Hello! How can I help you?";

// A message made only of these words is a greeting, like "Hi!" or "Good morning".
// A greeting with a question in it, like "Hi, is shipping free?", is not.
const GREETING_WORDS = new Set([
  "hi", "hello", "hey", "hej", "hallå", "hola", "yo", "there",
  "good", "morning", "afternoon", "evening", "day",
]);

function isGreeting(text: string): boolean {
  const all = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return all.length > 0 && all.every((w) => GREETING_WORDS.has(w));
}

// Words that say nothing about the topic
const STOP_WORDS = new Set([
  "a", "an", "and", "are", "can", "do", "does", "for", "have", "how", "i", "in", "is", "it",
  "me", "my", "of", "on", "or", "the", "to", "what", "when", "where", "which", "with", "you", "your",
  "hi", "hello", "hej", "please", "thanks", "there",
]);

// Asking for a human always hands over
const HUMAN_WORDS = ["human", "person", "agent", "operator", "someone", "staff", "real"];

// Turn text into a set of plain lowercase words, without accents
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

// Very small stemming so "returns" matches "return" and "opening" matches "open"
function stem(word: string): string {
  return word.replace(/(ing|es|s)$/, "");
}

// How well a question fits one FAQ item.
// coverage: share of the FAQ question's words the visitor used (0 to 1).
// answerHits: visitor words found in the answer, only used to break ties.
function score(questionWords: string[], entry: KnowledgeEntry) {
  const asked = new Set(questionWords.map(stem));
  const entryQuestion = new Set(words(entry.question).map(stem));
  const entryAnswer = new Set(words(entry.answer).map(stem));

  let hits = 0;
  for (const w of entryQuestion) if (asked.has(w)) hits++;
  let answerHits = 0;
  for (const w of asked) if (!entryQuestion.has(w) && entryAnswer.has(w)) answerHits++;

  const coverage = entryQuestion.size ? hits / entryQuestion.size : 0;
  return { coverage, total: coverage * 10 + answerHits };
}

export const keywordBot: Bot = {
  answer(question: string, knowledge: KnowledgeEntry[]): BotReply {
    // Answer a plain hello, so it doesn't go to the queue
    if (isGreeting(question)) {
      return { answer: GREETING_ANSWER, handoff: false };
    }

    const qWords = words(question);

    if (qWords.some((w) => HUMAN_WORDS.includes(w))) {
      return { answer: HANDOFF_ANSWER, handoff: true };
    }

    let best: { entry: KnowledgeEntry; coverage: number; total: number } | null = null;
    for (const entry of knowledge) {
      const s = score(qWords, entry);
      if (!best || s.total > best.total) best = { entry, ...s };
    }

    // The visitor must use at least half of the FAQ question's words
    if (best && best.coverage >= 0.5) {
      return { answer: best.entry.answer, handoff: false };
    }
    return { answer: NO_MATCH_ANSWER, handoff: true };
  },
};
