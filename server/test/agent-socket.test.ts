import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { io as connectClient, type Socket } from "socket.io-client";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Ack, ClaimAck, Message, OnlineOperator, QueueItem, SendAck } from "@svaradesk/shared";
import { createSocketServer } from "../src/socket/index.js";
import { app, keys, login, prisma, users } from "./helpers.js";

// Real HTTP + Socket.IO server on a random port

let httpServer: HttpServer;
let base: string;
const clients: Socket[] = [];

beforeAll(async () => {
  httpServer = createServer(app);
  createSocketServer(httpServer);
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  base = `http://127.0.0.1:${(httpServer.address() as AddressInfo).port}`;
});

afterEach(() => {
  for (const c of clients.splice(0)) c.disconnect();
});

afterAll(async () => {
  await new Promise((resolve) => httpServer.close(resolve));
});

function connect(namespace: "/agent" | "/visitor", token: string): Promise<Socket> {
  const socket = connectClient(base + namespace, { auth: { token }, transports: ["websocket"], forceNew: true });
  clients.push(socket);
  return new Promise((resolve, reject) => {
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", reject);
  });
}

const agent = async (email: string) => connect("/agent", await login(email));

// Resolves with the first event that matches, or fails after 2 seconds
function nextEvent<T>(socket: Socket, event: string, match: (data: T) => boolean = () => true): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`No ${event} event`)), 2000);
    const handler = (data: T) => {
      if (!match(data)) return;
      clearTimeout(timer);
      socket.off(event, handler);
      resolve(data);
    };
    socket.on(event, handler);
  });
}

// A visitor who has asked for a person, so the chat is in the queue
async function waitingChat(publicKey: string) {
  const res = await request(app).post("/api/widget/conversations").set("x-public-key", publicKey);
  const conversationId: string = res.body.conversation.id;
  const visitor = await connect("/visitor", res.body.visitorToken);
  await visitor.emitWithAck("message:send", { text: "Hi there" });
  const ack: Ack = await visitor.emitWithAck("handoff:request");
  expect(ack.ok).toBe(true);
  return { conversationId, visitor };
}

