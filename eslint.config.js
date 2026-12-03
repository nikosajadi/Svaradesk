import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

// One lint setup for every workspace
export default tseslint.config(
  // Build output and generated code
  {
    ignores: [
      "**/node_modules/",
      "**/dist/",
      "**/out/",
      "**/.next/",
      "**/next-env.d.ts",
      "server/src/generated/",
      "server/.local/",
      "test-results/",
      "playwright-report/",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Server, scripts and tests run in Node
  {
    files: ["**/*.{ts,js,mjs}"],
    languageOptions: { globals: globals.node },
  },

  {
    rules: {
      // A leading _ marks an argument that has to be there, like Express's next
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      // Allows adding fields to Express types with "declare global"
      "@typescript-eslint/no-namespace": ["error", { allowDeclarations: true }],
    },
  },

  // React code runs in the browser
  {
    files: ["**/*.tsx", "widget/src/**/*.ts", "panel/src/**/*.ts", "demo-sites/*/src/**/*.ts"],
    languageOptions: { globals: globals.browser },
    ...reactHooks.configs.flat.recommended,
  },
);
