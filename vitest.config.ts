import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Only the "@/..." path alias from tsconfig, so render code that imports
// "@/game" can be tested too. Everything else is vitest's default.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Some tests play weeks of a town. They take a second or two alone, and longer beside the build and the other shards.
  test: { testTimeout: 20_000 },
});
