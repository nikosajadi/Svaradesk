import { Router } from "express";
import { tenantSettingsBody } from "@svaradesk/shared";
import { prisma } from "../db.js";
import { getAuth, requireAdmin, requireAuth } from "../lib/auth.js";
import { blockInDemo } from "../lib/demo.js";
import { tenantSelect } from "../lib/select.js";

export const tenantRouter = Router();

// Update name, color or welcome text of the operator's own tenant. Off in demo mode.
tenantRouter.put("/tenant/settings", requireAuth, requireAdmin, blockInDemo, async (req, res) => {
  const { tenantId } = getAuth(req);
  const data = tenantSettingsBody.parse(req.body);

  const tenant = await prisma.tenant.update({
    where: { id: tenantId },
    data,
    select: tenantSelect,
  });
  res.json(tenant);
});
