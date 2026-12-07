import { expect, test } from "@playwright/test";

// Seed password from e2e/server.ts. Importing that file would start a server.
const PASSWORD = "e2e-password-123";

// The whole support flow: visitor asks, bot answers, visitor asks for a
// person, an operator claims the chat and replies, the visitor sees it.
test("visitor gets help from the bot, then from an operator", async ({ browser }) => {
  // Visitor on the Brisvik demo shop
  const visitorPage = await (await browser.newContext()).newPage();
  await visitorPage.goto("/demo/brisvik/");

  // The bubble and the iframe sit in a closed shadow root, which locators
  // can't enter. So click the bubble where a person would, bottom right,
  // and find the chat through the page's frames.
  await expect.poll(() => visitorPage.frames().some((f) => f.url().includes("/widget/frame.html"))).toBe(true);
  const { width, height } = visitorPage.viewportSize()!;
  await visitorPage.mouse.click(width - 50, height - 50);
  const chat = visitorPage.frames().find((f) => f.url().includes("/widget/frame.html"))!;

  // The bot answers, with a link to the page about it
  await chat.getByLabel("Type your message").fill("How long does delivery take?");
  await chat.getByRole("button", { name: "Send" }).click();
  await expect(chat.getByText("Orders in Sweden arrive in 2-4 working days.")).toBeVisible();
  const link = chat.getByRole("link", { name: /Shipping & returns/ });
  await expect(link).toBeVisible();
  // Same site, so it opens in the same tab (the whole page, not the chat)
  await expect(link).toHaveAttribute("target", "_top");
  await expect(link).toHaveAttribute("href", /\/demo\/brisvik\/shipping-returns\/$/);

  // Ask for a person
  await chat.getByRole("button", { name: "Talk to a person" }).click();
  await expect(chat.getByText("Waiting for a person to join")).toBeVisible();

  // Operator logs in and claims the chat
  const operatorPage = await (await browser.newContext()).newPage();
  await operatorPage.goto("/panel/login/");
  await operatorPage.getByLabel("Email").fill("elsa@brisvik.example");
  await operatorPage.getByLabel("Password").fill(PASSWORD);
  await operatorPage.getByRole("button", { name: "Log in" }).click();
  await operatorPage.getByRole("button", { name: /^Claim chat with visitor/ }).click();

  // The operator sees the bot history and replies
  const log = operatorPage.getByRole("log", { name: "Messages" });
  await expect(log.getByText("How long does delivery take?")).toBeVisible();
  await operatorPage.getByPlaceholder("Write a reply…").fill("Hi, I'm Elsa. How can I help?");
  await operatorPage.getByRole("button", { name: "Send" }).click();

  // The visitor sees who joined and the reply
  await expect(chat.getByText("Elsa Lind joined the conversation.")).toBeVisible();
  await expect(chat.getByText("Hi, I'm Elsa. How can I help?")).toBeVisible();
});
