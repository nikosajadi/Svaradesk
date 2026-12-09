import type { Intent } from "../../bot/intents/match.js";
import { orderReply } from "../orders.js";

// Brisvik, the demo clothing store. Facts match the store's own site.
// Order matters: on a tie the intent higher up wins.

const site = "/demo/brisvik";

export const brisvikIntents: Intent[] = [
  {
    // The bot looks the order up itself (demo orders 100 to 200, see seed/orders.ts).
    // Without a number it asks for one. An unknown number goes to a person.
    id: "order-status",
    keywords: [
      "order", "my order", "order number", "where is my order", "track", "tracking", "parcel", "package",
      "not arrived", "hasn't arrived", "late",
      "beställning", "min beställning", "ordernummer", "spåra", "paket",
    ],
    // A message that is only a number, the answer to "What's your order number?"
    matches: (text) => /^ #?\d+ $/.test(text),
    reply: "Sure, I can check that. What's your order number?",
    answer: orderReply,
    topic: "your order",
  },
  {
    // Something went wrong with what arrived. A person sorts these out.
    // Above returns and sizes, so "wrong size" or "damaged, can I return it?" lands here.
    id: "damaged",
    keywords: [
      "damaged", "broken", "torn", "ripped", "hole", "faulty", "defect", "defective", "stain", "stained",
      "wrong item", "wrong size", "wrong colour", "wrong color", "missing", "complaint", "complain",
      "trasig", "skadad", "fel vara", "fel storlek", "saknas", "reklamation", "reklamera",
    ],
    reply:
      "I'm sorry about that! Let me get a person to sort it out. " +
      "A photo of the item helps, someone will reply here soon.",
    handoff: true,
    topic: "a damaged or wrong item",
  },
  {
    id: "returns",
    keywords: [
      "return", "returns", "returning", "send back", "exchange", "swap",
      "retur", "returnera", "returer", "byta", "ångerrätt",
    ],
    reply:
      "You can return unused items with the tags on within 30 days of delivery, sale items too. " +
      "The money goes back to the way you paid within 5-7 working days.",
    link: { label: "Return policy", url: `${site}/shipping-returns/#return-policy` },
    topic: "returns",
  },
  {
    id: "sizes",
    keywords: [
      "size", "sizes", "sizing", "size guide", "fit", "fits", "measurements", "small", "medium", "large",
      "storlek", "storlekar", "passar", "storleksguide",
    ],
    reply: "Every product page has a size guide under the size picker.",
    link: { label: "See the products", url: `${site}/products/` },
    topic: "sizes",
  },
  {
    id: "shipping",
    keywords: [
      "shipping", "delivery", "deliver", "ship", "ships", "arrive", "how long", "free shipping", "postage",
      "frakt", "fraktfritt", "leverans", "leverera", "leveranstid",
    ],
    reply: "Orders in Sweden arrive in 2-4 working days. Shipping is free over 499 SEK, otherwise it costs 49 SEK.",
    link: { label: "Shipping & returns", url: `${site}/shipping-returns/` },
    topic: "shipping",
  },
  {
    id: "payment",
    keywords: [
      "pay", "payment", "payments", "card", "credit card", "swish", "klarna", "invoice", "cash",
      "betala", "betalning", "kort", "faktura",
    ],
    reply: "We take card, Swish and Klarna.",
    topic: "payment",
  },
];
