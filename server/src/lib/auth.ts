import type { RequestHandler, Request } from "express";
import jwt from "jsonwebtoken";
import { env } from "../env.js";
import { HttpError } from "./http.js";

export type Role = "agent" | "admin";

// What we keep in the token. tenantId is only ever read from here.
export type AuthInfo = {
  operatorId: string;
  tenantId: string;
  role: Role;
};

declare global {
  namespace Express {
    interface Request {
      auth?: AuthInfo;
    }
  }
}

// Operator and visitor tokens use the same secret, so the audience keeps them apart
const OPERATOR_AUDIENCE = "operator";

export function signToken(info: AuthInfo): string {
  return jwt.sign({ tenantId: info.tenantId, role: info.role }, env.jwtSecret, {
    subject: info.operatorId,
    audience: OPERATOR_AUDIENCE,
    expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): AuthInfo {
  const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"], audience: OPERATOR_AUDIENCE });
  if (typeof payload === "string" || !payload.sub || typeof payload.tenantId !== "string") {
    throw new Error("Bad token payload");
  }
  if (payload.role !== "agent" && payload.role !== "admin") {
    throw new Error("Bad role");
  }
  return { operatorId: payload.sub, tenantId: payload.tenantId, role: payload.role };
}

// Needs "Authorization: Bearer <token>"
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    throw new HttpError(401, "Missing token");
  }
  try {
    req.auth = verifyToken(token);
  } catch {
    throw new HttpError(401, "Invalid or expired token");
  }
  next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (getAuth(req).role !== "admin") {
    throw new HttpError(403, "Admins only");
  }
  next();
};

export function getAuth(req: Request): AuthInfo {
  if (!req.auth) throw new HttpError(401, "Missing token");
  return req.auth;
}
