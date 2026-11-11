import { defineConfig, devices } from "@playwright/test";

// Not 3000, so a running `pnpm dev` (with the dev database) is never reused by mistake.
const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

// Same test database as the integration tests. Never the dev database.
// Set here, so the test files' Prisma client uses it too.
const DATABASE_URL = "postgresql://lantern:lantern@localhost:5432/lantern_test";
process.env.DATABASE_URL = DATABASE_URL;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Runs the production build. Run `pnpm turbo build --filter web` first.
  webServer: {
    command: `next start --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: false,
    // These win over the root .env (load-root-env.ts does not overwrite).
    env: { DATABASE_URL, NEXTAUTH_URL: baseURL },
  },
});
