import { existsSync } from "node:fs";

// Load the root .env in local dev. Next.js only reads files in apps/web.
const rootEnv = "../../.env";

if (existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}
