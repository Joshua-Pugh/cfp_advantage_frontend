import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync } from "node:fs";
import { publicDiscoveryPlugin } from "./scripts/generate-discovery.mjs";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "github-pages-spa-fallback",
      closeBundle() {
        writeFileSync("dist/404.html", readFileSync("dist/index.html", "utf8").replace(/\r/g, ""));
      },
    },
    publicDiscoveryPlugin(),
  ],

  server: {
    proxy: {
      "/api": {
        target: "https://api.cfpadvantage.com",
        changeOrigin: true,
        secure: true,
      },
    },
  },
});
