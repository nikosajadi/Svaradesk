import { z } from "zod";

// Zod schemas used by the server for validation and for the OpenAPI doc.
// Panel and widget can import the same ones later.

// Common

export const errorResponse = z
  .object({
    error: z.string(),
    issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
  })
  .meta({ id: "Error" });

export const idParams = z.object({
  id: z.string().min(1),
});

const dateTime = z.iso.datetime();

// Enums

export const operatorRole = z.enum(["agent", "admin"]).meta({ id: "OperatorRole" });
export const conversationStatus = z
  .enum(["bot", "waiting", "assigned", "closed"])
  .meta({ id: "ConversationStatus" });
export const messageSender = z.enum(["visitor", "bot", "operator"]).meta({ id: "MessageSender" });
export const messageStatus = z.enum(["sent", "delivered", "read"]).meta({ id: "MessageStatus" });

// Tenant

export const tenant = z
  .object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    publicKey: z.string(),
    color: z.string(),
    welcomeText: z.string(),
  })
  .meta({ id: "Tenant" });

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #1f4e79");

export const tenantSettingsBody = z
  .object({
    name: z.string().trim().min(1).max(80),
    color: hexColor,
    welcomeText: z.string().trim().min(1).max(500),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Send at least one field")
  .meta({ id: "TenantSettingsBody" });

// Auth

export const loginBody = z
  .object({
    email: z.email().max(200),
    password: z.string().min(1).max(200),
  })
  .meta({ id: "LoginBody" });

export const operator = z
  .object({
    id: z.string(),
    email: z.string(),
    name: z.string(),
    role: operatorRole,
  })
  .meta({ id: "Operator" });

export const loginResponse = z
  .object({
    token: z.string(),
    operator,
  })
  .meta({ id: "LoginResponse" });

export const meResponse = z
  .object({
    operator,
    tenant,
  })
  .meta({ id: "MeResponse" });

// Conversations and messages

export const conversation = z
  .object({
    id: z.string(),
    visitorId: z.string(),
    status: conversationStatus,
    assignedOperatorId: z.string().nullable(),
    createdAt: dateTime,
    closedAt: dateTime.nullable(),
  })
  .meta({ id: "Conversation" });

export const message = z
  .object({
    id: z.string(),
    conversationId: z.string(),
    sender: messageSender,
    text: z.string(),
    // Only on some bot answers. The url may be a path on the tenant's own site.
    link: z.object({ label: z.string(), url: z.string() }).optional(),
    status: messageStatus,
    createdAt: dateTime,
  })
  .meta({ id: "Message" });

export const messageList = z.object({ items: z.array(message) }).meta({ id: "MessageList" });

// The widget also needs the status and the operator's name, to show who is in the chat
export const widgetMessageList = messageList
  .extend({ status: conversationStatus, operatorName: z.string().nullable() })
  .meta({ id: "WidgetMessageList" });

export const conversationListQuery = z.object({
  status: conversationStatus.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const conversationList = z
  .object({
    items: z.array(conversation),
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
  })
  .meta({ id: "ConversationList" });

// Widget

export const widgetHeaders = z.object({
  "x-public-key": z.string().min(1).meta({ description: "The tenant's public key" }),
});

export const widgetVisitorHeaders = widgetHeaders.extend({
  "x-visitor-id": z.string().min(1).meta({ description: "Visitor id returned when the conversation was created" }),
});

export const widgetConfig = z
  .object({
    name: z.string(),
    color: z.string(),
    welcomeText: z.string(),
  })
  .meta({ id: "WidgetConfig" });

export const createConversationResponse = z
  .object({
    conversation,
    visitorId: z.string(),
    visitorToken: z.string().meta({ description: "Token for the /visitor Socket.IO namespace" }),
  })
  .meta({ id: "CreateConversationResponse" });

// Knowledge base

export const knowledgeItem = z
  .object({
    id: z.string(),
    question: z.string(),
    answer: z.string(),
  })
  .meta({ id: "KnowledgeItem" });

export const knowledgeBody = z
  .object({
    question: z.string().trim().min(1).max(300),
    answer: z.string().trim().min(1).max(2000),
  })
  .meta({ id: "KnowledgeBody" });

export const knowledgeList = z.object({ items: z.array(knowledgeItem) }).meta({ id: "KnowledgeList" });

// Stats

export const statsQuery = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

export const statsResponse = z
  .object({
    days: z.number().meta({ description: "Conversations started in the last this many days" }),
    conversations: z.number().meta({ description: "Conversations where the visitor wrote at least one message" }),
    solvedByBot: z.number().meta({ description: "Of those, how many never went to a person" }),
    solvedByBotShare: z.number().nullable().meta({ description: "solvedByBot / conversations, from 0 to 1" }),
    avgFirstResponseSeconds: z
      .number()
      .nullable()
      .meta({ description: "Average time from joining the queue to the first operator reply" }),
  })
  .meta({ id: "Stats" });

// Types

export type ErrorResponse = z.infer<typeof errorResponse>;
export type Tenant = z.infer<typeof tenant>;
export type TenantSettingsBody = z.infer<typeof tenantSettingsBody>;
export type LoginBody = z.infer<typeof loginBody>;
export type Operator = z.infer<typeof operator>;
export type LoginResponse = z.infer<typeof loginResponse>;
export type MeResponse = z.infer<typeof meResponse>;
export type Conversation = z.infer<typeof conversation>;
export type Message = z.infer<typeof message>;
export type ConversationList = z.infer<typeof conversationList>;
export type WidgetMessageList = z.infer<typeof widgetMessageList>;
export type WidgetConfig = z.infer<typeof widgetConfig>;
export type CreateConversationResponse = z.infer<typeof createConversationResponse>;
export type KnowledgeItem = z.infer<typeof knowledgeItem>;
export type KnowledgeBody = z.infer<typeof knowledgeBody>;
export type StatsResponse = z.infer<typeof statsResponse>;
