import { describe, expect, it } from "vitest";
import { deleteOldConversations } from "../src/lib/retention.js";
import { prisma } from "./helpers.js";

const DAY = 24 * 60 * 60 * 1000;

describe("deleting old conversations", () => {
  it("deletes chats older than the limit with their messages, and keeps the rest", async () => {
    const tenant = await prisma.tenant.findUniqueOrThrow({ where: { slug: "brisvik" } });
    const make = (daysAgo: number) =>
      prisma.conversation.create({
        data: {
          tenantId: tenant.id,
          visitorId: "retention",
          createdAt: new Date(Date.now() - daysAgo * DAY),
          messages: { create: { sender: "visitor", text: "x" } },
        },
      });
    const old = await make(61);
    const recent = await make(59);
    const counts = () => Promise.all([prisma.tenant.count(), prisma.operator.count(), prisma.knowledgeItem.count()]);
    const before = await counts();

    const deleted = await deleteOldConversations(prisma, 60);

    expect(deleted).toBeGreaterThanOrEqual(1);
    expect(await prisma.conversation.findUnique({ where: { id: old.id } })).toBeNull();
    expect(await prisma.message.count({ where: { conversationId: old.id } })).toBe(0);
    expect(await prisma.conversation.findUnique({ where: { id: recent.id } })).not.toBeNull();
    // Tenants, operators and the FAQ stay
    expect(await counts()).toEqual(before);
  });
});
