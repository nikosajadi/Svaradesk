import type { RequestHandler } from "express";
import type { PrismaClient } from "../generated/prisma/client.js";
import { env } from "../env.js";
import { demoTenants } from "../seed/demo-data.js";
import { HttpError } from "./http.js";
import { logError } from "./log.js";

// Demo mode is for the public online demo. The demo passwords are public,
// so anyone can log in as an admin. Demo mode keeps chatting working but
// stops visitors from changing settings or the bot's FAQ, and clears old chats.

const HOUR = 60 * 60 * 1000;

// Put in front of routes that change a tenant. Reads env.demoMode on every
// request, so tests can turn it on and off.
export const blockInDemo: RequestHandler = (_req, _res, next) => {
  if (env.demoMode) throw new HttpError(403, "Disabled in the demo");
  next();
};

// Deletes demo chats with no new message for the given hours, with their
// messages. A chat that is still going on is kept. Other tenants are not touched.
export async function deleteIdleDemoConversations(prisma: PrismaClient, hours: number, now = new Date()) {
  const cutoff = new Date(now.getTime() - hours * HOUR);
  const { count } = await prisma.conversation.deleteMany({
    where: {
      tenant: { slug: { in: demoTenants.map((t) => t.slug) } },
      createdAt: { lt: cutoff },
      messages: { none: { createdAt: { gte: cutoff } } },
    },
  });
  return count;
}

// Runs once at start and then every hour. Render's free plan sleeps, so a
// fixed time like 3 am could be missed. Checking often means nothing is left.
export function startDemoCleanup(prisma: PrismaClient, hours: number) {
  const run = () =>
    deleteIdleDemoConversations(prisma, hours)
      .then((count) => {
        if (count > 0) console.log(`Deleted ${count} demo chats idle for ${hours} hours`);
      })
      .catch((err) => logError("demo cleanup", err));

  void run();
  return setInterval(run, HOUR).unref();
}
