import { Router } from "express";
import bcrypt from "bcryptjs";
import { loginBody } from "@svaradesk/shared";
import { prisma } from "../db.js";
import { getAuth, requireAuth, signToken } from "../lib/auth.js";
import { HttpError } from "../lib/http.js";
import { operatorSelect, tenantSelect } from "../lib/select.js";

export const authRouter = Router();

// Used when the email is unknown, so the reply takes the same time either way
const dummyHash = bcrypt.hashSync("not-a-real-password", 10);

// Login
authRouter.post("/auth/login", async (req, res) => {
  const { email, password } = loginBody.parse(req.body);

  const found = await prisma.operator.findUnique({ where: { email: email.toLowerCase() } });
  const ok = await bcrypt.compare(password, found?.passwordHash ?? dummyHash);
  if (!found || !ok) {
    throw new HttpError(401, "Wrong email or password");
  }

  const token = signToken({ operatorId: found.id, tenantId: found.tenantId, role: found.role });
  res.json({
    token,
    operator: { id: found.id, email: found.email, name: found.name, role: found.role },
  });
});

// Current operator and their tenant
authRouter.get("/me", requireAuth, async (req, res) => {
  const { operatorId, tenantId } = getAuth(req);

  const found = await prisma.operator.findFirst({
    where: { id: operatorId, tenantId },
    select: { ...operatorSelect, tenant: { select: tenantSelect } },
  });
  if (!found) throw new HttpError(401, "Operator no longer exists");

  const { tenant, ...operator } = found;
  res.json({ operator, tenant });
});
