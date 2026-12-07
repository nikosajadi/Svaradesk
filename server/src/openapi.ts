import { z } from "zod";
import { createDocument } from "zod-openapi";
import {
  conversation,
  conversationList,
  conversationListQuery,
  createConversationResponse,
  errorResponse,
  idParams,
  knowledgeBody,
  knowledgeItem,
  knowledgeList,
  loginBody,
  loginResponse,
  meResponse,
  messageList,
  statsQuery,
  statsResponse,
  tenant,
  tenantSettingsBody,
  widgetConfig,
  widgetHeaders,
  widgetMessageList,
  widgetVisitorHeaders,
} from "@svaradesk/shared";

// OpenAPI doc built from the same Zod schemas the routes use

const json = (schema: z.ZodType) => ({ "application/json": { schema } });
const ok = (schema: z.ZodType, description = "OK") => ({
  description,
  content: json(schema),
});
const err = (description: string) => ({
  description,
  content: json(errorResponse),
});

const bearer = [{ bearerAuth: [] }];
const authErrors = { "401": err("Missing or invalid token") };
const adminErrors = { ...authErrors, "403": err("Admins only") };

export const openApiDocument = createDocument({
  openapi: "3.1.0",
  info: {
    title: "Svaradesk API",
    version: "0.2.0",
    description:
      "Panel routes need a JWT from /api/auth/login. Widget routes need the tenant's public key. " +
      "Live chat events use Socket.IO (/visitor and /agent namespaces) and are not listed here.",
  },
  tags: [
    { name: "Health", description: "Is the server running" },
    {
      name: "Auth",
      description: "Operator login. Operators are the staff of a business, not the visitors.",
    },
    {
      name: "Widget",
      description: "Used by the chat on the business's website. Needs the public key, no login.",
    },
    {
      name: "Conversations",
      description: "Chats of your business, for the operator panel",
    },
    {
      name: "Knowledge",
      description: "The FAQ the bot can answer from. Admins only.",
    },
    { name: "Tenant", description: "Settings of your business. Admins only." },
    { name: "Stats", description: "Numbers about your chats. Admins only." },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  paths: {
    // Health
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Server and database status",
        description: "Use it to check that the server is up and can reach the database. Needs no login.",
        responses: {
          "200": ok(z.object({ status: z.literal("ok") })),
          "503": err("Database unreachable"),
        },
      },
    },

    // Auth
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Operator login",
        description:
          "Log in with email and password. Returns a token for all panel routes. Wrong email and wrong password give the same 401, so nobody can find out which emails exist.",
        requestBody: { content: json(loginBody) },
        responses: {
          "200": ok(loginResponse),
          "400": err("Invalid input"),
          "401": err("Wrong email or password"),
        },
      },
    },
    "/api/me": {
      get: {
        tags: ["Auth"],
        summary: "Current operator and tenant",
        description: "Who is logged in and which business they belong to. The panel calls it on start.",
        security: bearer,
        responses: { "200": ok(meResponse), ...authErrors },
      },
    },

    // Widget
    "/api/widget/config": {
      get: {
        tags: ["Widget"],
        summary: "Widget settings for a tenant",
        description:
          "Name, color and welcome text for the chat on a business's website. Called by the widget, not by people.",
        requestParams: { header: widgetHeaders },
        responses: {
          "200": ok(widgetConfig),
          "401": err("Unknown public key"),
        },
      },
    },
    "/api/widget/conversations": {
      post: {
        tags: ["Widget"],
        summary: "Start a conversation",
        description:
          "Starts a new chat for a visitor. Keep visitorId and visitorToken: the token opens the live chat over Socket.IO, and visitorId loads the messages later. Messages themselves are sent over Socket.IO, not REST.",
        requestParams: { header: widgetHeaders },
        responses: {
          "201": ok(createConversationResponse, "Created"),
          "401": err("Unknown public key"),
        },
      },
    },
    "/api/widget/conversations/{id}/messages": {
      get: {
        tags: ["Widget"],
        summary: "Messages and status of the visitor's conversation",
        description:
          "Everything in the visitor's chat, for example after a page reload or a lost connection. A visitor can only read their own chat: the visitor id must match.",
        requestParams: { header: widgetVisitorHeaders, path: idParams },
        responses: {
          "200": ok(widgetMessageList),
          "401": err("Unknown public key"),
          "404": err("Not found"),
        },
      },
    },

    // Conversations
    "/api/conversations": {
      get: {
        tags: ["Conversations"],
        summary: "List conversations",
        description:
          "Chats of your business, newest first, in pages. Filter by status, for example waiting to see the queue.",
        security: bearer,
        requestParams: { query: conversationListQuery },
        responses: {
          "200": ok(conversationList),
          "400": err("Invalid input"),
          ...authErrors,
        },
      },
    },
    "/api/conversations/{id}": {
      get: {
        tags: ["Conversations"],
        summary: "One conversation",
        description: "One chat of your business. A chat of another business gives 404, as if it did not exist.",
        security: bearer,
        requestParams: { path: idParams },
        responses: {
          "200": ok(conversation),
          ...authErrors,
          "404": err("Not found"),
        },
      },
    },
    "/api/conversations/{id}/messages": {
      get: {
        tags: ["Conversations"],
        summary: "Messages of a conversation",
        description: "All messages of one chat of your business, oldest first. Some bot messages have a link.",
        security: bearer,
        requestParams: { path: idParams },
        responses: {
          "200": ok(messageList),
          ...authErrors,
          "404": err("Not found"),
        },
      },
    },

    // Knowledge
    "/api/knowledge": {
      get: {
        tags: ["Knowledge"],
        summary: "List FAQ items",
        description: "The questions and answers the bot can use. Admins only.",
        security: bearer,
        responses: { "200": ok(knowledgeList), ...adminErrors },
      },
      post: {
        tags: ["Knowledge"],
        summary: "Create a FAQ item",
        description: "Adds a question and answer the bot can use. Admins only.",
        security: bearer,
        requestBody: { content: json(knowledgeBody) },
        responses: {
          "201": ok(knowledgeItem, "Created"),
          "400": err("Invalid input"),
          ...adminErrors,
        },
      },
    },
    "/api/knowledge/{id}": {
      put: {
        tags: ["Knowledge"],
        summary: "Update a FAQ item",
        description: "Changes a question and its answer. Admins only.",
        security: bearer,
        requestParams: { path: idParams },
        requestBody: { content: json(knowledgeBody) },
        responses: {
          "200": ok(knowledgeItem),
          "400": err("Invalid input"),
          ...adminErrors,
          "404": err("Not found"),
        },
      },
      delete: {
        tags: ["Knowledge"],
        summary: "Delete a FAQ item",
        description: "Removes a question and its answer. Admins only.",
        security: bearer,
        requestParams: { path: idParams },
        responses: {
          "204": { description: "Deleted" },
          ...adminErrors,
          "404": err("Not found"),
        },
      },
    },

    // Tenant
    "/api/tenant/settings": {
      put: {
        tags: ["Tenant"],
        summary: "Update tenant settings",
        description:
          "Changes the name, color or welcome text of the chat. Send only what you want to change. Admins only.",
        security: bearer,
        requestBody: { content: json(tenantSettingsBody) },
        responses: {
          "200": ok(tenant),
          "400": err("Invalid input"),
          ...adminErrors,
        },
      },
    },

    // Stats
    "/api/stats": {
      get: {
        tags: ["Stats"],
        summary: "Conversation numbers for the tenant",
        description:
          "How many chats there were, how many the bot solved without a person, and how fast operators answered. Admins only.",
        security: bearer,
        requestParams: { query: statsQuery },
        responses: {
          "200": ok(statsResponse),
          "400": err("Invalid input"),
          ...adminErrors,
        },
      },
    },
  },
});
