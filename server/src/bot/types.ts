// Every bot (keyword bot, AI bot) has this shape

export type KnowledgeEntry = {
  question: string;
  answer: string;
};

// Earlier messages of the chat, oldest first
export type HistoryEntry = {
  sender: "visitor" | "bot" | "operator";
  text: string;
};

export type BotReply = {
  answer: string;
  // true when a human should take over the chat
  handoff: boolean;
};

// Extra facts a bot may use. The keyword bot ignores them.
export type BotContext = {
  history?: HistoryEntry[];
  // Topics that must go to a human, named in the AI prompt
  sensitiveTopics?: string[];
};

export type Bot = {
  answer(question: string, knowledge: KnowledgeEntry[], context?: BotContext): BotReply | Promise<BotReply>;
};
