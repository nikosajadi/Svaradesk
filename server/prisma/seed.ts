import { prisma } from "../src/db.js";
import { seedDemoData } from "../src/seed/demo-data.js";

// Seed script: npm run db:seed
// Each demo operator gets their own password, listed in the README.

await seedDemoData(prisma);
await prisma.$disconnect();
console.log("Seeded Brisvik and Kafé Liyan.");
