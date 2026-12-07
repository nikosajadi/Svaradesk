import { describe, expect, it } from "vitest";
import { GREETING_ANSWER, HANDOFF_ANSWER, keywordBot, NO_MATCH_ANSWER } from "../src/bot/keyword-bot.js";
import { demoTenants } from "../src/seed/demo-data.js";

const brisvikFaq = demoTenants[0].faq;
const liyanFaq = demoTenants[1].faq;

describe("keyword bot", () => {
  it("answers from the matching FAQ item", () => {
    const reply = keywordBot.answer("How long does the delivery take?", brisvikFaq);
    expect(reply).toEqual({ answer: "Orders in Sweden arrive in 2-4 working days.", handoff: false });
  });

  it("matches small word changes and ignores case and accents", () => {
    expect(keywordBot.answer("RETURNS??", brisvikFaq).answer).toContain("return unused items");
    expect(keywordBot.answer("When are you open? opening hours", liyanFaq).answer).toContain("Monday to Friday");
  });

  it("hands over when someone asks for a human", () => {
    expect(keywordBot.answer("Can I talk to a real person?", brisvikFaq)).toEqual({
      answer: HANDOFF_ANSWER,
      handoff: true,
    });
  });

  it("hands over when nothing matches", () => {
    expect(keywordBot.answer("Do you sell bicycles?", liyanFaq)).toEqual({ answer: NO_MATCH_ANSWER, handoff: true });
  });

  it("answers a plain greeting itself and keeps the chat with the bot", () => {
    for (const hello of ["Hello", "hi!", "Hej", "Hallå", "Good morning", "hey there"]) {
      expect(keywordBot.answer(hello, liyanFaq)).toEqual({ answer: GREETING_ANSWER, handoff: false });
    }
  });

  it("treats a greeting with a question as a question", () => {
    expect(keywordBot.answer("Hi, how long does delivery take?", brisvikFaq).answer).toContain("2-4 working days");
    expect(keywordBot.answer("Hello, do you sell bicycles?", liyanFaq)).toEqual({
      answer: NO_MATCH_ANSWER,
      handoff: true,
    });
  });

  it("hands over when the tenant has no FAQ", () => {
    expect(keywordBot.answer("Is shipping free?", []).handoff).toBe(true);
  });
});
