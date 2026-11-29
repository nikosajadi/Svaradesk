import { prisma } from "../src/db.js";
import { seedDemoData } from "../src/seed/demo-data.js";

// Seed script: npm run db:seed

const password = process.env.SEED_PASSWORD;
if (!password || password.length < 8) {
  console.error("Set SEED_PASSWORD in .env (at least 8 characters). It is the password for all demo operators.");
  process.exit(1);
}

await seedDemoData(prisma, password);
await prisma.$disconnect();
console.log("Seeded Brisvik and Kafé Liyan.");
