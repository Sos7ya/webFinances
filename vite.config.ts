import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Keep built assets relative to the project URL on GitHub Pages.
  base: "./",
  resolve: { tsconfigPaths: true },
  server: { host: "127.0.0.1", port: 5173, strictPort: true, proxy: { "/api/v1": "http://127.0.0.1:3000" } },
  plugins: [react()],
});
