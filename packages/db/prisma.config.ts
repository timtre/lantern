import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Load the root .env. Prisma commands run from packages/db.
config({ path: "../../.env", quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
