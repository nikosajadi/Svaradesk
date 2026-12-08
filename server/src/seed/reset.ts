import type { PrismaClient } from "../generated/prisma/client.js";
import { demoTenants, seedDemoData } from "./demo-data.js";

// Puts the demo tenants back to a clean start: no chats, and the original
// name, color, welcome text, FAQ, handoff rules and operator passwords.
// Other tenants are not touched.
export async function resetDemoData(prisma: PrismaClient, passwordForAll?: string) {
  const slugs = demoTenants.map((t) => t.slug);
  const { count } = await prisma.conversation.deleteMany({ where: { tenant: { slug: { in: slugs } } } });
  await seedDemoData(prisma, passwordForAll);
  return { deletedConversations: count };
}
