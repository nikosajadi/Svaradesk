import { createApp } from "./app.js";
import { prisma } from "./db.js";
import { env } from "./env.js";

// Start the HTTP server
const app = createApp();
const server = app.listen(env.port, () => {
  console.log(`Server listening on http://localhost:${env.port}`);
});

// Close the server and the db pool on shutdown
async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
