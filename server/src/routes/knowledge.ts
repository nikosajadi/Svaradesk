import { Router } from "express";
import { idParams, knowledgeBody } from "@svaradesk/shared";
import { prisma } from "../db.js";
import { getAuth, requireAdmin, requireAuth } from "../lib/auth.js";
import { blockInDemo } from "../lib/demo.js";
import { notFound } from "../lib/http.js";
import { knowledgeSelect } from "../lib/select.js";

// FAQ items for the bot. Admins only. In demo mode they can read but not change them.
export const knowledgeRouter = Router();
knowledgeRouter.use("/knowledge", requireAuth, requireAdmin);
knowledgeRouter.use("/knowledge", (req, res, next) => (req.method === "GET" ? next() : blockInDemo(req, res, next)));

knowledgeRouter.get("/knowledge", async (req, res) => {
  const { tenantId } = getAuth(req);
  const items = await prisma.knowledgeItem.findMany({
    where: { tenantId },
    orderBy: { question: "asc" },
    select: knowledgeSelect,
  });
  res.json({ items });
});

knowledgeRouter.post("/knowledge", async (req, res) => {
  const { tenantId } = getAuth(req);
  const data = knowledgeBody.parse(req.body);
  const item = await prisma.knowledgeItem.create({
    data: { ...data, tenantId },
    select: knowledgeSelect,
  });
  res.status(201).json(item);
});

knowledgeRouter.put("/knowledge/:id", async (req, res) => {
  const { tenantId } = getAuth(req);
  const { id } = idParams.parse(req.params);
  const data = knowledgeBody.parse(req.body);

  // updateMany with tenantId, so an id from another tenant matches nothing
  const { count } = await prisma.knowledgeItem.updateMany({ where: { id, tenantId }, data });
  if (count === 0) throw notFound();

  const item = await prisma.knowledgeItem.findUniqueOrThrow({ where: { id }, select: knowledgeSelect });
  res.json(item);
});

knowledgeRouter.delete("/knowledge/:id", async (req, res) => {
  const { tenantId } = getAuth(req);
  const { id } = idParams.parse(req.params);

  const { count } = await prisma.knowledgeItem.deleteMany({ where: { id, tenantId } });
  if (count === 0) throw notFound();
  res.status(204).end();
});
