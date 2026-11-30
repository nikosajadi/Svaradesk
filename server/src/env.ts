import { fileURLToPath } from "node:url";
import { config } from "dotenv";

// Load the .env file from the repo root. Works from src/ and dist/.
// Skipped when DATABASE_URL is already set, for example on Render or in tests.
if (!process.env.DATABASE_URL) {
  config({ path: fileURLToPath(new URL("../../.env", import.meta.url)), quiet: true });
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing env var ${name}. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: "8h",
  visitorTokenExpiresIn: "30d",
};
