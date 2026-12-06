import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["tests/regole/**/*.test.ts"], testTimeout: 20000, hookTimeout: 30000 },
});
