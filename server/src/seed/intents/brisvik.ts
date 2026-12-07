import type { Intent } from "../../bot/intents/match.js";

// Brisvik, the demo clothing store. Facts match the store's own site.
// Order matters: on a tie the intent higher up wins.

const site = "/demo/brisvik";

export const brisvikIntents: Intent[] = [
  {
    // A person has to look the order up
    id: "order-status",
    keywords: [
      "order", "my order", "order number", "where is my order", "track", "tracking", "parcel", "package",
      "not arrived", "hasn't arrived", "late",
      "beställning", "min beställning", "ordernummer", "spåra", "paket",
    ],
    reply: "Let me get a person to check your order. Have your order number ready, someone will reply here soon.",
    handoff: true,
    topic: "your order",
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
