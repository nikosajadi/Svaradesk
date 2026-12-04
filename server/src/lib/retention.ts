import type { PrismaClient } from "../generated/prisma/client.js";
import { logError } from "./log.js";

// Privacy: chats are deleted a while after they started, with all their
// messages (the foreign key cascades). Tenants, operators and the FAQ stay.

const DAY = 24 * 60 * 60 * 1000;

export async function deleteOldConversations(prisma: PrismaClient, days: number, now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - days * DAY);
  const { count } = await prisma.conversation.deleteMany({ where: { createdAt: { lt: cutoff } } });
  return count;
}

// Runs once at start and then once a day. Render's free plan sleeps and
// restarts the server, so the run at start matters most.
export function startRetention(prisma: PrismaClient, days: number) {
  const run = () =>
    deleteOldConversations(prisma, days)
      .then((count) => {
        if (count > 0) console.log(`Deleted ${count} conversations older than ${days} days`);
      })
      .catch((err) => logError("retention", err));

  void run();
  return setInterval(run, DAY).unref();
}
