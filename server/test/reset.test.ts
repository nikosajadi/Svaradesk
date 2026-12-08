import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { demoTenants, seedDemoData } from "../src/seed/demo-data.js";
import { resetDemoData } from "../src/seed/reset.js";
import { TEST_PASSWORD } from "./global-setup.js";
import { login, prisma, users } from "./helpers.js";

describe("demo reset", () => {
  it("removes demo chats and puts the demo data back", async () => {
    const brisvik = await prisma.tenant.findUniqueOrThrow({ where: { slug: "brisvik" } });
    const liyan = await prisma.tenant.findUniqueOrThrow({ where: { slug: "liyan" } });

    // Things someone might change while trying the demo
    await prisma.tenant.update({ where: { id: brisvik.id }, data: { color: "#ff0000", welcomeText: "Changed" } });
    await prisma.knowledgeItem.create({ data: { tenantId: brisvik.id, question: "Extra?", answer: "Extra." } });
    await prisma.handoffRule.deleteMany({ where: { tenantId: liyan.id } });
    await prisma.conversation.create({
      data: { tenantId: brisvik.id, visitorId: "v", messages: { create: { sender: "visitor", text: "x" } } },
    });

    // A tenant that is not a demo tenant keeps its chats
    const other = await prisma.tenant.create({
      data: { slug: `other-${Date.now()}`, name: "Other", publicKey: `pk_other_${Date.now()}`, color: "#000000", welcomeText: "Hi" },
    });
    const otherChat = await prisma.conversation.create({ data: { tenantId: other.id, visitorId: "v" } });

    await resetDemoData(prisma, TEST_PASSWORD);

    const seeded = demoTenants.find((t) => t.slug === "brisvik")!;
    const restored = await prisma.tenant.findUniqueOrThrow({ where: { id: brisvik.id } });
    expect(restored).toMatchObject({ color: seeded.color, welcomeText: seeded.welcomeText });
    expect(await prisma.knowledgeItem.count({ where: { tenantId: brisvik.id } })).toBe(seeded.faq.length);
    expect(await prisma.handoffRule.count({ where: { tenantId: liyan.id } })).toBe(1);
    expect(await prisma.conversation.count({ where: { tenantId: { in: [brisvik.id, liyan.id] } } })).toBe(0);
    expect(await prisma.conversation.findUnique({ where: { id: otherChat.id } })).not.toBeNull();

    // Demo operators can still log in
    await expect(login(users.brisvikAdmin)).resolves.toBeTruthy();
  });

  it("gives each demo operator their own password", async () => {
    await seedDemoData(prisma);
    for (const op of demoTenants.flatMap((t) => t.operators)) {
      const { passwordHash } = await prisma.operator.findUniqueOrThrow({ where: { email: op.email } });
      expect(await bcrypt.compare(op.password, passwordHash)).toBe(true);
    }
    // Back to the test password for the other tests
    await seedDemoData(prisma, TEST_PASSWORD);
  });
});
