import bcrypt from "bcryptjs";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { TEST_PASSWORD } from "./global-setup.js";
import { app, login, prisma, users } from "./helpers.js";

// A tenant of its own, so the numbers don't depend on other test files

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
const DAY = 24 * 60 * 60 * 1000;
// The test chats start two days ago
const t = new Date(Date.now() - 2 * DAY);
let tenantId: string;
let token: string;

async function chat(data: {
  status: "bot" | "waiting" | "assigned" | "closed";
  createdAt?: Date;
  waitingAt?: Date;
  messages: { sender: "visitor" | "bot" | "operator"; at: Date }[];
}) {
  await prisma.conversation.create({
    data: {
      tenantId,
      visitorId: crypto.randomUUID(),
      status: data.status,
      createdAt: data.createdAt ?? t,
      waitingAt: data.waitingAt,
      messages: { create: data.messages.map((m) => ({ sender: m.sender, text: "x", createdAt: m.at })) },
    },
  });
}

beforeAll(async () => {
  const id = crypto.randomUUID().slice(0, 8);
  const tenant = await prisma.tenant.create({
    data: {
      slug: `stats-${id}`,
      name: "Stats Test",
      publicKey: `pk_stats_${id}`,
      color: "#000000",
      welcomeText: "Hi",
      operators: {
        create: [
          { email: `admin-${id}@stats.example`, name: "A", role: "admin", passwordHash: await bcrypt.hash(TEST_PASSWORD, 4) },
        ],
      },
    },
  });
  tenantId = tenant.id;
  token = await login(`admin-${id}@stats.example`);

  const after = (seconds: number) => new Date(t.getTime() + seconds * 1000);

  // Solved by the bot
  await chat({ status: "bot", messages: [{ sender: "visitor", at: t }, { sender: "bot", at: after(1) }] });
  // Opened but the visitor never wrote: not counted
  await chat({ status: "bot", messages: [] });
  // A person answered 60 s after the chat joined the queue
  await chat({
    status: "closed",
    waitingAt: t,
    messages: [{ sender: "visitor", at: t }, { sender: "operator", at: after(60) }],
  });
  // First operator reply after 120 s; the later one doesn't count
  await chat({
    status: "assigned",
    waitingAt: t,
    messages: [
      { sender: "visitor", at: t },
      { sender: "operator", at: after(120) },
      { sender: "operator", at: after(500) },
    ],
  });
  // Still waiting, nobody answered yet
  await chat({ status: "waiting", waitingAt: t, messages: [{ sender: "visitor", at: t }] });
  // 40 days old
  await chat({ status: "bot", createdAt: new Date(Date.now() - 40 * DAY), messages: [{ sender: "visitor", at: t }] });
});

describe("GET /api/stats", () => {
  it("counts conversations, bot share and first response time for the last 30 days", async () => {
    const res = await request(app).get("/api/stats").set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      days: 30,
      conversations: 4,
      solvedByBot: 1,
      solvedByBotShare: 0.25,
      avgFirstResponseSeconds: 90,
    });
  });

  it("uses the period from the query", async () => {
    const res = await request(app).get("/api/stats?days=90").set(auth(token));
    expect(res.body).toMatchObject({ days: 90, conversations: 5, solvedByBot: 2 });
  });

  it("returns empty values when there is nothing to count", async () => {
    const res = await request(app).get("/api/stats?days=1").set(auth(token));
    expect(res.body).toEqual({
      days: 1,
      conversations: 0,
      solvedByBot: 0,
      solvedByBotShare: null,
      avgFirstResponseSeconds: null,
    });
  });

  it("only counts the operator's own tenant", async () => {
    // A new chat at the café must not show up in this tenant's numbers
    const liyan = await prisma.tenant.findUniqueOrThrow({ where: { publicKey: "pk_liyan_demo" } });
    await prisma.conversation.create({
      data: { tenantId: liyan.id, visitorId: "v", messages: { create: { sender: "visitor", text: "x" } } },
    });

    const mine = await request(app).get("/api/stats?days=90").set(auth(token));
    const theirs = await request(app).get("/api/stats?days=90").set(auth(await login(users.liyanAdmin)));
    expect(mine.body.conversations).toBe(5);
    expect(theirs.body.conversations).toBeGreaterThanOrEqual(1);
  });

  it("is admin only and needs a token", async () => {
    const agent = await request(app).get("/api/stats").set(auth(await login(users.brisvikAgent)));
    expect(agent.status).toBe(403);
    const none = await request(app).get("/api/stats");
    expect(none.status).toBe(401);
  });

  it("validates the period", async () => {
    for (const days of ["0", "366", "abc"]) {
      const res = await request(app).get(`/api/stats?days=${days}`).set(auth(token));
      expect(res.status, days).toBe(400);
    }
  });
});
