import { z } from "zod";
import type { Conversation, Message } from "./schemas.js";

// Socket.IO payloads and event types for the /visitor and /agent namespaces

// Payloads

export const messageSendPayload = z.object({
  text: z.string().trim().min(1).max(2000),
});

export const typingPayload = z.object({
  isTyping: z.boolean(),
});

export const messageReadPayload = z.object({
  messageIds: z.array(z.string().min(1)).min(1).max(200),
});

// The /agent namespace works on many conversations, so each payload names one
export const conversationIdPayload = z.object({
  conversationId: z.string().min(1),
});

export const agentSendPayload = messageSendPayload.extend(conversationIdPayload.shape);
export const agentTypingPayload = typingPayload.extend(conversationIdPayload.shape);
export const agentReadPayload = messageReadPayload.extend(conversationIdPayload.shape);

export type MessageSendPayload = z.infer<typeof messageSendPayload>;
export type TypingPayload = z.infer<typeof typingPayload>;
export type MessageReadPayload = z.infer<typeof messageReadPayload>;
export type ConversationIdPayload = z.infer<typeof conversationIdPayload>;
export type AgentSendPayload = z.infer<typeof agentSendPayload>;
export type AgentTypingPayload = z.infer<typeof agentTypingPayload>;
export type AgentReadPayload = z.infer<typeof agentReadPayload>;

// Acks

export type Ack<T = object> = ({ ok: true } & T) | { ok: false; error: string };
export type SendAck = Ack<{ message: Message }>;
export type ClaimAck = Ack<{ conversation: Conversation }>;

export type Sender = "visitor" | "bot" | "operator";

// A waiting conversation in the operator queue
export type QueueItem = Conversation & { lastMessage: string | null };

export type OnlineOperator = { id: string; name: string };

// /visitor namespace

export interface VisitorServerToClient {
  "message:new": (message: Message) => void;
  // operatorName is set when an operator has joined
  "conversation:status": (data: { status: Conversation["status"]; operatorName: string | null }) => void;
  typing: (data: { from: Sender; isTyping: boolean }) => void;
  "message:read": (data: { messageIds: string[] }) => void;
}

export interface VisitorClientToServer {
  "message:send": (payload: MessageSendPayload, ack: (result: SendAck) => void) => void;
  "handoff:request": (ack: (result: Ack) => void) => void;
  typing: (payload: TypingPayload) => void;
  "message:read": (payload: MessageReadPayload) => void;
}

// /agent namespace

export interface AgentServerToClient {
  "queue:updated": (data: { items: QueueItem[] }) => void;
  "agent:presence": (data: { operators: OnlineOperator[] }) => void;
  "message:new": (message: Message) => void;
  "conversation:status": (data: {
    conversationId: string;
    status: Conversation["status"];
    assignedOperatorId: string | null;
  }) => void;
  typing: (data: { conversationId: string; from: Sender; isTyping: boolean }) => void;
  "message:read": (data: { conversationId: string; messageIds: string[] }) => void;
}

export interface AgentClientToServer {
  // Start following one conversation (messages, typing, read)
  "conversation:open": (payload: ConversationIdPayload, ack: (result: Ack) => void) => void;
  "conversation:claim": (payload: ConversationIdPayload, ack: (result: ClaimAck) => void) => void;
  "conversation:close": (payload: ConversationIdPayload, ack: (result: Ack) => void) => void;
  "message:send": (payload: AgentSendPayload, ack: (result: SendAck) => void) => void;
  typing: (payload: AgentTypingPayload) => void;
  "message:read": (payload: AgentReadPayload) => void;
}
