import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { io as connectClient, type Socket } from "socket.io-client";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Message, SendAck } from "@svaradesk/shared";
import { SENSITIVE_ANSWER } from "../src/bot/handoff-rules.js";
import { signVisitorToken } from "../src/lib/visitor-token.js";
import { createSocketServer } from "../src/socket/index.js";
import { app, keys, prisma } from "./helpers.js";

// Real HTTP + Socket.IO server on a random port

let httpServer: HttpServer;
let url: string;
const clients: Socket[] = [];

beforeAll(async () => {
  httpServer = createServer(app);
  createSocketServer(httpServer);
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  url = `http://127.0.0.1:${(httpServer.address() as AddressInfo).port}/visitor`;
});

afterEach(() => {
  for (const c of clients.splice(0)) c.disconnect();
});

afterAll(async () => {
  await new Promise((resolve) => httpServer.close(resolve));
});

async function startChat(publicKey: string) {
  const res = await request(app).post("/api/widget/conversations").set("x-public-key", publicKey);
  return res.body as { conversation: { id: string }; visitorId: string; visitorToken: string };
}

function connect(token: string): Promise<Socket> {
  const socket = connectClient(url, { auth: { token }, transports: ["websocket"], forceNew: true });
  clients.push(socket);
  return new Promise((resolve, reject) => {
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", reject);
  });
}

// Collects message:new events so tests can wait for a given number of them
function collect(socket: Socket) {
  const got: Message[] = [];
  socket.on("message:new", (m: Message) => got.push(m));
  return {
    got,
    async waitFor(count: number) {
      for (let i = 0; i < 100 && got.length < count; i++) await new Promise((r) => setTimeout(r, 20));
      return got;
    },
  };
}

