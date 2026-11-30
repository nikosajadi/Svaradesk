import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { registerVisitorNamespace } from "./visitor.js";

// Socket.IO server. The widget runs inside an iframe served by this same
// server, so no CORS setup is needed.
export function createSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    maxHttpBufferSize: 16 * 1024,
  });
  registerVisitorNamespace(io);
  return io;
}
