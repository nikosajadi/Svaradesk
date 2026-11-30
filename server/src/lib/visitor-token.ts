import jwt from "jsonwebtoken";
import { env } from "../env.js";

// Token a widget visitor gets when they start a conversation.
// It ties the visitor to exactly one conversation of one tenant.

const VISITOR_AUDIENCE = "visitor";

export type VisitorInfo = {
  visitorId: string;
  conversationId: string;
  tenantId: string;
};

export function signVisitorToken(info: VisitorInfo): string {
  return jwt.sign({ conversationId: info.conversationId, tenantId: info.tenantId }, env.jwtSecret, {
    subject: info.visitorId,
    audience: VISITOR_AUDIENCE,
    expiresIn: env.visitorTokenExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

export function verifyVisitorToken(token: string): VisitorInfo {
  const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"], audience: VISITOR_AUDIENCE });
  if (
    typeof payload === "string" ||
    !payload.sub ||
    typeof payload.conversationId !== "string" ||
    typeof payload.tenantId !== "string"
  ) {
    throw new Error("Bad visitor token");
  }
  return { visitorId: payload.sub, conversationId: payload.conversationId, tenantId: payload.tenantId };
}
