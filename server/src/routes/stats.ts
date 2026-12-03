import { Router } from "express";
import { statsQuery, type StatsResponse } from "@svaradesk/shared";
import { prisma } from "../db.js";
import { getAuth, requireAdmin, requireAuth } from "../lib/auth.js";

// Numbers for the admin stats page, for the operator's own tenant only
export const statsRouter = Router();

statsRouter.get("/stats", requireAuth, requireAdmin, async (req, res) => {
  const { tenantId } = getAuth(req);
  const { days } = statsQuery.parse(req.query);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  // A chat only counts once the visitor has written something
  const where = { tenantId, createdAt: { gte: since }, messages: { some: { sender: "visitor" as const } } };

  const [conversations, solvedByBot, [firstResponse]] = await Promise.all([
    prisma.conversation.count({ where }),
    prisma.conversation.count({ where: { ...where, status: "bot" } }),
    prisma.$queryRaw<{ seconds: number | null }[]>`
      SELECT AVG(EXTRACT(EPOCH FROM (m.first_reply - c."waitingAt")))::float8 AS seconds
      FROM "Conversation" c
      JOIN (
        SELECT "conversationId", MIN("createdAt") AS first_reply
        FROM "Message"
        WHERE sender = 'operator'
        GROUP BY "conversationId"
      ) m ON m."conversationId" = c.id
      WHERE c."tenantId" = ${tenantId} AND c."createdAt" >= ${since} AND c."waitingAt" IS NOT NULL`,
  ]);

  const body: StatsResponse = {
    days,
    conversations,
    solvedByBot,
    solvedByBotShare: conversations > 0 ? solvedByBot / conversations : null,
    avgFirstResponseSeconds: firstResponse?.seconds ?? null,
  };
  res.json(body);
});
