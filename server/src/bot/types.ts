// Any bot (the keyword bot now, maybe an AI bot later) has this shape

export type KnowledgeEntry = {
  question: string;
  answer: string;
};

export type BotReply = {
  answer: string;
  // true when a human should take over the chat
  handoff: boolean;
};

export type Bot = {
  answer(question: string, knowledge: KnowledgeEntry[]): BotReply;
};
