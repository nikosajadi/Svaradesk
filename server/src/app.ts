import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express, { type RequestHandler } from "express";
import swaggerUi from "swagger-ui-express";
import type { HealthResponse } from "@svaradesk/shared";
import { isDatabaseUp } from "./db.js";
import { errorHandler, notFound } from "./lib/http.js";
import { openApiDocument } from "./openapi.js";
import { authRouter } from "./routes/auth.js";
import { conversationsRouter } from "./routes/conversations.js";
import { knowledgeRouter } from "./routes/knowledge.js";
import { statsRouter } from "./routes/stats.js";
import { tenantRouter } from "./routes/tenant.js";
import { widgetRouter } from "./routes/widget.js";

// Built widget files. Same path from src/ and dist/.
const widgetDist = fileURLToPath(new URL("../../widget/dist/", import.meta.url));
const panelOut = fileURLToPath(new URL("../../panel/out/", import.meta.url));
const demoSitesDir = fileURLToPath(new URL("../../demo-sites/", import.meta.url));

// Static Next.js export. The browser asks for "__next.menu.__PAGE__.txt" when it
// prefetches a page, but the export writes "__next.menu/__PAGE__.txt".
function nextStatic(dir: string): RequestHandler {
  const serve = express.static(dir);
  return (req, res, next) => {
    req.url = req.url.replace(/(\/__next\.[^/?]+)\.(__PAGE__\.txt)/, "$1/$2");
    serve(req, res, next);
  };
}

// Demo sites: each one is a static export in demo-sites/<name>/out, served at
// /demo/<name>. No site names here, so a new demo site needs no server change.
function demoSites(): RequestHandler {
  const handlers = new Map<string, RequestHandler>();
  return (req, res, next) => {
    const site = String(req.params.site);
    if (!/^[a-z0-9-]+$/.test(site)) return next();

    let serve = handlers.get(site);
    if (!serve) {
      const dir = `${demoSitesDir}${site}/out`;
      if (!existsSync(dir)) return next();
      serve = nextStatic(dir);
      handlers.set(site, serve);
    }
    serve(req, res, next);
  };
}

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
  app.use("/api", authRouter, widgetRouter, conversationsRouter, knowledgeRouter, tenantRouter, statsRouter);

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
  app.use("/panel", nextStatic(panelOut));

  // Demo sites
  app.use("/demo/:site", demoSites());

  // Start page with links to the demo sites and the panel. It lives next to
  // the demo sites, so it has no business names in server code.
  app.get("/", (_req, res, next) => {
    if (!existsSync(`${demoSitesDir}index.html`)) return next();
    res.sendFile("index.html", { root: demoSitesDir });
  });

  app.use(errorHandler);
  return app;
}
