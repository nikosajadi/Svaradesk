import request from "supertest";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { env } from "../src/env.js";
import { deleteIdleDemoConversations } from "../src/lib/demo.js";
import { app, login, prisma, users } from "./helpers.js";

// The public demo has public admin passwords. Demo mode must stop changes
// to settings and the FAQ, and clear demo chats that have gone quiet.

const HOUR = 60 * 60 * 1000;
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

let admin: string;

beforeAll(async () => {
  admin = await login(users.brisvikAdmin);
});

afterEach(() => {
  env.demoMode = false;
});

describe("demo mode", () => {
  it("blocks changes to settings and the FAQ, but still lets admins read the FAQ", async () => {
    env.demoMode = true;
    const brisvik = await prisma.tenant.findUniqueOrThrow({ where: { slug: "brisvik" } });
    const item = await prisma.knowledgeItem.findFirstOrThrow({ where: { tenantId: brisvik.id } });

    const settings = await request(app).put("/api/tenant/settings").set(auth(admin)).send({ name: "Hacked" });
    const create = await request(app).post("/api/knowledge").set(auth(admin)).send({ question: "x?", answer: "y" });
    const update = await request(app)
      .put(`/api/knowledge/${item.id}`)
      .set(auth(admin))
      .send({ question: "x?", answer: "y" });
    const remove = await request(app).delete(`/api/knowledge/${item.id}`).set(auth(admin));

    for (const res of [settings, create, update, remove]) {
      expect(res.status).toBe(403);
      expect(res.body).toEqual({ error: "Disabled in the demo" });
    }
    expect((await prisma.tenant.findUniqueOrThrow({ where: { id: brisvik.id } })).name).toBe(brisvik.name);
    expect(await prisma.knowledgeItem.findUnique({ where: { id: item.id } })).toEqual(item);

    const list = await request(app).get("/api/knowledge").set(auth(admin));
    expect(list.status).toBe(200);
  });

  it("still asks for a login first", async () => {
    env.demoMode = true;
    const res = await request(app).put("/api/tenant/settings").send({ name: "Hacked" });
    expect(res.status).toBe(401);
  });

  it("allows changes when demo mode is off", async () => {
    const brisvik = await prisma.tenant.findUniqueOrThrow({ where: { slug: "brisvik" } });
    const res = await request(app).put("/api/tenant/settings").set(auth(admin)).send({ name: brisvik.name });
    expect(res.status).toBe(200);
  });
});

describe("deleting quiet demo chats", () => {
  it("deletes demo chats with no message for a day, and keeps active chats and other tenants", async () => {
    const brisvik = await prisma.tenant.findUniqueOrThrow({ where: { slug: "brisvik" } });
    const other = await prisma.tenant.create({
      data: { slug: "demo-cleanup-other", name: "Other", publicKey: "pk_demo_cleanup_other", color: "#000000", welcomeText: "Hi" },
    });
    const make = (tenantId: string, startedHoursAgo: number, lastMessageHoursAgo: number) =>
      prisma.conversation.create({
        data: {
          tenantId,
          visitorId: "demo-cleanup",
          createdAt: new Date(Date.now() - startedHoursAgo * HOUR),
          messages: { create: { sender: "visitor", text: "x", createdAt: new Date(Date.now() - lastMessageHoursAgo * HOUR) } },
        },
      });

    const quiet = await make(brisvik.id, 30, 25);
    const stillGoing = await make(brisvik.id, 30, 1);
    const fresh = await make(brisvik.id, 2, 2);
    const otherTenant = await make(other.id, 30, 25);

    const deleted = await deleteIdleDemoConversations(prisma, 24);

    expect(deleted).toBeGreaterThanOrEqual(1);
    expect(await prisma.conversation.findUnique({ where: { id: quiet.id } })).toBeNull();
    expect(await prisma.message.count({ where: { conversationId: quiet.id } })).toBe(0);
    for (const kept of [stillGoing, fresh, otherTenant]) {
      expect(await prisma.conversation.findUnique({ where: { id: kept.id } })).not.toBeNull();
    }

    await prisma.tenant.delete({ where: { id: other.id } });
  });
});
