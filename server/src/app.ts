import { fileURLToPath } from "node:url";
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

// Built widget files. Same path from src/ and dist/.
const widgetDist = fileURLToPath(new URL("../../widget/dist/", import.meta.url));
const panelOut = fileURLToPath(new URL("../../panel/out/", import.meta.url));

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

  // Widget: the loader script and the chat app shown in the iframe
  app.get("/widget.js", (_req, res) => {
    res.sendFile("widget.js", { root: widgetDist });
  });
  app.use("/widget", express.static(widgetDist));

  // Operator panel: the static Next.js export
  app.use("/panel", express.static(panelOut));

  app.use(errorHandler);
  return app;
}
