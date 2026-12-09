import { createServer } from "node:http";
import { createApp } from "./app.js";
import { prisma } from "./db.js";
import { env } from "./env.js";
import { startDemoCleanup } from "./lib/demo.js";
import { startRetention } from "./lib/retention.js";
import { createSocketServer } from "./socket/index.js";

// Start the HTTP and Socket.IO server
const app = createApp();
const httpServer = createServer(app);
const io = createSocketServer(httpServer);

httpServer.listen(env.port, () => {
  console.log(`Server listening on http://localhost:${env.port}`);
});

// Delete old chats now and once a day
const retention = startRetention(prisma, env.conversationRetentionDays);

// On the public demo, also delete demo chats that have gone quiet
const demoCleanup = env.demoMode ? startDemoCleanup(prisma, env.demoChatHours) : undefined;

// Close sockets, the server and the db pool on shutdown
async function shutdown() {
  clearInterval(retention);
  clearInterval(demoCleanup);
  io.close();
  httpServer.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
