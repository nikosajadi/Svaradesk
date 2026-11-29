import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaPg } from "@prisma/adapter-pg";
import type { TestProject } from "vitest/node";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { seedDemoData } from "../src/seed/demo-data.js";

// Starts an in-memory Postgres (PGlite) for the tests, runs the
// migrations and seeds the demo tenants. No real database needed.

export const TEST_PASSWORD = "test-password-123";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

export default async function setup(project: TestProject) {
  const db = await PGlite.create();

  // Run every migration in order
  const dir = fileURLToPath(new URL("../prisma/migrations/", import.meta.url));
  const folders = readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  for (const folder of folders) {
    await db.exec(readFileSync(`${dir}${folder}/migration.sql`, "utf8"));
  }

  const server = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  const address = server.getServerConn();
  const databaseUrl = `postgresql://postgres:postgres@${address}/postgres?sslmode=disable`;

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  await seedDemoData(prisma, TEST_PASSWORD);
  await prisma.$disconnect();

  project.provide("databaseUrl", databaseUrl);

  return async () => {
    await server.stop();
    await db.close();
  };
}
