import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { logError } from "./log.js";

// Errors with an HTTP status. Throw them from any route.
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = () => new HttpError(404, "Not found");

// Turns thrown errors into JSON responses
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Invalid request",
      issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  // Bad JSON in the request body
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Invalid JSON" });
    return;
  }
  logError("http", err);
  res.status(500).json({ error: "Something went wrong" });
};
