import type { Socket } from "socket.io";
import {
  messageReadPayload,
  messageSendPayload,
  typingPayload,
  type Ack,
  type SendAck,
  type VisitorClientToServer,
  type VisitorServerToClient,
} from "@svaradesk/shared";
import { matchHandoffRule, rulesFor, SENSITIVE_ANSWER } from "../bot/handoff-rules.js";
import { intentBot } from "../bot/intents/index.js";
import type { Bot, BotReply } from "../bot/types.js";
import { HISTORY_LENGTH } from "../bot/ai/ai-bot.js";
import { prisma } from "../db.js";
import { env } from "../env.js";
import { logError } from "../lib/log.js";
import { createRateLimiter, type RateLimiter } from "../lib/rate-limit.js";
import { messageSelect } from "../lib/select.js";
import { statusBefore } from "../lib/status.js";
import { verifyVisitorToken, type VisitorInfo } from "../lib/visitor-token.js";
import { conversationRoom, messageDto, sendMessage, sendQueue, sendRead, sendStatus, sendTyping, type Hub } from "./hub.js";

// The /visitor namespace, used by the chat widget.
// The room is taken from the verified token, never from the client.

type VisitorSocket = Socket<VisitorClientToServer, VisitorServerToClient, Record<string, never>, { visitor: VisitorInfo }>;

export function registerVisitorNamespace(
  hub: Hub,
  bot: Bot = intentBot,
  limiter: RateLimiter = createRateLimiter(env.visitorMessagesPerMinute, 60_000),
) {
  const nsp = hub.visitor;

  // Socket auth
  nsp.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== "string") throw new Error("missing token");
      const visitor = verifyVisitorToken(token);

      // The conversation must still exist and belong to this visitor and tenant
      const conversation = await prisma.conversation.findFirst({
        where: { id: visitor.conversationId, tenantId: visitor.tenantId, visitorId: visitor.visitorId },
        select: { id: true },
      });
      if (!conversation) throw new Error("unknown conversation");

      socket.data.visitor = visitor;
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  nsp.on("connection", (socket: VisitorSocket) => {
    const { conversationId, tenantId, visitorId } = socket.data.visitor;
    socket.join(conversationRoom(conversationId));

    // Visitor sends a message
    socket.on("message:send", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      const parsed = messageSendPayload.safeParse(payload);
      if (!parsed.success) {
        reply({ ok: false, error: "Message must be 1 to 2000 characters" } satisfies SendAck);
        return;
      }
      // Per visitor, so two tabs of the same chat share one limit
      if (!limiter.allow(visitorId)) {
        reply({ ok: false, error: "You're sending messages too fast. Please wait a moment." });
        return;
      }

      try {
        const conversation = await prisma.conversation.findUniqueOrThrow({
          where: { id: conversationId },
          select: { status: true },
        });
        if (conversation.status === "closed") {
          reply({ ok: false, error: "This conversation is closed" });
          return;
        }

        const message = messageDto(
          await prisma.message.create({
            data: { conversationId, sender: "visitor", text: parsed.data.text },
            select: messageSelect,
          }),
        );
        sendMessage(hub, message);
        reply({ ok: true, message });

        // The bot only answers while no human is involved
        if (conversation.status === "bot") {
          await answerWithBot(hub, bot, { conversationId, tenantId, question: parsed.data.text, questionId: message.id });
        }
        // Keep the last message in the queue up to date
        if (conversation.status === "waiting") await sendQueue(hub, tenantId);
      } catch (err) {
        logError("visitor message:send", err);
        reply({ ok: false, error: "Could not send the message" });
      }
    });

    // Visitor presses "Talk to a person"
    socket.on("handoff:request", async (ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      try {
        const moved = await prisma.conversation.updateMany({
          where: { id: conversationId, status: statusBefore("waiting") },
          data: { status: "waiting", waitingAt: new Date() },
        });
        if (moved.count === 1) {
          sendStatus(hub, { id: conversationId, tenantId, status: "waiting", assignedOperatorId: null }, null);
          await sendQueue(hub, tenantId);
          reply({ ok: true } satisfies Ack);
          return;
        }

        // Already waiting or with an operator is fine, closed is not
        const current = await prisma.conversation.findUniqueOrThrow({ where: { id: conversationId }, select: { status: true } });
        reply(current.status === "closed" ? { ok: false, error: "This conversation is closed" } : { ok: true });
      } catch (err) {
        logError("visitor handoff:request", err);
        reply({ ok: false, error: "Could not reach a person" });
      }
    });

    // Typing indicator, sent to everyone else in the conversation
    socket.on("typing", (payload) => {
      const parsed = typingPayload.safeParse(payload);
      if (!parsed.success) return;
      sendTyping(hub, conversationId, "visitor", parsed.data.isTyping, socket.id);
    });

    // Visitor has seen bot or operator messages
    socket.on("message:read", async (payload) => {
      const parsed = messageReadPayload.safeParse(payload);
      if (!parsed.success) return;

      const where = {
        id: { in: parsed.data.messageIds },
        conversationId,
        sender: { not: "visitor" as const },
        status: { not: "read" as const },
      };
      const toMark = await prisma.message.findMany({ where, select: { id: true } });
      if (toMark.length === 0) return;

      const ids = toMark.map((m) => m.id);
      await prisma.message.updateMany({ where: { id: { in: ids } }, data: { status: "read" } });
      sendRead(hub, conversationId, ids);
    });
  });
}

type BotTurn = { conversationId: string; tenantId: string; question: string; questionId: string };

// The bot's turn: sensitive topics go straight to a person, everything else to the bot
async function answerWithBot(hub: Hub, bot: Bot, { conversationId, tenantId, question, questionId }: BotTurn) {
  const tenant = await prisma.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: {
      slug: true,
      knowledge: { select: { question: true, answer: true } },
      handoffRules: { select: { topic: true, phrases: true } },
    },
  });
  const rules = rulesFor(tenant.handoffRules);

  let reply: BotReply;
  if (matchHandoffRule(question, rules)) {
    reply = { answer: SENSITIVE_ANSWER, handoff: true };
  } else {
    // The last few messages before this question, oldest first
    const history = await prisma.message.findMany({
      where: { conversationId, id: { not: questionId } },
      orderBy: { createdAt: "desc" },
      take: HISTORY_LENGTH,
      select: { sender: true, text: true },
    });
    reply = await bot.answer(question, tenant.knowledge, {
      tenant: tenant.slug,
      history: history.reverse(),
      sensitiveTopics: rules.map((r) => r.topic),
    });
  }

  const botMessage = messageDto(
    await prisma.message.create({
      data: { conversationId, sender: "bot", text: reply.answer, linkLabel: reply.link?.label, linkUrl: reply.link?.url },
      select: messageSelect,
    }),
  );

  // Only move to waiting if nothing else changed the status in the meantime
  const moved = reply.handoff
    ? await prisma.conversation.updateMany({
        where: { id: conversationId, status: statusBefore("waiting") },
        data: { status: "waiting", waitingAt: new Date() },
      })
    : { count: 0 };

  sendMessage(hub, botMessage);
  if (moved.count === 1) {
    sendStatus(hub, { id: conversationId, tenantId, status: "waiting", assignedOperatorId: null }, null);
    await sendQueue(hub, tenantId);
  }
}
