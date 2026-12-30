import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Keep built assets relative to the project URL on GitHub Pages.
  base: "./",
  resolve: { tsconfigPaths: true },
  plugins: [react()],
});
