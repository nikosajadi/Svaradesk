import { Router } from "express";
import { conversationListQuery, idParams } from "@svaradesk/shared";
import { prisma } from "../db.js";
import { getAuth, requireAuth } from "../lib/auth.js";
import { notFound } from "../lib/http.js";
import { conversationSelect, messageSelect } from "../lib/select.js";
import { messageDto } from "../socket/hub.js";

// Panel routes. Every query is limited to the tenant in the token.
export const conversationsRouter = Router();
conversationsRouter.use("/conversations", requireAuth);

// List with status filter and pagination
conversationsRouter.get("/conversations", async (req, res) => {
  const { tenantId } = getAuth(req);
  const { status, page, pageSize } = conversationListQuery.parse(req.query);
  const where = { tenantId, ...(status ? { status } : {}) };

  const [items, total] = await Promise.all([
    prisma.conversation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: conversationSelect,
    }),
    prisma.conversation.count({ where }),
  ]);
  res.json({ items, page, pageSize, total });
});

// One conversation
conversationsRouter.get("/conversations/:id", async (req, res) => {
  const { tenantId } = getAuth(req);
  const { id } = idParams.parse(req.params);

  const conversation = await prisma.conversation.findFirst({ where: { id, tenantId }, select: conversationSelect });
  if (!conversation) throw notFound();
  res.json(conversation);
});

// Messages of one conversation
conversationsRouter.get("/conversations/:id/messages", async (req, res) => {
  const { tenantId } = getAuth(req);
  const { id } = idParams.parse(req.params);

  const conversation = await prisma.conversation.findFirst({
    where: { id, tenantId },
    select: { id: true },
  });
  if (!conversation) throw notFound();

  const items = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
    select: messageSelect,
  });
  res.json({ items: items.map(messageDto) });
});
