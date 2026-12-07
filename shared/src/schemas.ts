import { z } from "zod";

// Zod schemas used by the server for validation and for the OpenAPI doc.
// Panel and widget can import the same ones later.

// Common

export const errorResponse = z
  .object({
    error: z.string().meta({ description: "Short error message, like \"Not found\"" }),
    issues: z
      .array(
        z.object({
          path: z.string().meta({ description: 'The field that is wrong, like "email"' }),
          message: z.string().meta({ description: "What is wrong with it" }),
        }),
      )
      .optional()
      .meta({ description: "Only on 400 errors: one entry per wrong field" }),
  })
  .meta({ id: "Error", description: "Every error response has this shape" });

export const idParams = z.object({
  id: z.string().min(1).meta({ description: "The id of the item" }),
});

const dateTime = z.iso.datetime();

// Enums

export const operatorRole = z.enum(["agent", "admin"]).meta({
  id: "OperatorRole",
  description: "agent answers chats. admin does the same, and can also see stats and change the FAQ and settings.",
});
export const conversationStatus = z.enum(["bot", "waiting", "assigned", "closed"]).meta({
  id: "ConversationStatus",
  description:
    "bot: the bot is answering. waiting: in the queue for a person. assigned: an operator took it. " +
    "closed: finished. A chat only moves forward in this order.",
});
export const messageSender = z.enum(["visitor", "bot", "operator"]).meta({
  id: "MessageSender",
  description: "Who wrote the message: the visitor on the website, the bot, or an operator",
});
export const messageStatus = z.enum(["sent", "delivered", "read"]).meta({
  id: "MessageStatus",
  description: "The ticks: sent (saved), delivered (the other side got it), read (the other side saw it)",
});

// Tenant

export const tenant = z
  .object({
    id: z.string(),
    slug: z.string().meta({ description: "Short name used in URLs", example: "brisvik" }),
    name: z.string().meta({
      description: "The business name shown in the chat",
      example: "Brisvik",
    }),
    publicKey: z.string().meta({
      description: "Goes in the widget script tag (data-key). Safe to show on a website.",
      example: "pk_brisvik_demo",
    }),
    color: z.string().meta({
      description: "Main color of the chat, as hex",
      example: "#1f4e79",
    }),
    welcomeText: z.string().meta({ description: "First message a visitor sees in the chat" }),
  })
  .meta({
    id: "Tenant",
    description: "A business that uses Svaradesk. Each one only sees its own data.",
  });

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #1f4e79");

