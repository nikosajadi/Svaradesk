// Types and schemas shared by server, panel and widget

export * from "./schemas.js";
export * from "./socket.js";

export type HealthResponse =
  | { status: "ok" }
  | { status: "error"; message: string };