describe("/agent namespace", () => {
  it("rejects a missing token and a visitor token", async () => {
    await expect(connect("/agent", "nope")).rejects.toThrow("unauthorized");
    const res = await request(app).post("/api/widget/conversations").set("x-public-key", keys.brisvik);
    await expect(connect("/agent", res.body.visitorToken)).rejects.toThrow("unauthorized");
  });

  it("shows who is online in the same tenant only", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const maja = await agent(users.liyanAdmin);
    const elsaSees = nextEvent<{ operators: OnlineOperator[] }>(elsa, "agent:presence", (d) =>
      d.operators.some((o) => o.name === "Oskar Berg"),
    );
    let majaSawBrisvik = false;
    maja.on("agent:presence", (d: { operators: OnlineOperator[] }) => {
      if (d.operators.some((o) => o.name === "Oskar Berg")) majaSawBrisvik = true;
    });

    const oskar = await agent(users.brisvikAgent);
    expect((await elsaSees).operators.map((o) => o.name)).toEqual(["Elsa Lind", "Oskar Berg"]);

    // Oskar goes offline
    const gone = nextEvent<{ operators: OnlineOperator[] }>(elsa, "agent:presence", (d) => d.operators.length === 1);
    oskar.disconnect();
    expect((await gone).operators.map((o) => o.name)).toEqual(["Elsa Lind"]);
    expect(majaSawBrisvik).toBe(false);
  });

  it("puts a chat in the queue when the visitor asks for a person", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const maja = await agent(users.liyanAdmin);
    let majaSaw = false;

    const res = await request(app).post("/api/widget/conversations").set("x-public-key", keys.brisvik);
    const id: string = res.body.conversation.id;
    maja.on("queue:updated", (d: { items: QueueItem[] }) => {
      if (d.items.some((c) => c.id === id)) majaSaw = true;
    });
    const queued = nextEvent<{ items: QueueItem[] }>(elsa, "queue:updated", (d) => d.items.some((c) => c.id === id));
    const visitor = await connect("/visitor", res.body.visitorToken);
    const statusEvent = nextEvent(visitor, "conversation:status");

    await visitor.emitWithAck("message:send", { text: "Can I talk to someone?" });
    await visitor.emitWithAck("handoff:request");

    const item = (await queued).items.find((c) => c.id === id);
    expect(item).toMatchObject({ status: "waiting", lastMessage: "Can I talk to someone?" });
    expect(await statusEvent).toEqual({ status: "waiting", operatorName: null });
    expect(majaSaw).toBe(false);
  });

  // The important one: two operators click "claim" at the same moment
  it("lets only one operator win a claim", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const oskar = await agent(users.brisvikAgent);

    for (let round = 0; round < 5; round++) {
      const { conversationId } = await waitingChat(keys.brisvik);

      const [a, b]: ClaimAck[] = await Promise.all([
        elsa.emitWithAck("conversation:claim", { conversationId }),
        oskar.emitWithAck("conversation:claim", { conversationId }),
      ]);

      const winners = [a, b].filter((r) => r.ok);
      const losers = [a, b].filter((r) => !r.ok);
      expect(winners).toHaveLength(1);
      expect(losers).toEqual([{ ok: false, error: "Already taken" }]);

      const saved = await prisma.conversation.findUniqueOrThrow({ where: { id: conversationId } });
      const winnerEmail = a.ok ? users.brisvikAdmin : users.brisvikAgent;
      const winner = await prisma.operator.findUniqueOrThrow({ where: { email: winnerEmail } });
      expect(saved.status).toBe("assigned");
      expect(saved.assignedOperatorId).toBe(winner.id);
    }
  });

  it("does not let another tenant claim the chat", async () => {
    const maja = await agent(users.liyanAdmin);
    const { conversationId } = await waitingChat(keys.brisvik);
    const ack: ClaimAck = await maja.emitWithAck("conversation:claim", { conversationId });
    expect(ack).toEqual({ ok: false, error: "Conversation not found" });
    const open: Ack = await maja.emitWithAck("conversation:open", { conversationId });
    expect(open.ok).toBe(false);
  });

  it("runs a full chat: claim, reply, typing, read ticks and close", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const { conversationId, visitor } = await waitingChat(keys.brisvik);

    // Claim: the visitor sees who joined
    const joined = nextEvent(visitor, "conversation:status");
    const claim: ClaimAck = await elsa.emitWithAck("conversation:claim", { conversationId });
    expect(claim.ok).toBe(true);
    expect(await joined).toEqual({ status: "assigned", operatorName: "Elsa Lind" });
    expect((await elsa.emitWithAck("conversation:open", { conversationId })).ok).toBe(true);

    // Operator reply reaches the visitor
    const gotReply = nextEvent<Message>(visitor, "message:new", (m) => m.sender === "operator");
    const sent: SendAck = await elsa.emitWithAck("message:send", { conversationId, text: "Hi, I am Elsa" });
    expect(sent.ok).toBe(true);
    expect((await gotReply).text).toBe("Hi, I am Elsa");

    // Typing both ways
    const visitorSeesTyping = nextEvent(visitor, "typing");
    elsa.emit("typing", { conversationId, isTyping: true });
    expect(await visitorSeesTyping).toEqual({ from: "operator", isTyping: true });

    const elsaSeesTyping = nextEvent(elsa, "typing");
    visitor.emit("typing", { isTyping: true });
    expect(await elsaSeesTyping).toEqual({ conversationId, from: "visitor", isTyping: true });

    // The visitor's message reaches the operator, who marks it read
    const elsaGets = nextEvent<Message>(elsa, "message:new", (m) => m.sender === "visitor");
    await visitor.emitWithAck("message:send", { text: "Thanks!" });
    const visitorMsg = await elsaGets;

    const tick = nextEvent(visitor, "message:read");
    elsa.emit("message:read", { conversationId, messageIds: [visitorMsg.id] });
    expect(await tick).toEqual({ messageIds: [visitorMsg.id] });

    // Close: the visitor can no longer write
    const closed = nextEvent(visitor, "conversation:status");
    const closeAck: Ack = await elsa.emitWithAck("conversation:close", { conversationId });
    expect(closeAck.ok).toBe(true);
    expect(await closed).toEqual({ status: "closed", operatorName: null });
    const late: SendAck = await visitor.emitWithAck("message:send", { text: "Hello?" });
    expect(late.ok).toBe(false);
  });

  it("refuses replies and close from an operator who has not claimed the chat", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const oskar = await agent(users.brisvikAgent);
    const { conversationId } = await waitingChat(keys.brisvik);

    const early: SendAck = await oskar.emitWithAck("message:send", { conversationId, text: "Hi" });
    expect(early).toEqual({ ok: false, error: "Claim the conversation before replying" });

    await elsa.emitWithAck("conversation:claim", { conversationId });
    const notHis: Ack = await oskar.emitWithAck("conversation:close", { conversationId });
    expect(notHis.ok).toBe(false);
  });

  it("sends the missed queue again after a reconnect", async () => {
    const elsa = await agent(users.brisvikAdmin);
    elsa.disconnect();

    // A chat joins the queue while Elsa is offline
    const { conversationId } = await waitingChat(keys.brisvik);

    const queue = nextEvent<{ items: QueueItem[] }>(elsa, "queue:updated");
    elsa.connect();
    expect((await queue).items.map((c) => c.id)).toContain(conversationId);
  });

  it("shows the operator name in the widget history after a refresh", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const res = await request(app).post("/api/widget/conversations").set("x-public-key", keys.brisvik);
    const visitor = await connect("/visitor", res.body.visitorToken);
    await visitor.emitWithAck("handoff:request");
    await elsa.emitWithAck("conversation:claim", { conversationId: res.body.conversation.id });

    const history = await request(app)
      .get(`/api/widget/conversations/${res.body.conversation.id}/messages`)
      .set("x-public-key", keys.brisvik)
      .set("x-visitor-id", res.body.visitorId);
    expect(history.body).toMatchObject({ status: "assigned", operatorName: "Elsa Lind" });
  });
});

