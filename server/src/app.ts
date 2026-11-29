import express from "express";
import swaggerUi from "swagger-ui-express";
import type { HealthResponse } from "@svaradesk/shared";
import { isDatabaseUp } from "./db.js";
import { errorHandler, notFound } from "./lib/http.js";
import { openApiDocument } from "./openapi.js";
import { authRouter } from "./routes/auth.js";
import { conversationsRouter } from "./routes/conversations.js";
import { knowledgeRouter } from "./routes/knowledge.js";
import { tenantRouter } from "./routes/tenant.js";
import { widgetRouter } from "./routes/widget.js";

export function createApp() {
  const app = express();
  app.use(express.json({ limit: "100kb" }));

  // Health
  app.get("/api/health", async (_req, res) => {
    if (await isDatabaseUp()) {
      const body: HealthResponse = { status: "ok" };
      res.json(body);
      return;
    }
    const body: HealthResponse = { status: "error", message: "database unreachable" };
    res.status(503).json(body);
  });

  // API docs
  app.get("/api/openapi.json", (_req, res) => {
    res.json(openApiDocument);
  });
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

  // Routes
  app.use("/api", authRouter, widgetRouter, conversationsRouter, knowledgeRouter, tenantRouter);

  // Unknown API routes
  app.use("/api", () => {
    throw notFound();
  });

  app.use(errorHandler);
  return app;
}
