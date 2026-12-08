import bcrypt from "bcryptjs";
import type { PrismaClient } from "../generated/prisma/client.js";

// Demo data for the two tenants. Safe to run many times.

type DemoTenant = {
  slug: string;
  name: string;
  publicKey: string;
  color: string;
  welcomeText: string;
  // Each demo operator has their own password. They are public on purpose:
  // the README lists them so anyone can log in and try the demo.
  operators: { email: string; name: string; role: "agent" | "admin"; password: string }[];
  faq: { question: string; answer: string }[];
  // Extra topics that always go to a person, on top of the rules for every tenant
  handoffRules: { topic: string; phrases: string[] }[];
};

export const demoTenants: DemoTenant[] = [
  {
    slug: "brisvik",
    name: "Brisvik",
    publicKey: "pk_brisvik_demo",
    color: "#1f4e79",
    welcomeText: "Hi! Welcome to Brisvik. How can we help you today?",
    operators: [
      { email: "elsa@brisvik.example", name: "Elsa Lind", role: "admin", password: "Elsa@Brisvik" },
      { email: "oskar@brisvik.example", name: "Oskar Berg", role: "agent", password: "Oskar@Brisvik" },
    ],
    faq: [
      { question: "How long does delivery take?", answer: "Orders in Sweden arrive in 2-4 working days." },
      { question: "Is shipping free?", answer: "Shipping is free on orders over 499 SEK." },
      { question: "Can I return an item?", answer: "Yes, you can return unused items within 30 days." },
      { question: "How do I find my size?", answer: "Every product page has a size guide under the size picker." },
      { question: "Which payment methods do you take?", answer: "We take card, Swish and Klarna." },
    ],
    handoffRules: [],
  },
  {
    slug: "liyan",
    name: "Kafé Liyan",
    publicKey: "pk_liyan_demo",
    color: "#5b7f3a",
    welcomeText: "Hej! Welcome to Kafé Liyan. Ask us anything.",
    operators: [
      { email: "maja@kafeliyan.example", name: "Maja Holm", role: "admin", password: "Maja@KafeLiyan" },
      { email: "liam@kafeliyan.example", name: "Liam Ek", role: "agent", password: "Liam@KafeLiyan" },
    ],
    faq: [
      { question: "What are your opening hours?", answer: "Monday to Friday 7-18, weekends 9-17." },
      { question: "Do you have vegan options?", answer: "Yes, we always have vegan pastries and oat milk." },
      { question: "Can I book a table?", answer: "We don't take bookings, but groups over 8 can call us." },
      { question: "Do you have wifi?", answer: "Yes, free wifi. The password is on the receipt." },
      { question: "Do you sell gift cards?", answer: "Yes, you can buy gift cards at the counter." },
    ],
    handoffRules: [
      {
        topic: "food allergies",
        phrases: ["allerg*", "gluten", "nut", "nuts", "peanut*", "lactose", "celiac", "coeliac", "intoleran*", "anaphyla*"],
      },
    ],
  },
];

// Tests can pass one password for everyone. Without it each operator gets their own.
export async function seedDemoData(prisma: PrismaClient, passwordForAll?: string) {
  for (const t of demoTenants) {
    const tenant = await prisma.tenant.upsert({
      where: { slug: t.slug },
      update: { name: t.name, publicKey: t.publicKey, color: t.color, welcomeText: t.welcomeText },
      create: { slug: t.slug, name: t.name, publicKey: t.publicKey, color: t.color, welcomeText: t.welcomeText },
    });

    for (const { password, ...op } of t.operators) {
      const passwordHash = await bcrypt.hash(passwordForAll ?? password, 10);
      await prisma.operator.upsert({
        where: { email: op.email },
        update: { name: op.name, role: op.role, passwordHash, tenantId: tenant.id },
        create: { ...op, passwordHash, tenantId: tenant.id },
      });
    }

    // Replace the FAQ so running the seed twice doesn't make duplicates
    await prisma.knowledgeItem.deleteMany({ where: { tenantId: tenant.id } });
    await prisma.knowledgeItem.createMany({
      data: t.faq.map((f) => ({ ...f, tenantId: tenant.id })),
    });

    // Same for the handoff rules
    await prisma.handoffRule.deleteMany({ where: { tenantId: tenant.id } });
    await prisma.handoffRule.createMany({
      data: t.handoffRules.map((r) => ({ ...r, tenantId: tenant.id })),
    });
  }
}
