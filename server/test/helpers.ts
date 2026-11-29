import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db.js";
import { TEST_PASSWORD } from "./global-setup.js";

export const app = createApp();
export { prisma };

// Seeded demo accounts
export const users = {
  brisvikAdmin: "elsa@brisvik.example",
  brisvikAgent: "oskar@brisvik.example",
  liyanAdmin: "maja@kafeliyan.example",
  liyanAgent: "liam@kafeliyan.example",
} as const;

export const keys = {
  brisvik: "pk_brisvik_demo",
  liyan: "pk_liyan_demo",
} as const;

export async function login(email: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, password: TEST_PASSWORD });
  if (res.status !== 200) throw new Error(`Login failed for ${email}: ${res.status}`);
  return res.body.token;
}

// Starts a chat through the widget and adds a couple of messages
export async function createConversation(publicKey: string) {
  const res = await request(app).post("/api/widget/conversations").set("x-public-key", publicKey);
  if (res.status !== 201) throw new Error(`Could not create conversation: ${res.status}`);
  const { conversation, visitorId } = res.body;

  await prisma.message.createMany({
    data: [
      { conversationId: conversation.id, sender: "visitor", text: "Hello" },
      { conversationId: conversation.id, sender: "bot", text: "Hi, how can I help?" },
    ],
  });
  return { conversationId: conversation.id as string, visitorId: visitorId as string };
}
