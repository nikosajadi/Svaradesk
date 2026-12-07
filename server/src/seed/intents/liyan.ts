import { normalize, type Intent } from "../../bot/intents/match.js";

// Kafé Liyan, the demo café. Facts match the café's own site.
// Order matters: on a tie the intent higher up wins.

const site = "/demo/liyan";

// "a table for 10", "we are eight", "a big group"
const BIG_GROUP_WORDS = [
  "eight", "nine", "ten", "eleven", "twelve", "fifteen", "twenty", "large group", "big group",
  "åtta", "nio", "tio", "elva", "tolv", "femton", "tjugo", "stor grupp",
];

function bigGroup(text: string): boolean {
  const numbers = text.match(/\d+/g)?.map(Number) ?? [];
  if (numbers.some((n) => n >= 8)) return true;
  const t = normalize(text);
  return BIG_GROUP_WORDS.some((w) => t.includes(normalize(w)));
}

export const liyanIntents: Intent[] = [
  {
    // Never answered by the bot. A person always takes allergy questions.
    id: "allergy",
    keywords: [
      "allergy", "allergies", "allergic", "gluten", "gluten free", "celiac", "coeliac", "nut", "nuts",
      "peanut", "peanuts", "lactose", "dairy", "egg", "eggs", "intolerance", "intolerant",
      "allergi", "allergisk", "glutenfri", "nötter", "jordnötter", "laktos", "laktosfri",
    ],
    reply: "For allergy questions I'll get a person, so you get a safe answer. Someone will reply here soon.",
    handoff: true,
  },
  {
    // Above hours, so "Are you open on weekends?" lands here
    id: "weekend",
    keywords: ["weekend", "weekends", "saturday", "saturdays", "sunday", "sundays", "helg", "helgen", "helger", "lördag", "söndag"],
    reply: "On Saturdays and Sundays we're open 9-17.",
    link: { label: "Opening hours", url: `${site}/hours/` },
  },
  {
    // Same idea for a weekday, like "How about Monday?"
    id: "weekday",
    keywords: [
      "weekday", "weekdays", "monday", "mondays", "tuesday", "tuesdays", "wednesday", "wednesdays",
      "thursday", "thursdays", "friday", "fridays",
      "vardag", "vardagar", "måndag", "tisdag", "onsdag", "torsdag", "fredag",
    ],
    reply: "Monday to Friday we're open 7-18.",
    link: { label: "Opening hours", url: `${site}/hours/` },
  },
  {
    id: "hours",
    keywords: [
      "open", "opening", "opening hours", "hours", "close", "closing", "closed", "what time",
      "öppet", "öppettider", "stänger", "stängt",
    ],
    reply: "We're open Monday to Friday 7-18, and Saturday and Sunday 9-17.",
    link: { label: "Opening hours", url: `${site}/hours/` },
    topic: "opening hours",
  },
  {
    id: "vegan",
    keywords: [
      "vegan", "vegans", "plant based", "oat milk", "vegetarian", "veggie",
      "vegansk", "veganskt", "havremjölk", "vegetarisk",
    ],
    reply: "Yes! We always have vegan pastries, and oat milk costs nothing extra. Vegan items are marked on the menu.",
    link: { label: "See the menu", url: `${site}/menu/` },
    topic: "vegan options",
  },
  {
    id: "menu",
    keywords: [
      "menu", "price", "prices", "cost", "costs", "how much", "food", "eat", "lunch", "breakfast",
      "cake", "cakes", "bun", "buns", "coffee", "latte", "soup", "sandwich", "pastry", "pastries", "fika",
      "meny", "pris", "priser", "kostar", "mat", "kaffe", "bulle", "bullar", "kanelbulle", "soppa",
    ],
    reply: "We bake every morning: cardamom buns from 38 kr, coffee, cakes and a soup of the day for 115 kr. The full menu has all the prices.",
    link: { label: "See the menu", url: `${site}/menu/` },
    topic: "the menu and prices",
  },
  {
    id: "wifi",
    keywords: ["wifi", "wi fi", "internet", "password", "wlan", "lösenord"],
    reply: "Yes, we have free wifi. The password is printed on your receipt.",
    topic: "wifi",
  },
  {
    id: "payment",
    keywords: [
      "pay", "payment", "payments", "card", "cards", "credit card", "swish", "cash", "money",
      "betala", "betalning", "kort", "kontant", "kontanter",
    ],
    reply: "You can pay by card or Swish. We don't take cash.",
    topic: "payment",
  },
  {
    // Groups of 8 or more go to a person
    id: "booking",
    keywords: [
      "book", "booking", "bookings", "reserve", "reservation", "table", "tables", "group", "groups", "party",
      "boka", "bokning", "bord", "grupp",
    ],
    reply: "We don't take bookings, just come by and pick a free table. For a group of 8 or more, ask here and a person will help you plan it.",
    topic: "booking a table",
    special: {
      test: bigGroup,
      reply: "A group of 8 or more, lovely! Let me get a person to help you plan it. Someone will reply here soon.",
      handoff: true,
    },
  },
  {
    id: "location",
    keywords: [
      "where", "address", "location", "located", "find you", "directions", "map", "parking",
      "adress", "ligger", "hitta", "vägbeskrivning",
    ],
    reply: "You'll find us at Ågatan 14 in Uppsala, a short walk from the central station.",
    topic: "where we are",
  },
  {
    id: "membership",
    keywords: [
      "member", "members", "membership", "become a member", "join", "sign up", "signup", "register",
      "discount", "discounts", "loyalty", "loyalty card",
      "medlem", "medlemmar", "medlemskap", "bli medlem", "rabatt",
    ],
    reply: "Members get 10% off everything and a free coffee on their birthday. It's free to join.",
    link: { label: "Join here", url: `${site}/membership/#membership` },
    topic: "membership",
  },
  {
    id: "gift-cards",
    keywords: ["gift card", "gift cards", "gift", "voucher", "presentkort"],
    reply: "Yes, you can buy gift cards at the counter.",
    topic: "gift cards",
  },
];
