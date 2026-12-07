import { randomUUID } from "node:crypto";
import { Router, type Request } from "express";
import { idParams, widgetHeaders, widgetVisitorHeaders } from "@svaradesk/shared";
import { prisma } from "../db.js";
import { HttpError, notFound } from "../lib/http.js";
import { conversationSelect, messageSelect } from "../lib/select.js";
import { signVisitorToken } from "../lib/visitor-token.js";
import { messageDto } from "../socket/hub.js";

// Public routes for the chat widget. The tenant is found by its public key.
export const widgetRouter = Router();

async function tenantFromKey(req: Request) {
  const { "x-public-key": publicKey } = widgetHeaders.parse(req.headers);
  const tenant = await prisma.tenant.findUnique({ where: { publicKey } });
  if (!tenant) throw new HttpError(401, "Unknown public key");
  return tenant;
}

// Widget config
widgetRouter.get("/widget/config", async (req, res) => {
  const tenant = await tenantFromKey(req);
  res.json({ name: tenant.name, color: tenant.color, welcomeText: tenant.welcomeText });
});

// Start a conversation. The visitor id works like a password for this chat,
// and the visitor token is used to connect to the /visitor socket namespace.
widgetRouter.post("/widget/conversations", async (req, res) => {
  const tenant = await tenantFromKey(req);
  const visitorId = randomUUID();

  const conversation = await prisma.conversation.create({
    data: { tenantId: tenant.id, visitorId },
    select: conversationSelect,
  });
  const visitorToken = signVisitorToken({ visitorId, conversationId: conversation.id, tenantId: tenant.id });
  res.status(201).json({ conversation, visitorId, visitorToken });
});

// Messages of the visitor's own conversation
widgetRouter.get("/widget/conversations/:id/messages", async (req, res) => {
  const tenant = await tenantFromKey(req);
  const { "x-visitor-id": visitorId } = widgetVisitorHeaders.parse(req.headers);
  const { id } = idParams.parse(req.params);

  const conversation = await prisma.conversation.findFirst({
    where: { id, tenantId: tenant.id, visitorId },
    select: { id: true, status: true, assignedOperator: { select: { name: true } } },
  });
  if (!conversation) throw notFound();

  const items = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
    select: messageSelect,
  });
  res.json({
    items: items.map(messageDto),
    status: conversation.status,
    operatorName: conversation.assignedOperator?.name ?? null,
  });
});
