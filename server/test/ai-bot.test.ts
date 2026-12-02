import { afterEach, describe, expect, it, vi } from "vitest";
import { buildMessages, createAiBot } from "../src/bot/ai/ai-bot.js";
import { mockProvider } from "../src/bot/ai/mock-provider.js";
import { createProvider, type CompletionRequest, type LlmProvider } from "../src/bot/ai/provider.js";
import { matchHandoffRule, rulesFor } from "../src/bot/handoff-rules.js";
import { NO_MATCH_ANSWER } from "../src/bot/keyword-bot.js";
import { createRateLimiter } from "../src/lib/rate-limit.js";
import { demoTenants } from "../src/seed/demo-data.js";

const brisvikFaq = demoTenants[0].faq;
const liyanFaq = demoTenants[1].faq;

// A fake model that records what it was sent and replies with fixed text
function fakeProvider(reply: (req: CompletionRequest) => Promise<string>) {
  const calls: CompletionRequest[] = [];
  const provider: LlmProvider = {
    name: "fake",
    complete: (req) => {
      calls.push(req);
      return reply(req);
    },
  };
  return { provider, calls };
}

afterEach(() => vi.restoreAllMocks());

describe("AI bot", () => {
  it("returns the model's JSON answer", async () => {
    const { provider } = fakeProvider(async () => '{"answer": "Yes, 30 days.", "handoff": false}');
    const bot = createAiBot({ provider, timeoutMs: 1000 });
    expect(await bot.answer("Can I return a shirt?", brisvikFaq)).toEqual({ answer: "Yes, 30 days.", handoff: false });
  });

  it("accepts JSON wrapped in code fences", async () => {
    const { provider } = fakeProvider(async () => '```json\n{"answer": "A person will help.", "handoff": true}\n```');
    const bot = createAiBot({ provider, timeoutMs: 1000 });
    expect((await bot.answer("Hm?", brisvikFaq)).handoff).toBe(true);
  });

  it("sends only the system prompt with the tenant's FAQ and the last few messages", async () => {
    const { provider, calls } = fakeProvider(async () => '{"answer": "ok", "handoff": false}');
    const bot = createAiBot({ provider, timeoutMs: 1000 });
    const history = Array.from({ length: 10 }, (_, i) => ({
      sender: i % 2 === 0 ? ("visitor" as const) : ("bot" as const),
      text: `message ${i}`,
    }));

    await bot.answer("Is shipping free?", brisvikFaq, { history, sensitiveTopics: ["complaints"] });

    const [req] = calls;
    expect(Object.keys(req).sort()).toEqual(["messages", "signal", "system"]);
    // Own FAQ in, the other tenant's FAQ out
    expect(req.system).toContain("Q: Is shipping free?\nA: Shipping is free on orders over 499 SEK.");
    expect(req.system).not.toContain("opening hours");
    expect(req.system).toContain("Always set handoff to true for these topics: complaints.");
    // Only the last 6 history messages, and the question last
    const sent = req.messages.map((m) => m.content).join("\n");
    expect(sent).not.toContain("message 3");
    expect(sent).toContain("message 4");
    expect(req.messages.at(-1)).toEqual({ role: "user", content: "Is shipping free?" });
  });

  it("falls back to the keyword bot when the model errors, without logging the text", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { provider } = fakeProvider(async (req) => {
      throw new Error(`upstream failed for: ${req.messages.at(-1)?.content}`);
    });
    const bot = createAiBot({ provider, timeoutMs: 1000 });

    const reply = await bot.answer("Is shipping free? my secret order 1042", brisvikFaq);
    expect(reply).toEqual({ answer: "Shipping is free on orders over 499 SEK.", handoff: false });

    const logged = warn.mock.calls.flat().join(" ");
    expect(logged).toContain("fake failed");
    expect(logged).not.toContain("secret order");
  });

  it("falls back when the model is too slow, and aborts the call", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let aborted = false;
    const { provider } = fakeProvider(
      (req) =>
        new Promise((resolve) => {
          req.signal.addEventListener("abort", () => (aborted = true));
          setTimeout(() => resolve('{"answer": "late", "handoff": false}'), 2000);
        }),
    );
    const bot = createAiBot({ provider, timeoutMs: 50 });

    const reply = await bot.answer("Do you sell bicycles?", liyanFaq);
    expect(reply).toEqual({ answer: NO_MATCH_ANSWER, handoff: true });
    expect(aborted).toBe(true);
  });

  it("falls back when the model returns something that isn't the right JSON", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const bad of ["Sure! Shipping is free.", '{"answer": "", "handoff": false}', '{"answer": "Hi"}']) {
      const { provider } = fakeProvider(async () => bad);
      const bot = createAiBot({ provider, timeoutMs: 1000 });
      expect(await bot.answer("Is shipping free?", brisvikFaq)).toEqual({
        answer: "Shipping is free on orders over 499 SEK.",
        handoff: false,
      });
    }
  });

  it("works end to end with the mock provider", async () => {
    const bot = createAiBot({ provider: mockProvider, timeoutMs: 1000 });
    expect(await bot.answer("Do you have wifi?", liyanFaq)).toEqual({
      answer: "Yes, free wifi. The password is on the receipt.",
      handoff: false,
    });
  });
});

