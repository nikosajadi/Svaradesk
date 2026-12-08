import { prisma } from "../src/db.js";
import { resetDemoData } from "../src/seed/reset.js";

// Reset script: npm run demo:reset
// Run it before showing the demo, to start from clean demo data.

const { deletedConversations } = await resetDemoData(prisma);
await prisma.$disconnect();
console.log(`Demo data reset. Deleted ${deletedConversations} conversations.`);
