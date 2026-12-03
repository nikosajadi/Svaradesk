import type { ConversationStatus } from "../generated/prisma/enums.js";

// Conversation status only moves forward, one step at a time:
// bot -> waiting -> assigned -> closed
const ORDER: ConversationStatus[] = ["bot", "waiting", "assigned", "closed"];

export function canMove(from: ConversationStatus, to: ConversationStatus): boolean {
  return ORDER.indexOf(to) === ORDER.indexOf(from) + 1;
}

// The one status a conversation must have to move to `to`. Used in the WHERE of
// an update, so the check and the change happen in one query.
export function statusBefore(to: Exclude<ConversationStatus, "bot">): ConversationStatus {
  return ORDER[ORDER.indexOf(to) - 1]!;
}
