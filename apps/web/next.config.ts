import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@music/shared"],
  typedRoutes: false,
};

export default nextConfig;
