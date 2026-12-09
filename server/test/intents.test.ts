import { describe, expect, it } from "vitest";
import { createAiBot } from "../src/bot/ai/ai-bot.js";
import { mockProvider } from "../src/bot/ai/mock-provider.js";
import { intentBot, intentsFor } from "../src/bot/intents/index.js";
import { matchIntent, normalize, replyFromIntents } from "../src/bot/intents/match.js";
import { demoTenants } from "../src/seed/demo-data.js";

const cafe = intentsFor("liyan")!;
const store = intentsFor("brisvik")!;

// Which intent answers a question, and its reply
const ask = (intents: typeof cafe, question: string) => replyFromIntents(question, intents);

describe("intent matching", () => {
  it("picks the right intent for common questions", () => {
    expect(ask(cafe, "Are you open on weekends?").intent).toBe("weekend");
    expect(ask(cafe, "how about Monday?").intent).toBe("weekday");
    expect(ask(cafe, "Do you have vegan options?").intent).toBe("vegan");
    expect(ask(cafe, "Can I pay with cash?").intent).toBe("payment");
    expect(ask(store, "Can I return a jacket?").intent).toBe("returns");
    expect(ask(store, "How long does delivery take?").intent).toBe("shipping");
  });

  it("lets a real question win over a greeting", () => {
    expect(ask(cafe, "Hi, when do you open?").intent).toBe("hours");
    expect(ask(cafe, "Hello!").intent).toBe("greeting");
  });

  it("matches whole words only", () => {
    // "this" has "hi" in it, but it is not a greeting
    expect(ask(cafe, "this").intent).toBe("fallback");
    expect(ask(cafe, "hi").intent).toBe("greeting");
  });

  it("gives the intent with more hits the win, and the higher one on a tie", () => {
    const intents = [
      { id: "a", keywords: ["open"], reply: "A" },
      { id: "b", keywords: ["open", "sunday"], reply: "B" },
      { id: "c", keywords: ["open"], reply: "C" },
    ];
    expect(matchIntent("Open on Sunday?", intents)?.id).toBe("b");
    expect(matchIntent("Are you open?", intents)?.id).toBe("a");
  });

  it("ignores case and accents, also in Swedish", () => {
    expect(normalize("Öppet på LÖRDAG?")).toBe(" oppet pa lordag ");
    expect(ask(cafe, "Är ni öppna på lördag?").intent).toBe("weekend");
    expect(ask(cafe, "Tack så mycket!").intent).toBe("thanks");
    expect(ask(cafe, "Hej då!").intent).toBe("goodbye");
  });

  it("always sends allergy questions to a person", () => {
    const { intent, reply } = ask(cafe, "Do you have gluten free cake?");
    expect(intent).toBe("allergy");
    expect(reply.handoff).toBe(true);
  });

  it("sends a big group booking to a person, a small one not", () => {
    expect(ask(cafe, "Can I book a table for 10?").reply.handoff).toBe(true);
    expect(ask(cafe, "Can we book a table, we are twelve").reply.handoff).toBe(true);
    expect(ask(cafe, "Can I book a table for 2?").reply.handoff).toBe(false);
  });

  it("asks for the order number when there is none", () => {
    const { intent, reply } = ask(store, "Where is my order?");
    expect(intent).toBe("order-status");
    expect(reply.answer).toContain("What's your order number?");
    expect(reply.handoff).toBe(false);
  });

  it("looks up a demo order by its number, also when the number comes alone", () => {
    // 142 is shipped, 143 delivered, 144 being packed (the status comes from the number)
    expect(ask(store, "Where is order #142?").reply).toEqual({
      answer: "Order 142 (Linen shirt) is on its way and should arrive in 1-2 working days.",
      handoff: false,
    });
    const alone = ask(store, "143");
    expect(alone.intent).toBe("order-status");
    expect(alone.reply.answer).toContain("Order 143");
    expect(alone.reply.answer).toContain("was delivered");
    expect(ask(store, "Var är min beställning 144?").reply.answer).toContain("is being packed");
  });

  it("sends an order number it can't find to a person", () => {
    for (const question of ["Where is order 999?", "99"]) {
      const { reply } = ask(store, question);
      expect(reply.answer, question).toContain("I can't find order");
      expect(reply.handoff, question).toBe(true);
    }
  });

  it("sends a damaged or wrong item to a person, even when it mentions returns or sizes", () => {
    for (const question of ["My jacket arrived damaged", "I got the wrong size", "It's torn, can I return it?"]) {
      const { intent, reply } = ask(store, question);
      expect(intent, question).toBe("damaged");
      expect(reply.handoff, question).toBe(true);
    }
  });

  it("only treats a bare number as an order at the store", () => {
    expect(ask(cafe, "142").intent).toBe("fallback");
  });

  it("adds a link when the intent has one", () => {
    const member = ask(cafe, "How do I become a member?");
    expect(member.intent).toBe("membership");
    expect(member.reply.link).toEqual({ label: "Join here", url: "/demo/liyan/membership/#membership" });

    const returns = ask(store, "Can I return a jacket?");
    expect(returns.reply.link).toEqual({ label: "Return policy", url: "/demo/brisvik/shipping-returns/#return-policy" });

    expect(ask(cafe, "Can I pay with cash?").reply.link).toBeUndefined();
  });

  it("keeps each tenant to its own topics", () => {
    // A clothing question at the café gets the fallback, not the store's answer
    expect(ask(cafe, "Can I return a jacket?").intent).toBe("fallback");
    expect(ask(store, "Do you have vegan options?").intent).toBe("fallback");
  });

  it("falls back with a list of topics and a pointer to a person", () => {
    const { intent, reply } = ask(cafe, "asdf");
    expect(intent).toBe("fallback");
    expect(reply.handoff).toBe(false);
    expect(reply.answer).toContain("opening hours");
    expect(reply.answer).toContain("membership");
    expect(reply.answer).toContain('"Talk to a person"');
    expect(ask(store, "asdf").reply.answer).toContain("returns");
  });
});

describe("intent bot", () => {
  it("answers from the tenant's intents", async () => {
    const reply = await intentBot.answer("Are you open on weekends?", [], { tenant: "liyan" });
    expect(reply.answer).toContain("9-17");
  });

  it("uses the FAQ for a tenant without intents", async () => {
    const faq = [{ question: "Do you ship abroad?", answer: "Yes, to all of the EU." }];
    const reply = await intentBot.answer("Do you ship abroad?", faq, { tenant: "some-new-shop" });
    expect(reply).toEqual({ answer: "Yes, to all of the EU.", handoff: false });
  });

  it("works through the mock AI too, link included", async () => {
    const bot = createAiBot({ provider: mockProvider, timeoutMs: 1000 });
    const reply = await bot.answer("How do I become a member?", demoTenants[1].faq, { tenant: "liyan" });
    expect(reply.link?.label).toBe("Join here");
  });
});
