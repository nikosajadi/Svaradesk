import request from "supertest";
import { describe, expect, it } from "vitest";
import { app, createConversation, keys } from "./helpers.js";

describe("widget routes", () => {
  it("returns the config for a public key", async () => {
    const res = await request(app).get("/api/widget/config").set("x-public-key", keys.brisvik);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      name: "Brisvik",
      color: "#1f4e79",
      welcomeText: expect.any(String),
    });
  });

  it("rejects an unknown public key", async () => {
    const res = await request(app).get("/api/widget/config").set("x-public-key", "pk_nope");
    expect(res.status).toBe(401);
  });

  it("needs the public key header", async () => {
    const res = await request(app).get("/api/widget/config");
    expect(res.status).toBe(400);
  });

  it("creates a conversation in bot status", async () => {
    const res = await request(app).post("/api/widget/conversations").set("x-public-key", keys.liyan);
    expect(res.status).toBe(201);
    expect(res.body.conversation.status).toBe("bot");
    expect(res.body.visitorId).toEqual(expect.any(String));
    expect(res.body.visitorToken).toEqual(expect.any(String));
  });

  it("serves widget.js and the chat page", async () => {
    const loader = await request(app).get("/widget.js");
    expect(loader.status).toBe(200);
    expect(loader.text).toContain("data-key");

    const frame = await request(app).get("/widget/frame.html");
    expect(frame.status).toBe(200);
  });

  it("returns messages to the visitor who owns the conversation", async () => {
    const { conversationId, visitorId } = await createConversation(keys.brisvik);
    const res = await request(app)
      .get(`/api/widget/conversations/${conversationId}/messages`)
      .set("x-public-key", keys.brisvik)
      .set("x-visitor-id", visitorId);

    expect(res.status).toBe(200);
    expect(res.body.items.map((m: { text: string }) => m.text)).toEqual(["Hello", "Hi, how can I help?"]);
  });

  it("hides the conversation from another visitor", async () => {
    const { conversationId } = await createConversation(keys.brisvik);
    const res = await request(app)
      .get(`/api/widget/conversations/${conversationId}/messages`)
      .set("x-public-key", keys.brisvik)
      .set("x-visitor-id", "someone-else");
    expect(res.status).toBe(404);
  });

  it("hides the conversation when using another tenant's key", async () => {
    const { conversationId, visitorId } = await createConversation(keys.brisvik);
    const res = await request(app)
      .get(`/api/widget/conversations/${conversationId}/messages`)
      .set("x-public-key", keys.liyan)
      .set("x-visitor-id", visitorId);
    expect(res.status).toBe(404);
  });
});
