import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { app, createConversation, keys, login, prisma, users } from "./helpers.js";

// A Liyan operator must never see or change Brisvik data

let liyanAdmin: string;
let liyanAgent: string;
let brisvikConversationId: string;
let brisvikKnowledgeId: string;

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  liyanAdmin = await login(users.liyanAdmin);
  liyanAgent = await login(users.liyanAgent);

  ({ conversationId: brisvikConversationId } = await createConversation(keys.brisvik));

  const brisvik = await prisma.tenant.findUniqueOrThrow({ where: { slug: "brisvik" } });
  const item = await prisma.knowledgeItem.findFirstOrThrow({ where: { tenantId: brisvik.id } });
  brisvikKnowledgeId = item.id;
});

describe("tenant isolation", () => {
  it("does not list Brisvik conversations", async () => {
    const res = await request(app).get("/api/conversations?pageSize=100").set(auth(liyanAgent));
    expect(res.status).toBe(200);
    const ids = res.body.items.map((c: { id: string }) => c.id);
    expect(ids).not.toContain(brisvikConversationId);
  });

  it("cannot read messages of a Brisvik conversation", async () => {
    for (const token of [liyanAgent, liyanAdmin]) {
      const res = await request(app).get(`/api/conversations/${brisvikConversationId}/messages`).set(auth(token));
      expect(res.status).toBe(404);
      expect(res.body.items).toBeUndefined();
    }
  });

  it("does not list Brisvik FAQ items", async () => {
    const res = await request(app).get("/api/knowledge").set(auth(liyanAdmin));
    const ids = res.body.items.map((k: { id: string }) => k.id);
    expect(ids).not.toContain(brisvikKnowledgeId);
  });

  it("cannot update or delete a Brisvik FAQ item", async () => {
    const put = await request(app)
      .put(`/api/knowledge/${brisvikKnowledgeId}`)
      .set(auth(liyanAdmin))
      .send({ question: "Hacked?", answer: "Hacked." });
    expect(put.status).toBe(404);

    const del = await request(app).delete(`/api/knowledge/${brisvikKnowledgeId}`).set(auth(liyanAdmin));
    expect(del.status).toBe(404);

    const still = await prisma.knowledgeItem.findUnique({ where: { id: brisvikKnowledgeId } });
    expect(still?.question).not.toBe("Hacked?");
  });

  it("ignores a tenantId sent in the body", async () => {
    const brisvik = await prisma.tenant.findUniqueOrThrow({ where: { slug: "brisvik" } });

    const res = await request(app)
      .post("/api/knowledge")
      .set(auth(liyanAdmin))
      .send({ question: "Sneaky?", answer: "No.", tenantId: brisvik.id });
    expect(res.status).toBe(201);

    const saved = await prisma.knowledgeItem.findUniqueOrThrow({ where: { id: res.body.id } });
    expect(saved.tenantId).not.toBe(brisvik.id);

    const settings = await request(app)
      .put("/api/tenant/settings")
      .set(auth(liyanAdmin))
      .send({ name: "Kafé Liyan", tenantId: brisvik.id });
    expect(settings.status).toBe(200);
    expect(settings.body.slug).toBe("liyan");
  });

  it("rejects a token signed with another secret", async () => {
    const jwt = (await import("jsonwebtoken")).default;
    const brisvik = await prisma.tenant.findUniqueOrThrow({ where: { slug: "brisvik" } });
    const forged = jwt.sign({ tenantId: brisvik.id, role: "admin" }, "wrong-secret", { subject: "x" });

    const res = await request(app).get("/api/conversations").set(auth(forged));
    expect(res.status).toBe(401);
  });
});