describe("/visitor namespace", () => {
  it("rejects a missing or bad token", async () => {
    await expect(connect("nope")).rejects.toThrow("unauthorized");
  });

  it("rejects a token for a conversation that doesn't exist", async () => {
    const tenant = await prisma.tenant.findUniqueOrThrow({ where: { slug: "brisvik" } });
    const token = signVisitorToken({ visitorId: "v", conversationId: "missing", tenantId: tenant.id });
    await expect(connect(token)).rejects.toThrow("unauthorized");
  });

  it("saves the message, acks it and lets the bot answer", async () => {
    const chat = await startChat(keys.brisvik);
    const socket = await connect(chat.visitorToken);
    const inbox = collect(socket);

    const ack: SendAck = await socket.emitWithAck("message:send", { text: "Is shipping free?" });
    expect(ack.ok).toBe(true);

    const [mine, bot] = await inbox.waitFor(2);
    expect(mine).toMatchObject({ sender: "visitor", text: "Is shipping free?" });
    expect(bot.sender).toBe("bot");
    expect(bot.text).toContain("Shipping is free over 499 SEK");

    const saved = await prisma.message.findMany({ where: { conversationId: chat.conversation.id } });
    expect(saved).toHaveLength(2);
  });

  it("keeps the chat with the bot when it doesn't understand, and points to a person", async () => {
    const chat = await startChat(keys.liyan);
    const socket = await connect(chat.visitorToken);
    const inbox = collect(socket);

    await socket.emitWithAck("message:send", { text: "Do you repair laptops?" });
    const [, bot] = await inbox.waitFor(2);
    expect(bot.text).toContain('press "Talk to a person"');

    const conversation = await prisma.conversation.findUniqueOrThrow({ where: { id: chat.conversation.id } });
    expect(conversation.status).toBe("bot");
  });

  it("hands over to a human when the answer needs one", async () => {
    const chat = await startChat(keys.brisvik);
    const socket = await connect(chat.visitorToken);
    const inbox = collect(socket);
    const statusEvent = new Promise<{ status: string }>((resolve) => socket.on("conversation:status", resolve));

    await socket.emitWithAck("message:send", { text: "My jacket arrived damaged" });
    const [, bot] = await inbox.waitFor(2);
    expect(bot.text).toContain("get a person");
    expect(await statusEvent).toEqual({ status: "waiting", operatorName: null });

    const conversation = await prisma.conversation.findUniqueOrThrow({ where: { id: chat.conversation.id } });
    expect(conversation.status).toBe("waiting");

    // No more bot replies once a human is needed
    await socket.emitWithAck("message:send", { text: "Hello?" });
    await new Promise((r) => setTimeout(r, 200));
    expect(inbox.got.filter((m) => m.sender === "bot")).toHaveLength(1);
  });

  it("sends a food allergy question at the café straight to a person", async () => {
    const chat = await startChat(keys.liyan);
    const socket = await connect(chat.visitorToken);
    const inbox = collect(socket);

    await socket.emitWithAck("message:send", { text: "Do the muffins have nuts? I have an allergy" });
    const [, bot] = await inbox.waitFor(2);
    expect(bot.text).toBe(SENSITIVE_ANSWER);
    const conversation = await prisma.conversation.findUniqueOrThrow({ where: { id: chat.conversation.id } });
    expect(conversation.status).toBe("waiting");
  });

  it("limits how many messages a visitor can send per minute", async () => {
    const chat = await startChat(keys.brisvik);
    const socket = await connect(chat.visitorToken);

    const acks: SendAck[] = [];
    for (let i = 0; i < 11; i++) acks.push(await socket.emitWithAck("message:send", { text: `Hi ${i}` }));
    expect(acks.slice(0, 10).every((a) => a.ok)).toBe(true);
    expect(acks[10]).toEqual({ ok: false, error: "You're sending messages too fast. Please wait a moment." });
  });

  it("rejects an empty message with an error ack", async () => {
    const chat = await startChat(keys.brisvik);
    const socket = await connect(chat.visitorToken);
    const ack: SendAck = await socket.emitWithAck("message:send", { text: "   " });
    expect(ack.ok).toBe(false);
  });

  it("refuses messages in a closed conversation", async () => {
    const chat = await startChat(keys.brisvik);
    await prisma.conversation.update({ where: { id: chat.conversation.id }, data: { status: "closed" } });
    const socket = await connect(chat.visitorToken);
    const ack: SendAck = await socket.emitWithAck("message:send", { text: "Hi" });
    expect(ack).toEqual({ ok: false, error: "This conversation is closed" });
  });

  it("sends typing to the other sockets in the same conversation only", async () => {
    const chat = await startChat(keys.brisvik);
    const other = await startChat(keys.brisvik);
    const tabA = await connect(chat.visitorToken);
    const tabB = await connect(chat.visitorToken);
    const stranger = await connect(other.visitorToken);

    const seen: string[] = [];
    tabB.on("typing", () => seen.push("tabB"));
    stranger.on("typing", () => seen.push("stranger"));
    tabA.on("typing", () => seen.push("tabA"));

    tabA.emit("typing", { isTyping: true });
    await new Promise((r) => setTimeout(r, 200));
    expect(seen).toEqual(["tabB"]);
  });

  it("marks bot messages as read, but never the visitor's own", async () => {
    const chat = await startChat(keys.brisvik);
    const socket = await connect(chat.visitorToken);
    const inbox = collect(socket);
    await socket.emitWithAck("message:send", { text: "Can I return an item?" });
    const [mine, bot] = await inbox.waitFor(2);

    const readEvent = new Promise<{ messageIds: string[] }>((resolve) => socket.on("message:read", resolve));
    socket.emit("message:read", { messageIds: [mine.id, bot.id] });
    expect((await readEvent).messageIds).toEqual([bot.id]);

    const statuses = await prisma.message.findMany({
      where: { conversationId: chat.conversation.id },
      orderBy: { createdAt: "asc" },
      select: { status: true },
    });
    expect(statuses.map((s) => s.status)).toEqual(["sent", "read"]);
  });

  it("keeps the history for the visitor after a refresh", async () => {
    const chat = await startChat(keys.liyan);
    const socket = await connect(chat.visitorToken);
    const inbox = collect(socket);
    await socket.emitWithAck("message:send", { text: "Do you have wifi?" });
    await inbox.waitFor(2);
    socket.disconnect();

    // A refresh loads history over REST and reconnects with the same token
    const history = await request(app)
      .get(`/api/widget/conversations/${chat.conversation.id}/messages`)
      .set("x-public-key", keys.liyan)
      .set("x-visitor-id", chat.visitorId);
    expect(history.body.items.map((m: Message) => m.sender)).toEqual(["visitor", "bot"]);
    expect(history.body.status).toBe("bot");
    await expect(connect(chat.visitorToken)).resolves.toBeTruthy();
  });

  it("does not accept an operator token", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "elsa@brisvik.example", password: "test-password-123" });
    await expect(connect(login.body.token)).rejects.toThrow("unauthorized");
  });
});
