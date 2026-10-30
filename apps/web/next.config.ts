import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// Load the root .env in local dev. Next.js only reads .env files in apps/web.
const rootEnv = "../../.env";
if (existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}

const nextConfig: NextConfig = {
  transpilePackages: ["@lantern/db"],
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
