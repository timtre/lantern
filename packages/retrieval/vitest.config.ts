import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.int.test.ts"],
        },
      },
      {
        test: {
          name: "integration",
          include: ["src/**/*.int.test.ts"],
          // Never the dev database: these tests delete rows.
          env: {
            DATABASE_URL:
              "postgresql://lantern:lantern@localhost:5432/lantern_test",
          },
          // One file at a time, so 2 files never clean the same table at once.
          fileParallelism: false,
        },
      },
    ],
  },
});
