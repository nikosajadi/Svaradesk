import { defineConfig } from "vite";

// Builds widget.js, the small script a website adds with one <script> tag
export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: false,
    lib: {
      entry: "src/loader.ts",
      name: "SvaradeskWidget",
      formats: ["iife"],
      fileName: () => "widget.js",
    },
  },
});
