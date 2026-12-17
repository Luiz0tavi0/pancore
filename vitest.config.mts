import { defineConfig } from "vitest/config";

export default defineConfig({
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
