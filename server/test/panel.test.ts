import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { app, createConversation, keys, login, prisma, users } from "./helpers.js";

let adminToken: string;
let agentToken: string;

beforeAll(async () => {
  adminToken = await login(users.brisvikAdmin);
  agentToken = await login(users.brisvikAgent);
});

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe("GET /api/conversations", () => {
  it("filters by status and paginates", async () => {
    const created = [];
    for (let i = 0; i < 3; i++) created.push(await createConversation(keys.brisvik));
    await prisma.conversation.update({ where: { id: created[0].conversationId }, data: { status: "waiting" } });

    const waiting = await request(app).get("/api/conversations?status=waiting").set(auth(agentToken));
    expect(waiting.status).toBe(200);
    expect(waiting.body.items.every((c: { status: string }) => c.status === "waiting")).toBe(true);
    expect(waiting.body.items.map((c: { id: string }) => c.id)).toContain(created[0].conversationId);

    const page1 = await request(app).get("/api/conversations?pageSize=2&page=1").set(auth(agentToken));
    expect(page1.body.items).toHaveLength(2);
    expect(page1.body.total).toBeGreaterThanOrEqual(3);

    const page2 = await request(app).get("/api/conversations?pageSize=2&page=2").set(auth(agentToken));
    expect(page2.body.items[0].id).not.toBe(page1.body.items[0].id);
  });

  it("rejects a bad status", async () => {
    const res = await request(app).get("/api/conversations?status=nope").set(auth(agentToken));
    expect(res.status).toBe(400);
  });

  it("needs a token", async () => {
    const res = await request(app).get("/api/conversations");
    expect(res.status).toBe(401);
  });

  it("rejects a page size over 100 and a page below 1", async () => {
    for (const query of ["pageSize=101", "page=0"]) {
      const res = await request(app).get(`/api/conversations?${query}`).set(auth(agentToken));
      expect(res.status, query).toBe(400);
    }
  });
});

describe("unknown API routes", () => {
  it("return 404 with a JSON error", async () => {
    const res = await request(app).get("/api/nope").set(auth(agentToken));
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("error");
  });
});

describe("GET /api/conversations/:id", () => {
  it("returns one conversation of the tenant", async () => {
    const { conversationId } = await createConversation(keys.brisvik);
    const res = await request(app).get(`/api/conversations/${conversationId}`).set(auth(agentToken));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: conversationId, status: "bot", assignedOperatorId: null });
  });

  it("returns 404 for another tenant's conversation", async () => {
    const { conversationId } = await createConversation(keys.liyan);
    const res = await request(app).get(`/api/conversations/${conversationId}`).set(auth(agentToken));
    expect(res.status).toBe(404);
  });
});

describe("GET /api/conversations/:id/messages", () => {
  it("returns the messages in order", async () => {
    const { conversationId } = await createConversation(keys.brisvik);
    const res = await request(app).get(`/api/conversations/${conversationId}/messages`).set(auth(agentToken));
    expect(res.status).toBe(200);
    expect(res.body.items.map((m: { sender: string }) => m.sender)).toEqual(["visitor", "bot"]);
  });

  it("returns 404 for an unknown id", async () => {
    const res = await request(app).get("/api/conversations/nope/messages").set(auth(agentToken));
    expect(res.status).toBe(404);
  });
});

describe("/api/knowledge", () => {
  it("is admin only", async () => {
    const res = await request(app).get("/api/knowledge").set(auth(agentToken));
    expect(res.status).toBe(403);
  });

  it("lists the seeded FAQ", async () => {
    const res = await request(app).get("/api/knowledge").set(auth(adminToken));
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(5);
  });

  it("creates, updates and deletes an item", async () => {
    const created = await request(app)
      .post("/api/knowledge")
      .set(auth(adminToken))
      .send({ question: "Do you ship to Norway?", answer: "Yes, in 4-6 days." });
    expect(created.status).toBe(201);
    const id = created.body.id;

    const updated = await request(app)
      .put(`/api/knowledge/${id}`)
      .set(auth(adminToken))
      .send({ question: "Do you ship to Norway?", answer: "Yes, in 3-5 days." });
    expect(updated.status).toBe(200);
    expect(updated.body.answer).toBe("Yes, in 3-5 days.");

    const deleted = await request(app).delete(`/api/knowledge/${id}`).set(auth(adminToken));
    expect(deleted.status).toBe(204);

    const again = await request(app).delete(`/api/knowledge/${id}`).set(auth(adminToken));
    expect(again.status).toBe(404);
  });

  it("validates the body", async () => {
    const res = await request(app).post("/api/knowledge").set(auth(adminToken)).send({ question: "" });
    expect(res.status).toBe(400);
  });
});

describe("PUT /api/tenant/settings", () => {
  it("is admin only", async () => {
    const res = await request(app).put("/api/tenant/settings").set(auth(agentToken)).send({ color: "#000000" });
    expect(res.status).toBe(403);
  });

  it("updates the tenant", async () => {
    const res = await request(app)
      .put("/api/tenant/settings")
      .set(auth(adminToken))
      .send({ welcomeText: "Hello from the test" });
    expect(res.status).toBe(200);
    expect(res.body.welcomeText).toBe("Hello from the test");

    const config = await request(app).get("/api/widget/config").set("x-public-key", keys.brisvik);
    expect(config.body.welcomeText).toBe("Hello from the test");
  });

  it("rejects a bad color", async () => {
    const res = await request(app).put("/api/tenant/settings").set(auth(adminToken)).send({ color: "blue" });
    expect(res.status).toBe(400);
  });
});
