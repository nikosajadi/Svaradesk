// Topics that always go to a human, whatever the bot thinks.
// Checked in code before any bot runs, so the AI never gets the chance to answer them.

export type HandoffRule = {
  topic: string;
  // Lowercase words or phrases. A trailing * matches any ending: "allerg*" matches "allergic".
  phrases: string[];
};

export const SENSITIVE_ANSWER = "A person should help you with this. I'm getting someone for you now.";

// Rules for every tenant
const everyTenant: HandoffRule[] = [
  {
    topic: "complaints",
    phrases: ["complain*", "unhappy", "disappointed", "unacceptable", "rude"],
  },
  {
    // Payment problems and refunds. "Which payment methods do you take?" is normal FAQ.
    topic: "payments and refunds",
    phrases: [
      "refund*", "chargeback", "charged", "overcharged", "money back", "reimburs*",
      "payment fail*", "payment problem*", "paid twice", "double charge*",
    ],
  },
];

// Extra rules per tenant slug
const perTenant: Record<string, HandoffRule[]> = {
  liyan: [
    {
      topic: "food allergies",
      phrases: [
        "allerg*", "gluten", "nut", "nuts", "peanut*", "lactose", "celiac", "coeliac",
        "intoleran*", "anaphyla*",
      ],
    },
  ],
};

export function rulesFor(tenantSlug: string): HandoffRule[] {
  return [...everyTenant, ...(perTenant[tenantSlug] ?? [])];
}

// Lowercase, no accents, single spaces between words
function normalize(text: string) {
  return ` ${text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;
}

function matches(text: string, phrase: string) {
  if (phrase.endsWith("*")) return text.includes(` ${phrase.slice(0, -1)}`);
  return text.includes(` ${phrase} `);
}

// The first rule the question falls under, or null
export function matchHandoffRule(question: string, rules: HandoffRule[]): HandoffRule | null {
  const text = normalize(question);
  return rules.find((rule) => rule.phrases.some((p) => matches(text, p))) ?? null;
}
