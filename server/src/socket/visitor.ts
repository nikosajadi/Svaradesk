import type { Namespace, Server, Socket } from "socket.io";
import {
  messageReadPayload,
  messageSendPayload,
  typingPayload,
  type Message,
  type SendAck,
  type VisitorClientToServer,
  type VisitorServerToClient,
} from "@svaradesk/shared";
import { keywordBot } from "../bot/keyword-bot.js";
import type { Bot } from "../bot/types.js";
import { prisma } from "../db.js";
import { messageSelect } from "../lib/select.js";
import { verifyVisitorToken, type VisitorInfo } from "../lib/visitor-token.js";

// The /visitor namespace, used by the chat widget.
// The room is taken from the verified token, never from the client.

type SocketData = { visitor: VisitorInfo };
type VisitorNamespace = Namespace<VisitorClientToServer, VisitorServerToClient, Record<string, never>, SocketData>;
type VisitorSocket = Socket<VisitorClientToServer, VisitorServerToClient, Record<string, never>, SocketData>;

export const conversationRoom = (id: string) => `conversation:${id}`;

type DbMessage = { id: string; conversationId: string; sender: Message["sender"]; text: string; status: Message["status"]; createdAt: Date };

function toDto(m: DbMessage): Message {
  return { ...m, createdAt: m.createdAt.toISOString() };
}

export function registerVisitorNamespace(io: Server, bot: Bot = keywordBot): VisitorNamespace {
  // The io server is untyped because it will host more namespaces later
  const nsp = io.of("/visitor") as unknown as VisitorNamespace;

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
    const { conversationId, tenantId } = socket.data.visitor;
    const room = conversationRoom(conversationId);
    socket.join(room);

    // Visitor sends a message
    socket.on("message:send", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      const parsed = messageSendPayload.safeParse(payload);
      if (!parsed.success) {
        reply({ ok: false, error: "Message must be 1 to 2000 characters" } satisfies SendAck);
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

        const message = toDto(
          await prisma.message.create({
            data: { conversationId, sender: "visitor", text: parsed.data.text },
            select: messageSelect,
          }),
        );
        nsp.to(room).emit("message:new", message);
        reply({ ok: true, message });

        // The bot only answers while no human is involved
        if (conversation.status === "bot") {
          await answerWithBot(nsp, bot, room, conversationId, tenantId, parsed.data.text);
        }
      } catch (err) {
        console.error(err);
        reply({ ok: false, error: "Could not send the message" });
      }
    });

    // Typing indicator, sent to everyone else in the room
    socket.on("typing", (payload) => {
      const parsed = typingPayload.safeParse(payload);
      if (!parsed.success) return;
      socket.to(room).emit("typing", { from: "visitor", isTyping: parsed.data.isTyping });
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

      await prisma.message.updateMany({ where: { id: { in: toMark.map((m) => m.id) } }, data: { status: "read" } });
      nsp.to(room).emit("message:read", { messageIds: toMark.map((m) => m.id) });
    });
  });

  return nsp;
}

async function answerWithBot(
  nsp: VisitorNamespace,
  bot: Bot,
  room: string,
  conversationId: string,
  tenantId: string,
  question: string,
) {
  const knowledge = await prisma.knowledgeItem.findMany({
    where: { tenantId },
    select: { question: true, answer: true },
  });
  const { answer, handoff } = bot.answer(question, knowledge);

  const botMessage = toDto(
    await prisma.message.create({
      data: { conversationId, sender: "bot", text: answer },
      select: messageSelect,
    }),
  );

  if (handoff) {
    await prisma.conversation.update({ where: { id: conversationId }, data: { status: "waiting" } });
  }
  nsp.to(room).emit("message:new", botMessage);
  if (handoff) nsp.to(room).emit("conversation:status", { status: "waiting" });
}
