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
const ok = (schema: z.ZodType, description = "OK") => ({ description, content: json(schema) });
const err = (description: string) => ({ description, content: json(errorResponse) });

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
        requestBody: { content: json(loginBody) },
        responses: { "200": ok(loginResponse), "400": err("Invalid input"), "401": err("Wrong email or password") },
      },
    },
    "/api/me": {
      get: {
        tags: ["Auth"],
        summary: "Current operator and tenant",
        security: bearer,
        responses: { "200": ok(meResponse), ...authErrors },
      },
    },

    // Widget
    "/api/widget/config": {
      get: {
        tags: ["Widget"],
        summary: "Widget settings for a tenant",
        requestParams: { header: widgetHeaders },
        responses: { "200": ok(widgetConfig), "401": err("Unknown public key") },
      },
    },
    "/api/widget/conversations": {
      post: {
        tags: ["Widget"],
        summary: "Start a conversation",
        requestParams: { header: widgetHeaders },
        responses: { "201": ok(createConversationResponse, "Created"), "401": err("Unknown public key") },
      },
    },
    "/api/widget/conversations/{id}/messages": {
      get: {
        tags: ["Widget"],
        summary: "Messages and status of the visitor's conversation",
        requestParams: { header: widgetVisitorHeaders, path: idParams },
        responses: { "200": ok(widgetMessageList), "401": err("Unknown public key"), "404": err("Not found") },
      },
    },

    // Conversations
    "/api/conversations": {
      get: {
        tags: ["Conversations"],
        summary: "List conversations",
        security: bearer,
        requestParams: { query: conversationListQuery },
        responses: { "200": ok(conversationList), "400": err("Invalid input"), ...authErrors },
      },
    },
    "/api/conversations/{id}": {
      get: {
        tags: ["Conversations"],
        summary: "One conversation",
        security: bearer,
        requestParams: { path: idParams },
        responses: { "200": ok(conversation), ...authErrors, "404": err("Not found") },
      },
    },
    "/api/conversations/{id}/messages": {
      get: {
        tags: ["Conversations"],
        summary: "Messages of a conversation",
        security: bearer,
        requestParams: { path: idParams },
        responses: { "200": ok(messageList), ...authErrors, "404": err("Not found") },
      },
    },

    // Knowledge
    "/api/knowledge": {
      get: {
        tags: ["Knowledge"],
        summary: "List FAQ items",
        security: bearer,
        responses: { "200": ok(knowledgeList), ...adminErrors },
      },
      post: {
        tags: ["Knowledge"],
        summary: "Create a FAQ item",
        security: bearer,
        requestBody: { content: json(knowledgeBody) },
        responses: { "201": ok(knowledgeItem, "Created"), "400": err("Invalid input"), ...adminErrors },
      },
    },
    "/api/knowledge/{id}": {
      put: {
        tags: ["Knowledge"],
        summary: "Update a FAQ item",
        security: bearer,
        requestParams: { path: idParams },
        requestBody: { content: json(knowledgeBody) },
        responses: { "200": ok(knowledgeItem), "400": err("Invalid input"), ...adminErrors, "404": err("Not found") },
      },
      delete: {
        tags: ["Knowledge"],
        summary: "Delete a FAQ item",
        security: bearer,
        requestParams: { path: idParams },
        responses: { "204": { description: "Deleted" }, ...adminErrors, "404": err("Not found") },
      },
    },

    // Tenant
    "/api/tenant/settings": {
      put: {
        tags: ["Tenant"],
        summary: "Update tenant settings",
        security: bearer,
        requestBody: { content: json(tenantSettingsBody) },
        responses: { "200": ok(tenant), "400": err("Invalid input"), ...adminErrors },
      },
    },

    // Stats
    "/api/stats": {
      get: {
        tags: ["Stats"],
        summary: "Conversation numbers for the tenant",
        security: bearer,
        requestParams: { query: statsQuery },
        responses: { "200": ok(statsResponse), "400": err("Invalid input"), ...adminErrors },
      },
    },
  },
});
