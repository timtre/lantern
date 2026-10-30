import type { NextConfig } from "next";
import "./load-root-env";
import "./env";

const nextConfig: NextConfig = {
  transpilePackages: ["@lantern/db"],
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
