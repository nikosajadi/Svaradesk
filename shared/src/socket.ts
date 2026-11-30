import { z } from "zod";
import type { Conversation, Message } from "./schemas.js";

// Socket.IO payloads and event types for the /visitor namespace

export const messageSendPayload = z.object({
  text: z.string().trim().min(1).max(2000),
});

export const typingPayload = z.object({
  isTyping: z.boolean(),
});

export const messageReadPayload = z.object({
  messageIds: z.array(z.string().min(1)).min(1).max(200),
});

export type MessageSendPayload = z.infer<typeof messageSendPayload>;
export type TypingPayload = z.infer<typeof typingPayload>;
export type MessageReadPayload = z.infer<typeof messageReadPayload>;

export type SendAck = { ok: true; message: Message } | { ok: false; error: string };

export type Sender = "visitor" | "bot" | "operator";

export interface VisitorServerToClient {
  "message:new": (message: Message) => void;
  "conversation:status": (data: { status: Conversation["status"] }) => void;
  typing: (data: { from: Sender; isTyping: boolean }) => void;
  "message:read": (data: { messageIds: string[] }) => void;
}

export interface VisitorClientToServer {
  "message:send": (payload: MessageSendPayload, ack: (result: SendAck) => void) => void;
  typing: (payload: TypingPayload) => void;
  "message:read": (payload: MessageReadPayload) => void;
}
