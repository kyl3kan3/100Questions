import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { maxWorkers: 2, include: process.env.INTEGRATION_TESTS ? ["tests/integration/**/*.test.ts"] : ["lib/**/*.test.ts", "scripts/**/*.test.ts", "workflows/**/*.test.ts"] },
});
