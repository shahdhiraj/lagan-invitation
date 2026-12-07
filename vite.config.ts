import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    // the Lagan API (npm run api, or npm run dev:all for both)
    proxy: { "/api": { target: "http://localhost:8787", changeOrigin: false } },
  },
  preview: {
    host: true,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
