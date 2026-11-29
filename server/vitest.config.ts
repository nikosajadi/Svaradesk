import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    globalSetup: ["test/global-setup.ts"],
    setupFiles: ["test/setup-env.ts"],
    // All test files share one in-memory database, so run them one by one
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 60000,
  },
});
