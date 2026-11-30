import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Load the .env file from the repo root, but only for commands that talk to
// the database. "prisma generate" doesn't need it, and Render sets env vars directly.
const needsDatabase = !process.argv.includes("generate");
if (needsDatabase && !process.env.DATABASE_URL) {
  config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
