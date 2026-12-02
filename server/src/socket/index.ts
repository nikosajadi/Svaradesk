import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { botFromEnv } from "../bot/index.js";
import type { Bot } from "../bot/types.js";
import { registerAgentNamespace } from "./agent.js";
import type { AgentNamespace, Hub, VisitorNamespace } from "./hub.js";
import { registerVisitorNamespace } from "./visitor.js";

// Socket.IO server. The widget and the panel are served by this same
// server, so no CORS setup is needed.
export function createSocketServer(httpServer: HttpServer, bot?: Bot) {
  const io = new Server(httpServer, {
    maxHttpBufferSize: 16 * 1024,
  });

  // /visitor for the widget, /agent for the operator panel
  const hub: Hub = {
    visitor: io.of("/visitor") as unknown as VisitorNamespace,
    agent: io.of("/agent") as unknown as AgentNamespace,
  };
  registerVisitorNamespace(hub, bot ?? botFromEnv());
  registerAgentNamespace(hub);
  return io;
}
