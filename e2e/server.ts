// Server for the end-to-end test: the real app on an in-memory Postgres
// (PGlite) with the demo data. It never reads .env or a real database.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../server/src/generated/prisma/client.js";
import { seedDemoData } from "../server/src/seed/demo-data.js";

export const E2E_PASSWORD = "e2e-password-123";

// Database: run every migration, then seed
const db = await PGlite.create();
const dir = fileURLToPath(new URL("../server/prisma/migrations/", import.meta.url));
const folders = readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();
for (const folder of folders) {
  await db.exec(readFileSync(`${dir}${folder}/migration.sql`, "utf8"));
}

const pg = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1", maxConnections: 10 });
await pg.start();
const url = `postgresql://postgres:postgres@${pg.getServerConn()}/postgres?sslmode=disable`;

const seeder = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
await seedDemoData(seeder, E2E_PASSWORD);
await seeder.$disconnect();

// Server: the keyword bot only, so the answers are known
process.env.DATABASE_URL = url;
process.env.JWT_SECRET = "e2e-only-secret";
process.env.PORT = process.env.E2E_PORT ?? "3200";
delete process.env.AI_PROVIDER;
delete process.env.AI_API_KEY;
await import("../server/src/index.js");
