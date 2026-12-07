import type { Intent } from "../../bot/intents/match.js";
import { brisvikIntents } from "./brisvik.js";
import { liyanIntents } from "./liyan.js";

// Ready-made answers for the two demo tenants, by slug.
// Other tenants have none and get the keyword bot with their FAQ.
export const demoIntents: Record<string, Intent[]> = {
  liyan: liyanIntents,
  brisvik: brisvikIntents,
};
