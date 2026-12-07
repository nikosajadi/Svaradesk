import type { Namespace } from "socket.io";
import type {
  AgentClientToServer,
  AgentServerToClient,
  Conversation,
  Message,
  QueueItem,
  Sender,
  VisitorClientToServer,
  VisitorServerToClient,
} from "@svaradesk/shared";
import { prisma } from "../db.js";
import type { AuthInfo } from "../lib/auth.js";
import type { VisitorInfo } from "../lib/visitor-token.js";

// Both namespaces and the events that go to both of them.
// Rooms belong to one namespace, so each event is sent twice.

export type VisitorNamespace = Namespace<
  VisitorClientToServer,
  VisitorServerToClient,
  Record<string, never>,
  { visitor: VisitorInfo }
>;

export type AgentData = { agent: AuthInfo & { name: string } };
export type AgentNamespace = Namespace<AgentClientToServer, AgentServerToClient, Record<string, never>, AgentData>;

export type Hub = { visitor: VisitorNamespace; agent: AgentNamespace };

// Rooms
export const conversationRoom = (id: string) => `conversation:${id}`;
export const agentsRoom = (tenantId: string) => `agents:${tenantId}`;

// DTOs

type DbMessage = Omit<Message, "createdAt" | "link"> & {
  createdAt: Date;
  linkLabel: string | null;
  linkUrl: string | null;
};
type DbConversation = Omit<Conversation, "createdAt" | "closedAt"> & { createdAt: Date; closedAt: Date | null };

// The two link columns become one link object, left out when there is none
export function messageDto({ linkLabel, linkUrl, ...m }: DbMessage): Message {
  return {
    ...m,
    ...(linkLabel && linkUrl && { link: { label: linkLabel, url: linkUrl } }),
    createdAt: m.createdAt.toISOString(),
  };
}

export function conversationDto(c: DbConversation): Conversation {
  return { ...c, createdAt: c.createdAt.toISOString(), closedAt: c.closedAt?.toISOString() ?? null };
}

// Events for one conversation

export function sendMessage(hub: Hub, message: Message) {
  const room = conversationRoom(message.conversationId);
  hub.visitor.to(room).emit("message:new", message);
  hub.agent.to(room).emit("message:new", message);
}

export function sendRead(hub: Hub, conversationId: string, messageIds: string[]) {
  const room = conversationRoom(conversationId);
  hub.visitor.to(room).emit("message:read", { messageIds });
  hub.agent.to(room).emit("message:read", { conversationId, messageIds });
}

// Typing goes to everyone in the room except the socket that is typing
export function sendTyping(hub: Hub, conversationId: string, from: Sender, isTyping: boolean, exceptSocket?: string) {
  const room = conversationRoom(conversationId);
  const visitors = exceptSocket ? hub.visitor.to(room).except(exceptSocket) : hub.visitor.to(room);
  const agents = exceptSocket ? hub.agent.to(room).except(exceptSocket) : hub.agent.to(room);
  visitors.emit("typing", { from, isTyping });
  agents.emit("typing", { conversationId, from, isTyping });
}

// Status changes go to the visitor, to operators following the chat,
// and to the whole tenant so their lists stay right
export function sendStatus(
  hub: Hub,
  c: { id: string; tenantId: string; status: Conversation["status"]; assignedOperatorId: string | null },
  operatorName: string | null,
) {
  hub.visitor.to(conversationRoom(c.id)).emit("conversation:status", { status: c.status, operatorName });
  hub.agent
    .to(agentsRoom(c.tenantId))
    .emit("conversation:status", { conversationId: c.id, status: c.status, assignedOperatorId: c.assignedOperatorId });
}

// Queue

export async function loadQueue(tenantId: string): Promise<QueueItem[]> {
  const rows = await prisma.conversation.findMany({
    where: { tenantId, status: "waiting" },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: {
      id: true,
      visitorId: true,
      status: true,
      assignedOperatorId: true,
      createdAt: true,
      closedAt: true,
      messages: { where: { sender: "visitor" }, orderBy: { createdAt: "desc" }, take: 1, select: { text: true } },
    },
  });
  return rows.map(({ messages, ...c }) => ({ ...conversationDto(c), lastMessage: messages[0]?.text ?? null }));
}

export async function sendQueue(hub: Hub, tenantId: string) {
  hub.agent.to(agentsRoom(tenantId)).emit("queue:updated", { items: await loadQueue(tenantId) });
}
