import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "uai-tokens",
    environment: "node",
    include: ["packages/tokens/src/**/*.test.ts"],
    passWithNoTests: false,
  },
});
