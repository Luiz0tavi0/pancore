import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    coverage: {
      provider: "v8",
      include: [
        "src/features/cotacoes/engine/calculate-quote.ts",
        "src/features/cotacoes/engine/validate-commercial-data.ts",
      ],
      reporter: ["text", "lcov"],
      reportsDirectory: "./coverage",
      thresholds: {
        perFile: true,
        branches: 100,
        functions: 100,
        lines: 100,
        statements: 100,
      },
    },
  },
});
