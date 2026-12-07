import type { Intent } from "./match.js";

// Intents every tenant shares. They go at the end of each tenant's list,
// so a real question wins over a greeting: "Hi, when do you open?" is about hours.

export const commonIntents: Intent[] = [
  {
    id: "person",
    keywords: [
      "person", "human", "real person", "someone", "operator", "agent", "staff", "talk to someone",
      "människa",
    ],
    reply: "Sure, let me get a person to help you. Someone will reply here soon.",
    handoff: true,
  },
  {
    id: "thanks",
    keywords: ["thanks", "thank you", "thx", "ty", "tack", "tack så mycket", "tusen tack"],
    reply: "You're welcome! Anything else I can help with?",
  },
  {
    // Before greeting, because "hej då" also has "hej" in it
    id: "goodbye",
    keywords: ["bye", "goodbye", "good bye", "see you", "hej då", "ha det bra", "vi ses"],
    reply: "Bye for now, and have a nice day!",
  },
  {
    id: "greeting",
    keywords: [
      "hi", "hello", "hey", "hiya", "hej", "hejsan", "hallå", "tjena", "hola",
      "good morning", "good afternoon", "good evening", "god morgon", "god kväll",
    ],
    reply: "Hello! How can I help you?",
  },
];
