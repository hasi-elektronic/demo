import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Frontend builds to ./dist and is served by the Cloudflare Worker (see wrangler.toml).
// During `vite dev` we proxy /api to a local `wrangler dev` instance on :8787.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8787",
    },
  },
  build: {
    outDir: "dist",
  },
});
