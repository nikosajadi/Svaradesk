import { prisma } from "../src/db.js";
import { resetDemoData } from "../src/seed/reset.js";

// Reset script: npm run demo:reset
// Run it before showing the demo, to start from clean demo data.

const password = process.env.SEED_PASSWORD;
if (!password || password.length < 8) {
  console.error("Set SEED_PASSWORD in .env (at least 8 characters). It is the password for all demo operators.");
  process.exit(1);
}

const { deletedConversations } = await resetDemoData(prisma, password);
await prisma.$disconnect();
console.log(`Demo data reset. Deleted ${deletedConversations} conversations.`);
