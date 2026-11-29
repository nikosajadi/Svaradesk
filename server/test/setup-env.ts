import { inject } from "vitest";

// Runs before each test file, before the app is imported
process.env.DATABASE_URL = inject("databaseUrl");
process.env.JWT_SECRET = "test-jwt-secret";
