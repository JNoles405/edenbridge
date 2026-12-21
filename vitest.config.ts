import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Only the "@/..." path alias from tsconfig, so render code that imports
// "@/game" can be tested too. Everything else is vitest's default.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
