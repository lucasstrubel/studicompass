import path from "node:path";
import { defineConfig } from "vitest/config";

// Lean config for the mutation test (npm run mutation, stryker.config.json): only the domain tests,
// in Node without jsdom and setup file. The domain is pure TypeScript and needs no DOM; without jsdom
// every mutant runs several times faster. The normal test run (npm run test) keeps using vite.config.ts.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/domain/**/*.{test,spec}.ts"],
  },
});