export const tenantSettingsBody = z
  .object({
    name: z.string().trim().min(1).max(80).meta({ description: "The business name shown in the chat" }),
    color: hexColor.meta({
      description: "Main color of the chat, like #1f4e79",
    }),
    welcomeText: z.string().trim().min(1).max(500).meta({ description: "First message a visitor sees" }),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Send at least one field")
  .meta({
    id: "TenantSettingsBody",
    description: "Send only the fields you want to change, at least one",
  });

// Auth

export const loginBody = z
  .object({
    email: z.email().max(200).meta({ example: "elsa@brisvik.example" }),
    password: z.string().min(1).max(200),
  })
  .meta({ id: "LoginBody" });

export const operator = z
  .object({
    id: z.string(),
    email: z.string(),
    name: z.string().meta({
      description: "Shown to the visitor when this operator joins the chat",
      example: "Elsa",
    }),
    role: operatorRole,
  })
  .meta({
    id: "Operator",
    description: "A staff member of a business who answers chats. Not the visitor.",
  });

export const loginResponse = z
  .object({
    token: z.string().meta({
      description: 'JWT. Send it as "Authorization: Bearer <token>" on panel routes.',
    }),
    operator,
  })
  .meta({ id: "LoginResponse" });

export const meResponse = z
  .object({
    operator,
    tenant,
  })
  .meta({
    id: "MeResponse",
    description: "Who is logged in, and which business they work for",
  });

// Conversations and messages

export const conversation = z
  .object({
    id: z.string(),
    visitorId: z.string().meta({
      description: "Random id of the visitor. Visitors have no account or name.",
    }),
    status: conversationStatus,
    assignedOperatorId: z.string().nullable().meta({ description: "The operator who took the chat, or null" }),
    createdAt: dateTime,
    closedAt: dateTime.nullable().meta({
      description: "When the chat was closed, or null while it is open",
    }),
  })
  .meta({
    id: "Conversation",
    description: "One chat between a visitor and the business",
  });

export const message = z
  .object({
    id: z.string(),
    conversationId: z.string(),
    sender: messageSender,
    text: z.string(),
    // Only on some bot answers
    link: z
      .object({
        label: z.string().meta({
          description: "Text the visitor sees",
          example: "Return policy",
        }),
        url: z.string().meta({
          description: "Where it goes. Can be a path on the business's own site.",
          example: "/demo/brisvik/shipping-returns/#return-policy",
        }),
      })
      .optional()
      .meta({
        description:
          "Only on some bot replies. A link to a page on the business's site, like the return policy. " +
          "Missing on all other messages.",
      }),
    status: messageStatus,
    createdAt: dateTime,
  })
  .meta({ id: "Message", description: "One message in a chat" });

export const messageList = z
  .object({ items: z.array(message).meta({ description: "Oldest first" }) })
  .meta({ id: "MessageList" });

// The widget also needs the status and the operator's name, to show who is in the chat
export const widgetMessageList = messageList
  .extend({
    status: conversationStatus,
    operatorName: z.string().nullable().meta({
      description: "Name of the operator in the chat, or null if none yet",
    }),
  })
  .meta({ id: "WidgetMessageList" });

export const conversationListQuery = z.object({
  status: conversationStatus.optional().meta({ description: "Only chats with this status. Leave out for all." }),
  page: z.coerce.number().int().min(1).default(1).meta({ description: "Page number, starting at 1" }),
  pageSize: z.coerce.number().int().min(1).max(100).default(20).meta({ description: "Chats per page, at most 100" }),
});

export const conversationList = z
  .object({
    items: z.array(conversation).meta({ description: "Newest first" }),
    page: z.number(),
    pageSize: z.number(),
    total: z.number().meta({ description: "All matching chats, on all pages" }),
  })
  .meta({ id: "ConversationList" });

// Widget

export const widgetHeaders = z.object({
  "x-public-key": z.string().min(1).meta({ description: "The tenant's public key" }),
});

export const widgetVisitorHeaders = widgetHeaders.extend({
  "x-visitor-id": z.string().min(1).meta({
    description: "Visitor id returned when the conversation was created",
  }),
});

export const widgetConfig = z
  .object({
    name: z.string().meta({ description: "The business name shown in the chat header" }),
    color: z.string().meta({ description: "Main color of the chat, as hex" }),
    welcomeText: z.string().meta({ description: "First message the visitor sees" }),
  })
  .meta({
    id: "WidgetConfig",
    description: "What the chat widget needs to look right for this business",
  });

export const createConversationResponse = z
  .object({
    conversation,
    visitorId: z.string().meta({
      description: "Keep it and send it as x-visitor-id to load the chat later",
    }),
    visitorToken: z.string().meta({ description: "Token for the /visitor Socket.IO namespace" }),
  })
  .meta({ id: "CreateConversationResponse" });

// Knowledge base

export const knowledgeItem = z
  .object({
    id: z.string(),
    question: z.string().meta({ example: "Do you ship abroad?" }),
    answer: z.string().meta({ example: "Yes, to all of the EU." }),
  })
  .meta({
    id: "KnowledgeItem",
    description: "One FAQ entry the bot can answer from",
  });

export const knowledgeBody = z
  .object({
    question: z.string().trim().min(1).max(300).meta({ description: "At most 300 characters" }),
    answer: z.string().trim().min(1).max(2000).meta({ description: "At most 2000 characters" }),
  })
  .meta({ id: "KnowledgeBody" });

export const knowledgeList = z.object({ items: z.array(knowledgeItem) }).meta({ id: "KnowledgeList" });

// Stats

export const statsQuery = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30).meta({ description: "How many days back, 1 to 365" }),
});

export const statsResponse = z
  .object({
    days: z.number().meta({
      description: "Conversations started in the last this many days",
    }),
    conversations: z.number().meta({
      description: "Conversations where the visitor wrote at least one message",
    }),
    solvedByBot: z.number().meta({ description: "Of those, how many never went to a person" }),
    solvedByBotShare: z.number().nullable().meta({ description: "solvedByBot / conversations, from 0 to 1" }),
    avgFirstResponseSeconds: z.number().nullable().meta({
      description: "Average time from joining the queue to the first operator reply",
    }),
  })
  .meta({
    id: "Stats",
    description: "How the chats went. Numbers are for this business only.",
  });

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
