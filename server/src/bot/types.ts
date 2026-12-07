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

// A link shown under a bot answer, like "Opening hours"
export type BotLink = {
  label: string;
  url: string;
};

export type BotReply = {
  answer: string;
  // true when a human should take over the chat
  handoff: boolean;
  link?: BotLink;
};

// Extra facts a bot may use. The keyword bot ignores them.
export type BotContext = {
  // The tenant's slug, picks the tenant's intent list
  tenant?: string;
  history?: HistoryEntry[];
  // Topics that must go to a human, named in the AI prompt
  sensitiveTopics?: string[];
};

export type Bot = {
  answer(question: string, knowledge: KnowledgeEntry[], context?: BotContext): BotReply | Promise<BotReply>;
};