describe("buildMessages", () => {
  it("starts with the visitor and joins same-role messages", () => {
    const turns = buildMessages(
      [
        { sender: "bot", text: "Welcome" },
        { sender: "visitor", text: "Hi" },
        { sender: "visitor", text: "Anyone?" },
        { sender: "operator", text: "Hello" },
      ],
      "Where is my order?",
    );
    expect(turns).toEqual([
      { role: "user", content: "Hi\nAnyone?" },
      { role: "assistant", content: "Hello" },
      { role: "user", content: "Where is my order?" },
    ]);
  });
});

describe("createProvider", () => {
  it("returns no provider without a key, so the keyword bot is used", () => {
    expect(createProvider({ provider: "mock" })).toBeNull();
  });

  it("returns the mock provider", () => {
    expect(createProvider({ provider: "mock", apiKey: "x" })?.name).toBe("mock");
  });

  it("returns no provider for an unknown name", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(createProvider({ provider: "nope", apiKey: "x" })).toBeNull();
  });
});

describe("handoff rules", () => {
  // Each tenant's own rules come from the seed data, like in the database
  const ownRules = (slug: string) => demoTenants.find((t) => t.slug === slug)!.handoffRules;
  const topic = (q: string, slug: string) => matchHandoffRule(q, rulesFor(ownRules(slug)))?.topic ?? null;

  it("sends food allergy questions at the café to a person", () => {
    expect(topic("Is the cake safe for a nut allergy?", "liyan")).toBe("food allergies");
    expect(topic("Are your buns gluten free?", "liyan")).toBe("food allergies");
    expect(topic("I'm ALLERGIC to milk", "liyan")).toBe("food allergies");
  });

  it("only has the allergy rule at the café", () => {
    expect(topic("Is the shirt OK for a nut allergy?", "brisvik")).toBeNull();
  });

  it("sends complaints, payment problems and refunds to a person at every tenant", () => {
    expect(topic("I want to complain about my order", "brisvik")).toBe("complaints");
    expect(topic("When do I get my refund?", "brisvik")).toBe("payments and refunds");
    expect(topic("I was charged twice", "liyan")).toBe("payments and refunds");
  });

  it("leaves normal questions to the bot", () => {
    expect(topic("Which payment methods do you take?", "brisvik")).toBeNull();
    expect(topic("Do you have vegan options?", "liyan")).toBeNull();
    expect(topic("What's in the nutrition info?", "liyan")).toBeNull();
  });
});

describe("rate limiter", () => {
  it("allows the limit per key and window, then blocks until the window moves on", () => {
    let now = 0;
    const limiter = createRateLimiter(3, 60_000, () => now);
    expect([1, 2, 3, 4].map(() => limiter.allow("a"))).toEqual([true, true, true, false]);
    expect(limiter.allow("b")).toBe(true);
    now = 60_001;
    expect(limiter.allow("a")).toBe(true);
  });
});
