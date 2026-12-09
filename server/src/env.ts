import { fileURLToPath } from "node:url";
import { config } from "dotenv";

// Load the .env file from the repo root. Works from src/ and dist/.
// Skipped when DATABASE_URL is already set, for example on Render or in tests.
if (!process.env.DATABASE_URL) {
  config({ path: fileURLToPath(new URL("../../.env", import.meta.url)), quiet: true });
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing env var ${name}. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: "8h",
  visitorTokenExpiresIn: "30d",

  // AI bot. Both empty means the keyword bot only.
  aiProvider: process.env.AI_PROVIDER || undefined,
  aiApiKey: process.env.AI_API_KEY || undefined,
  aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS ?? 8000),

  // Messages one visitor may send per minute
  visitorMessagesPerMinute: Number(process.env.VISITOR_MESSAGES_PER_MINUTE ?? 10),

  // Chats older than this are deleted, for privacy
  conversationRetentionDays: Number(process.env.CONVERSATION_RETENTION_DAYS ?? 60),

  // Public online demo: settings and the FAQ can't be changed, and demo
  // chats are deleted after this many hours without a new message
  demoMode: process.env.DEMO_MODE === "true",
  demoChatHours: Number(process.env.DEMO_CHAT_HOURS ?? 24),
};
