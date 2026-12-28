import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  // MapLibre alone is ~1 MB; that's expected for a map app
  build: {
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      output: {
        // ship the MapLibre worker as .js: Android's local web server may not serve .mjs as JavaScript
        assetFileNames: (info) => (info.names?.[0]?.endsWith(".mjs") ? "assets/[name]-[hash].js" : "assets/[name]-[hash][extname]"),
      },
    },
  },
});