// The same rules, through the real socket events
describe("status only moves forward", () => {
  it("saves when the chat joined the queue", async () => {
    const { conversationId } = await waitingChat(keys.brisvik);
    const saved = await prisma.conversation.findUniqueOrThrow({ where: { id: conversationId } });
    expect(saved.status).toBe("waiting");
    expect(saved.waitingAt).toBeInstanceOf(Date);
  });

  it("cannot claim a chat that is still with the bot", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const res = await request(app).post("/api/widget/conversations").set("x-public-key", keys.brisvik);
    const conversationId: string = res.body.conversation.id;

    const ack: ClaimAck = await elsa.emitWithAck("conversation:claim", { conversationId });
    expect(ack.ok).toBe(false);
    const saved = await prisma.conversation.findUniqueOrThrow({ where: { id: conversationId } });
    expect(saved.status).toBe("bot");
  });

  it("cannot close a chat nobody has claimed", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const { conversationId } = await waitingChat(keys.brisvik);

    const ack: Ack = await elsa.emitWithAck("conversation:close", { conversationId });
    expect(ack.ok).toBe(false);
    const saved = await prisma.conversation.findUniqueOrThrow({ where: { id: conversationId } });
    expect(saved.status).toBe("waiting");
  });

  it("does not send a claimed chat back to the queue when the visitor asks again", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const { conversationId, visitor } = await waitingChat(keys.brisvik);
    await elsa.emitWithAck("conversation:claim", { conversationId });

    const again: Ack = await visitor.emitWithAck("handoff:request");
    expect(again.ok).toBe(true);
    const saved = await prisma.conversation.findUniqueOrThrow({ where: { id: conversationId } });
    const elsaRow = await prisma.operator.findUniqueOrThrow({ where: { email: users.brisvikAdmin } });
    expect(saved.status).toBe("assigned");
    expect(saved.assignedOperatorId).toBe(elsaRow.id);
  });

  it("keeps a closed chat closed", async () => {
    const elsa = await agent(users.brisvikAdmin);
    const oskar = await agent(users.brisvikAgent);
    const { conversationId, visitor } = await waitingChat(keys.brisvik);
    await elsa.emitWithAck("conversation:claim", { conversationId });
    expect((await elsa.emitWithAck("conversation:close", { conversationId })).ok).toBe(true);

    const claim: ClaimAck = await oskar.emitWithAck("conversation:claim", { conversationId });
    const closeAgain: Ack = await elsa.emitWithAck("conversation:close", { conversationId });
    const handoff: Ack = await visitor.emitWithAck("handoff:request");
    expect(claim.ok).toBe(false);
    expect(closeAgain.ok).toBe(false);
    expect(handoff).toEqual({ ok: false, error: "This conversation is closed" });

    const saved = await prisma.conversation.findUniqueOrThrow({ where: { id: conversationId } });
    expect(saved.status).toBe("closed");
  });
});
