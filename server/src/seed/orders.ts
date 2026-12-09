import type { BotReply } from "../bot/types.js";

// Brisvik's demo orders, numbers 100 to 200. Each one is made from its number,
// so there's no table to fill or keep in sync. A real shop would ask its own
// order system here.

export const firstOrder = 100;
export const lastOrder = 200;

export type OrderStatus = "packing" | "shipped" | "delivered";
export type DemoOrder = { number: number; item: string; status: OrderStatus };

const items = ["Wool sweater", "Rain jacket", "Linen shirt", "Merino socks", "Down vest", "Chinos", "Knit beanie"];
const statuses: OrderStatus[] = ["packing", "shipped", "delivered"];

// The order with this number, or null if there's no such order
export function findOrder(number: number): DemoOrder | null {
  if (!Number.isInteger(number) || number < firstOrder || number > lastOrder) return null;
  return { number, item: items[number % items.length], status: statuses[number % statuses.length] };
}

// The first number in the text, like "142" in "Where is order #142?"
export function orderNumberIn(text: string): number | null {
  const match = text.match(/\d+/);
  return match ? Number(match[0]) : null;
}

// What the bot says about an order question
export function orderReply(question: string): BotReply {
  const number = orderNumberIn(question);
  if (number === null) {
    return {
      answer: `Sure, I can check that. What's your order number? It's in your order confirmation email.`,
      handoff: false,
    };
  }

  const order = findOrder(number);
  if (!order) {
    return {
      answer: `I can't find order ${number}. Let me get a person to look into it, someone will reply here soon.`,
      handoff: true,
    };
  }

  const what = `Order ${order.number} (${order.item})`;
  const answers: Record<OrderStatus, string> = {
    packing: `${what} is being packed and ships tomorrow. You'll get a tracking link by email.`,
    shipped: `${what} is on its way and should arrive in 1-2 working days.`,
    delivered: `${what} was delivered. If something is wrong with it, just tell me here.`,
  };
  return { answer: answers[order.status], handoff: false };
}
