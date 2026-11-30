import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Builds the chat app that runs inside the iframe. The server serves it at /widget/.
export default defineConfig({
  base: "/widget/",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: "frame.html",
    },
  },
});
