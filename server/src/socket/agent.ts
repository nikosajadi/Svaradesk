import type { Socket } from "socket.io";
import {
  agentReadPayload,
  agentSendPayload,
  agentTypingPayload,
  conversationIdPayload,
  type Ack,
  type AgentClientToServer,
  type AgentServerToClient,
  type ClaimAck,
  type SendAck,
} from "@svaradesk/shared";
import { prisma } from "../db.js";
import { verifyToken } from "../lib/auth.js";
import { logError } from "../lib/log.js";
import { conversationSelect, messageSelect } from "../lib/select.js";
import { statusBefore } from "../lib/status.js";
import {
  agentsRoom,
  conversationDto,
  conversationRoom,
  loadQueue,
  messageDto,
  sendMessage,
  sendQueue,
  sendRead,
  sendStatus,
  sendTyping,
  type AgentData,
  type Hub,
} from "./hub.js";
import { addOnline, onlineOperators, removeOnline } from "./presence.js";

// The /agent namespace, used by the operator panel.
// tenantId comes from the operator's JWT. Every query is limited to it.

type AgentSocket = Socket<AgentClientToServer, AgentServerToClient, Record<string, never>, AgentData>;

const noop = () => {};

export function registerAgentNamespace(hub: Hub) {
  const nsp = hub.agent;

  // Socket auth: the same JWT the panel uses for the REST API
  nsp.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (typeof token !== "string") throw new Error("missing token");
      const auth = verifyToken(token);

      const operator = await prisma.operator.findFirst({
        where: { id: auth.operatorId, tenantId: auth.tenantId },
        select: { name: true },
      });
      if (!operator) throw new Error("unknown operator");

      socket.data.agent = { ...auth, name: operator.name };
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  nsp.on("connection", async (socket: AgentSocket) => {
    const { operatorId, tenantId, name } = socket.data.agent;
    socket.join(agentsRoom(tenantId));

    // Presence
    addOnline(tenantId, operatorId, name);
    nsp.to(agentsRoom(tenantId)).emit("agent:presence", { operators: onlineOperators(tenantId) });
    socket.on("disconnect", () => {
      removeOnline(tenantId, operatorId);
      nsp.to(agentsRoom(tenantId)).emit("agent:presence", { operators: onlineOperators(tenantId) });
    });

    // Follow one conversation. Any operator of the tenant may look at it.
    socket.on("conversation:open", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : noop;
      const parsed = conversationIdPayload.safeParse(payload);
      if (!parsed.success) return reply({ ok: false, error: "Missing conversation id" } satisfies Ack);

      const found = await prisma.conversation.findFirst({
        where: { id: parsed.data.conversationId, tenantId },
        select: { id: true },
      });
      if (!found) return reply({ ok: false, error: "Conversation not found" });

      // One conversation at a time per socket
      for (const room of socket.rooms) {
        if (room.startsWith("conversation:")) socket.leave(room);
      }
      socket.join(conversationRoom(found.id));
      reply({ ok: true });
    });

    // Claim a waiting conversation. The WHERE on status makes this atomic:
    // if two operators claim at once, only one UPDATE matches the row.
    socket.on("conversation:claim", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : noop;
      const parsed = conversationIdPayload.safeParse(payload);
      if (!parsed.success) return reply({ ok: false, error: "Missing conversation id" } satisfies ClaimAck);
      const id = parsed.data.conversationId;

      try {
        const claimed = await prisma.conversation.updateMany({
          where: { id, tenantId, status: statusBefore("assigned") },
          data: { status: "assigned", assignedOperatorId: operatorId },
        });
        if (claimed.count === 0) {
          const exists = await prisma.conversation.findFirst({ where: { id, tenantId }, select: { id: true } });
          return reply({ ok: false, error: exists ? "Already taken" : "Conversation not found" });
        }

        const conversation = conversationDto(
          await prisma.conversation.findUniqueOrThrow({ where: { id }, select: conversationSelect }),
        );
        sendStatus(hub, { ...conversation, tenantId }, name);
        await sendQueue(hub, tenantId);
        reply({ ok: true, conversation });
      } catch (err) {
        logError("agent conversation:claim", err);
        reply({ ok: false, error: "Could not claim the conversation" });
      }
    });

    // Close a conversation. Only the operator who has it can close it.
    socket.on("conversation:close", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : noop;
      const parsed = conversationIdPayload.safeParse(payload);
      if (!parsed.success) return reply({ ok: false, error: "Missing conversation id" } satisfies Ack);
      const id = parsed.data.conversationId;

      const closed = await prisma.conversation.updateMany({
        where: { id, tenantId, status: statusBefore("closed"), assignedOperatorId: operatorId },
        data: { status: "closed", closedAt: new Date() },
      });
      if (closed.count === 0) return reply({ ok: false, error: "Only the assigned operator can close this conversation" });

      sendStatus(hub, { id, tenantId, status: "closed", assignedOperatorId: operatorId }, null);
      reply({ ok: true });
    });

    // Operator replies
    socket.on("message:send", async (payload, ack) => {
      const reply = typeof ack === "function" ? ack : noop;
      const parsed = agentSendPayload.safeParse(payload);
      if (!parsed.success) return reply({ ok: false, error: "Message must be 1 to 2000 characters" } satisfies SendAck);
      const { conversationId, text } = parsed.data;

      try {
        const mine = await prisma.conversation.findFirst({
          where: { id: conversationId, tenantId, status: "assigned", assignedOperatorId: operatorId },
          select: { id: true },
        });
        if (!mine) return reply({ ok: false, error: "Claim the conversation before replying" });

        const message = messageDto(
          await prisma.message.create({ data: { conversationId, sender: "operator", text }, select: messageSelect }),
        );
        sendTyping(hub, conversationId, "operator", false, socket.id);
        sendMessage(hub, message);
        reply({ ok: true, message });
      } catch (err) {
        logError("agent message:send", err);
        reply({ ok: false, error: "Could not send the message" });
      }
    });

    // Typing, only in a conversation this socket has opened
    socket.on("typing", (payload) => {
      const parsed = agentTypingPayload.safeParse(payload);
      if (!parsed.success) return;
      const { conversationId, isTyping } = parsed.data;
      if (!socket.rooms.has(conversationRoom(conversationId))) return;
      sendTyping(hub, conversationId, "operator", isTyping, socket.id);
    });

    // The assigned operator has seen the visitor's messages
    socket.on("message:read", async (payload) => {
      const parsed = agentReadPayload.safeParse(payload);
      if (!parsed.success) return;
      const { conversationId, messageIds } = parsed.data;

      const mine = await prisma.conversation.findFirst({
        where: { id: conversationId, tenantId, assignedOperatorId: operatorId },
        select: { id: true },
      });
      if (!mine) return;

      const where = { id: { in: messageIds }, conversationId, sender: "visitor" as const, status: { not: "read" as const } };
      const toMark = await prisma.message.findMany({ where, select: { id: true } });
      if (toMark.length === 0) return;

      const ids = toMark.map((m) => m.id);
      await prisma.message.updateMany({ where: { id: { in: ids } }, data: { status: "read" } });
      sendRead(hub, conversationId, ids);
    });

    // The queue as it is right now. Also sent again after a reconnect.
    socket.emit("queue:updated", { items: await loadQueue(tenantId) });
  });
}
